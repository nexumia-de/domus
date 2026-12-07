// Serves the built app under several base paths (the root, /mixtura/ like
// GitHub Pages, a deep path) and, for each, checks that
// it loads, that manifest and service worker are scoped to the sub-path,
// that nothing is requested outside it, and that an offline reload and a
// deep link work there.
//
//   node e2e/subpath.mjs
/* global document, location, caches, indexedDB -- in functions the page runs */
import { launch } from './browser.mjs';
import { expect, serve } from './serve.mjs';

const PREFIXES = ['/', '/mixtura/', '/apps/drinks/v1/'];

for (const prefix of PREFIXES) {
  const site = await serve(undefined, prefix);
  const origin = new URL(site.url).origin;
  const browser = await launch();
  const context = await browser.newContext({ viewport: { width: 360, height: 720 } });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  const outside = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith('data:') && !url.startsWith(site.url)) outside.push(url);
  });

  await page.goto(site.url, { waitUntil: 'load' });
  await page.locator('nav.fr-nav').waitFor();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  expect(true, `under ${prefix} the app loads and the service worker controls the page`);

  const registration = await page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    return { scope: r.scope, script: r.active.scriptURL };
  });
  expect(registration.scope === site.url, `service worker scope is ${registration.scope}`);
  expect(registration.script === `${site.url}sw.js`, `service worker script is under ${prefix}`);

  const manifestUrl = await page.evaluate(() => document.querySelector('link[rel=manifest]').href);
  const manifest = await (await context.request.get(manifestUrl)).json();
  const resolved = (path) => new URL(path, manifestUrl).href;
  expect(resolved(manifest.start_url) === site.url, `manifest start_url resolves to ${prefix}`);
  expect(resolved(manifest.scope) === site.url, `manifest scope resolves to ${prefix}`);
  for (const icon of manifest.icons) {
    const response = await context.request.get(resolved(icon.src));
    expect(response.ok(), `icon ${icon.src} loads under ${prefix}`);
  }

  for (const shot of manifest.screenshots) {
    const response = await context.request.get(resolved(shot.src));
    expect(response.ok(), `screenshot ${shot.src} loads under ${prefix}`);
  }
  for (const shortcut of manifest.shortcuts) {
    const target = resolved(shortcut.url);
    expect(
      target.startsWith(site.url) && new URL(target).hash.startsWith('#/'),
      `shortcut ${shortcut.name} stays inside ${prefix}`,
    );
  }
  // Not precached (a deliberate choice): the page's service worker passes them to the network.
  const viaWorker = await page.evaluate(
    async (url) => (await fetch(url)).ok,
    resolved(manifest.screenshots[0].src),
  );
  expect(viaWorker, `a screenshot is fetched through the service worker under ${prefix}`);

  const cached = await page.evaluate(async () => {
    const [name] = await caches.keys();
    return (await (await caches.open(name)).keys()).map((r) => r.url);
  });
  expect(
    cached.length > 0 && cached.every((url) => url.startsWith(site.url)),
    `all ${cached.length} precached files are under ${prefix}`,
  );

  await context.setOffline(true);
  const fromNetwork = [];
  page.on('response', (response) => {
    if (!response.fromServiceWorker()) fromNetwork.push(response.url());
  });
  await page.reload({ waitUntil: 'load' });
  await page.locator('nav.fr-nav').waitFor();
  expect(true, `an offline reload under ${prefix} shows the app`);
  await page.goto(`${site.url}index.html#/settings`);
  await page.getByRole('heading', { name: 'Settings', exact: true }).waitFor();
  expect(true, `a deep link works offline under ${prefix}`);
  expect(fromNetwork.length === 0, `offline: all responses from the service worker ${fromNetwork}`);
  expect(
    (await page.evaluate(() => location.pathname)) === `${prefix}index.html`,
    `path stays ${prefix}`,
  );

  // The ranking worker is one more precached file: Buy Next ranks offline
  // under the sub-path with it, in the offline state of this script.
  expect(
    cached.includes(`${site.url}rank-worker.js`),
    `the ranking worker script is precached under ${prefix}`,
  );
  expect(
    cached.includes(`${site.url}theme-init.js`),
    `the theme script is precached under ${prefix}`,
  );
  await page.goto(`${site.url}#/stock`);
  await page.locator('.stock-tree').waitFor();
  await page.locator('input[name="q"]').fill('gin');
  await page.waitForFunction(() => location.hash.includes('q=gin'));
  await page.locator('.stock-row').first().waitFor();
  await page.locator('input[name="q"]').press('Enter');
  // The mark is in the shared database before the page goes away: a page left between the
  // read and the write of the mark's transaction loses it (packages/host/docs/sync-orderings.md,
  // CI mixtura-e2e on 2026-11-22). This script is about the sub-path, not that limit.
  const markStored = () =>
    page.evaluate(
      () =>
        new Promise((done) => {
          const open = indexedDB.open('domus');
          open.onerror = () => done(false);
          open.onsuccess = () => {
            const db = open.result;
            const all = db.transaction('collections').objectStore('collections').getAll();
            all.onerror = () => done(false);
            all.onsuccess = () => {
              db.close();
              done(
                all.result.some(
                  (row) => row.name === 'stock' && row.records.some((r) => r.deleted !== true),
                ),
              );
            };
          };
        }),
    );
  for (let tries = 0; !(await markStored()); tries++) {
    if (tries === 50) throw new Error(`the mark by Enter is not stored under ${prefix}`);
    await new Promise((done) => setTimeout(done, 100));
  }
  await page.goto('about:blank');
  await page.goto(`${site.url}#/stock/buy-next`);
  await page.locator('.buy-item').first().waitFor();
  expect(
    await page.evaluate(
      (suffix) => performance.getEntriesByType('resource').some((e) => e.name.endsWith(suffix)),
      `${prefix}rank-worker.js`,
    ),
    `Buy Next fetched the worker script from ${prefix} through the service worker`,
  );
  expect(
    (await page.locator('.buy-item').count()) > 0,
    'offline: the ranking is drawn from the worker',
  );
  await context.setOffline(false);

  expect(outside.length === 0, `no request left ${prefix} on ${origin}: ${outside}`);
  await browser.close();
  await site.close();
}
