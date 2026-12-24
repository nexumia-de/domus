// To the shopping list in a real browser, in English and in German (issue 244): a bottle from Buy
// Next and what a drink lacks land in the collection `list` of the space, the toast says what
// happened and its Undo takes it back, twice the same stays one entry; with a second space the
// screen names the one written to. No horizontal scrolling and targets of 44 px at both sizes.
// Not proved here: that Emptio shows the entries (scripts/site-e2e.mjs) and that they leave the
// device (the host package's loops). Screenshots go to dist/walk/; with --docs also to
// docs/screenshots/ at scale 2 as shopping-list-*.png.
//
//   node e2e/shopping-list.mjs [width height] [--docs]
/* global document, innerWidth -- in functions the page runs */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, throttle } from './browser.mjs';
import { expect, serve } from './serve.mjs';
import { addSpace, readList, seedStock } from './stock-db.mjs';

const args = process.argv.slice(2);
const docs = args.includes('--docs');
const [width = 360, height = 720] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const OUT = resolve('dist', 'walk');
const DOCS = resolve('..', '..', 'docs', 'screenshots');
mkdirSync(OUT, { recursive: true });

const WORDS = {
  en: {
    home: 'Home',
    lime: 'Lime juice',
    water: 'Water',
    put: 'Put on the shopping list',
    two: 'Put 2 on the shopping list',
    undo: 'Undo',
    one: 'Put 1 on the shopping list.',
    joined: (n) => `Put ${n} on the shopping list, 1 of them added to an entry already there.`,
    already: (name) => `${name}: on the shopping list already.`,
    off: (name) => `Taken off the list: ${name}.`,
    mixed: (off, back) => `Taken off the list: ${off}. Back as before: ${back}.`,
    space: 'Goes on the shopping list of the space “Garden”.',
  },
  de: {
    home: 'Zuhause',
    lime: 'Limettensaft',
    water: 'Wasser',
    put: 'Auf die Einkaufsliste',
    two: '2 auf die Einkaufsliste',
    undo: 'Rückgängig',
    one: '1 auf die Einkaufsliste gesetzt.',
    joined: (n) =>
      `${n} auf die Einkaufsliste gesetzt, 1 davon zu einem schon vorhandenen Eintrag hinzugefügt.`,
    already: (name) => `${name}: schon auf der Einkaufsliste.`,
    off: (name) => `Von der Liste genommen: ${name}.`,
    mixed: (off, back) => `Von der Liste genommen: ${off}. Wieder wie vorher: ${back}.`,
    space: 'Kommt auf die Einkaufsliste des Raums „Garden“.',
  },
};

const site = await serve();
const browser = await launch();

const walk = async (lang) => {
  const w = WORDS[lang];
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: docs ? 2 : 1,
    locale: lang === 'de' ? 'de-DE' : 'en-GB',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (error) => {
    throw error;
  });
  await throttle(page, args);
  const open = async (hash) => {
    await page.goto('about:blank');
    await page.goto(`${site.url}${hash}`, { waitUntil: 'load' });
  };
  const says = (text) => page.locator('.fr-toast-text').getByText(text, { exact: true }).waitFor();
  const undo = () => page.locator('.fr-toast-action', { hasText: w.undo }).click();
  /** A redraw puts the page back to its top: settle first, then bring the panel into view. */
  const shot = async (name, scrollTo) => {
    await page.waitForTimeout(400);
    if (scrollTo) await scrollTo.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    const file = `shopping-list-${name}-${lang}-${width}x${height}.png`;
    await page.screenshot({ path: join(OUT, file) });
    if (docs && name !== 'drink') await page.screenshot({ path: join(DOCS, file) });
  };
  const fits = async (scope, where) => {
    const bad = await page.evaluate((selector) => {
      const out = document.documentElement.scrollWidth > innerWidth ? ['page scrolls'] : [];
      for (const el of document.querySelectorAll(`${selector} button, ${selector} a`)) {
        const box = el.getBoundingClientRect();
        if (box.height < 43.5 || box.width < 43.5 || box.right > innerWidth)
          out.push(`${el.textContent} ${box.width}x${box.height}`);
      }
      return out;
    }, scope);
    expect(bad.length === 0, `${lang}: fits, targets at least 44 px ${where} ${bad}`);
  };

  // ---- A bottle from Buy Next ----
  await open('#/stock');
  await page.locator('.stock-tree').waitFor();
  await seedStock(page, ['light-rum', 'lime-juice', 'gin', 'campari']);
  await open('#/stock/buy-next');
  const first = page.locator('.buy-item').first();
  await first.waitFor();
  const bottle = await first.locator('.row-title').innerText();
  const button = first.getByRole('button', { name: `${w.put}: ${bottle}` });
  await button.click();
  await says(w.one);
  await fits('.buy-item', 'on Buy Next');
  await shot('buy-next');
  const title = await page.evaluate(() => document.querySelector('.fr-header h1').textContent);
  const [entry, ...others] = await readList(page);
  expect(
    others.length === 0 &&
      entry.name === bottle &&
      entry.amount === undefined &&
      entry.origins.length === 1 &&
      entry.origins[0].app === 'mixtura' &&
      entry.origins[0].title === title &&
      entry.origins[0].dish === 'buy-next',
    `${lang}: ${bottle} is the one entry, from ${title}, without an amount`,
  );
  await button.click();
  await says(w.already(bottle));
  expect((await readList(page)).length === 1, `${lang}: twice the same is one entry`);
  await undo();
  await says(w.off(bottle));
  expect((await readList(page)).length === 0, `${lang}: Undo after the second tap takes it off`);

  // ---- Water is ranked, but never asked for: the Grog lacks nothing else ----
  await seedStock(
    page,
    ['overproof-rum', 'lime-juice', 'simple-syrup', 'angostura-aromatic-bitters'],
    { replace: true },
  );
  await open('#/stock/buy-next');
  const water = page.locator('.buy-item').filter({ has: page.getByText(w.water, { exact: true }) });
  await water.waitFor();
  expect(
    (await water.locator('.buy-actions button').count()) === 1,
    `${lang}: Buy Next offers water no place on the list, only Have It`,
  );
  await open('#/drinks/grog');
  await page.locator('[data-stock-panel] .stock-rows').waitFor();
  expect(
    (await page.locator('[data-action="shopping-list"]').count()) === 0,
    `${lang}: a drink that lacks only water has no button`,
  );

  // ---- What a drink lacks: two at once, one of them on the list already ----
  await seedStock(page, ['light-rum'], { replace: true });
  await open('#/drinks/daiquiri');
  const panel = page.locator('[data-stock-panel]');
  await panel.waitFor();
  const offer = panel.locator('[data-action="shopping-list"]');
  expect((await offer.innerText()) === w.two, `${lang}: one button for both that are missing`);
  await fits('.stock-panel', 'in the stock panel');
  await shot('drink', panel);
  // Lime juice from the Daiquiri first; the Mojito then joins that entry and adds the rest.
  await seedStock(page, ['light-rum', 'simple-syrup'], { replace: true });
  await open('#/drinks/daiquiri');
  await page.getByRole('button', { name: `${w.put}: ${w.lime}` }).click();
  await says(w.one);
  await seedStock(page, ['light-rum'], { replace: true });
  await open('#/drinks/mojito');
  await offer.waitFor();
  const lacks = (await offer.getAttribute('aria-label')).split(': ')[1].split(', ');
  await offer.click();
  await says(w.joined(lacks.length));
  const list = await readList(page);
  const lime = list.find((e) => e.name === w.lime);
  expect(
    lacks.length > 1 &&
      list
        .map((e) => e.name)
        .sort()
        .join() === [...lacks].sort().join(),
    `${lang}: all the Mojito lacks is on the list, nothing twice (${lacks.join(', ')})`,
  );
  expect(
    lime.origins.map((o) => o.title).join() === 'Daiquiri,Mojito',
    `${lang}: the lime juice is for both drinks`,
  );
  await undo();
  await says(w.mixed(lacks.filter((n) => n !== w.lime).join('; '), w.lime));
  expect(
    (await readList(page)).map((e) => `${e.name} ${e.origins.length}`).join() === `${w.lime} 1`,
    `${lang}: Undo leaves the lime juice of the Daiquiri`,
  );

  // ---- Two spaces: the one written to is named ----
  await addSpace(page, 'Garden');
  await open('#/stock?sheet=spaces');
  const garden = page.locator('li.space-row', { hasText: 'Garden' });
  await garden.locator('[role="radio"]').click();
  await open('#/drinks/daiquiri');
  await page.locator('[data-buy-space]').waitFor();
  expect(
    (await page.locator('[data-buy-space]').innerText()) === w.space,
    `${lang}: the drink's page names the space`,
  );
  await shot('drink-space', panel);
  await offer.click();
  await page.locator('.fr-toast-text').waitFor();
  expect(
    (await readList(page, 'Garden')).length === 2 && (await readList(page, w.home)).length === 1,
    `${lang}: the entries are in Garden, ${w.home} has only the one from before`,
  );
  await open('#/stock/buy-next');
  await page.locator('[data-buy-space]').waitFor();
  expect(
    (await page.locator('[data-buy-space]').innerText()) === w.space,
    `${lang}: Buy Next names the space`,
  );
  await context.close();
};

await walk('en');
await walk('de');
await browser.close();
await site.close();
console.log('shopping-list: done');
