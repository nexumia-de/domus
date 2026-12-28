/* global document, innerWidth -- in functions the page runs */
// About names where the built-in data comes from (issue 277): the link under a built-in drink
// leads to the notice of every source, and the licence text of Bar Assistant's data opens, in
// English and German and with the network off. The expected texts are read from the engine's
// data files, not from the build. External links are checked by their address, never opened.
// Screenshots go to dist/about/; with --docs also to docs/screenshots/ at scale 2.
//
//   node e2e/about.mjs [width height] [--docs]
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, throttle } from './browser.mjs';
import { findings } from './cut-off.mjs';
import { expect, serve } from './serve.mjs';

const args = process.argv.slice(2);
const docs = args.includes('--docs');
const [width = 360, height = 720] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const OUT = resolve('dist', 'about');
const DOCS = resolve('..', '..', 'docs', 'screenshots');
mkdirSync(OUT, { recursive: true });

const engine = (name) => readFileSync(resolve('..', 'engine', 'data', name), 'utf8');
const noticeOf = (name) => JSON.parse(engine(name)).attribution.notice;
const notices = ['seed/ingredients.json', 'mixtura/ingredients.json', 'mixtura/values.json'].map(
  noticeOf,
);
const oneLine = (text) => text.replace(/\s+/g, ' ').trim();
const licence = oneLine(engine('seed/LICENSE-bar-assistant.txt'));

const site = await serve();
const browser = await launch();

const walk = async (locale, words) => {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: docs ? 2 : 1,
    locale,
  });
  const page = await context.newPage();
  await throttle(page, args);
  page.on('pageerror', (error) => {
    throw error;
  });
  const shot = async (name) => {
    const file = `${name}-${width}x${height}.png`;
    await page.screenshot({ path: join(OUT, file) });
    if (docs) await page.screenshot({ path: join(DOCS, file) });
  };
  const fits = async (where) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(!wide, `${locale}: no horizontal scrolling ${where}`);
    const cut = await page.evaluate(findings);
    expect(cut.length === 0, `${locale}: nothing cut off ${where} ${cut.join('; ')}`);
  };

  await page.goto(`${site.url}#/drinks/daiquiri`, { waitUntil: 'load' });
  await page.locator('.source-line .line-link').click();
  const sources = page.locator('[data-sources]');
  await sources.waitFor({ timeout: 5000 });
  expect(
    (await sources.locator('h2').innerText()) === words.heading,
    `${locale}: the link under a built-in drink leads to "${words.heading}"`,
  );
  const shown = oneLine(await sources.innerText());
  for (const notice of notices) {
    expect(shown.includes(oneLine(notice)), `${locale}: shows "${notice.slice(0, 40)}..."`);
  }
  await fits('on About');
  await shot(`about-${locale.slice(0, 2)}`);

  const links = await page
    .locator('.pane.detail a[target="_blank"]')
    .evaluateAll((all) => all.map((a) => [a.href, a.getAttribute('aria-label'), a.rel]));
  expect(
    links.map(([href]) => href).join() ===
      'https://github.com/nexumia-de/domus,https://liberapay.com/suitably,https://github.com/bar-assistant/data',
    `${locale}: links to the source code, the support page and the data`,
  );
  expect(
    links.every(([, name, rel]) => name.endsWith(words.connection) && rel.includes('noopener')),
    `${locale}: each says that it ${words.connection}`,
  );

  // The licence: closed at first, then the whole text, with the network off too.
  const text = sources.locator('details p').first();
  expect(!(await text.isVisible()), `${locale}: the licence text is folded`);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'load' });
  await sources.locator('summary').click();
  await text.waitFor({ timeout: 5000 });
  const opened = oneLine((await sources.locator('details p').allInnerTexts()).join(' '));
  expect(opened === licence, `${locale}: offline, the whole licence text opens`);
  await fits('with the licence open');
  await sources.locator('details').scrollIntoViewIfNeeded();
  await shot(`about-licence-${locale.slice(0, 2)}`);
  await context.close();
};

await walk('en-GB', { heading: 'Data sources', connection: 'needs a connection' });
await walk('de-DE', { heading: 'Datenquellen', connection: 'braucht eine Verbindung' });
await browser.close();
await site.close();
