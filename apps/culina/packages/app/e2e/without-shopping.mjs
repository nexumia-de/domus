// "Without shopping" in a browser, at 360 px in English and in German, on the real shipped files:
// with no staples the choice is there, says in one quiet line that it needs them, leads to the
// set-up and finds nothing (the control); with the app's preselection saved as staples it lists the
// fifteen dishes whose lines are all among them (plain rice in, the tacos out), the summary names
// it, a reload keeps it, and the stock holds the same records before and after. `shots` (a
// directory) keeps a picture of each state. Not proved here: a frame that gets another filling
// (test/without-shopping.test.ts; no shipped frame is covered by the preselection), the random
// pick, a real phone, a synced storage, the wording by a native reader.
import { check, closeSheet, openSheet, watch } from './harness.mjs';
import { overflow, smallTargets } from './measure.mjs';
import { stockItems, stockRecords } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    choice: 'Without shopping',
    needs: '“Without shopping” needs your staples: what you always have.',
    go: 'Set up your staples',
    staples: 'Your staples',
    save: 'Save staples',
    stock: 'Stock',
    later: 'Not now',
    none: 'No dish fits these choices.',
    count: '15 dishes',
  },
  de: {
    locale: 'de-DE',
    choice: 'Ohne Einkauf',
    needs: '„Ohne Einkauf“ braucht deinen Grundvorrat: was du immer da hast.',
    go: 'Grundvorrat einrichten',
    staples: 'Dein Grundvorrat',
    save: 'Grundvorrat speichern',
    stock: 'Vorrat',
    later: 'Jetzt nicht',
    none: 'Kein Gericht passt zu dieser Auswahl.',
    count: '15 Gerichte',
  },
};
/** What the preselection allows of the shipped dishes (test/without-shopping.test.ts has the rule). */
const FOUND = [
  'bai-mi-fan',
  'basmati-chawal',
  'buttermilk-pancakes',
  'chapati',
  'creme-caramel',
  'crepes',
  'dan-chao-fan',
  'eierkuchen',
  'eierstich',
  'gohan',
  'impasto-per-pizza',
  'khao-suai',
  'latte-brule',
  'ruehrei',
  'yude-tamago',
];

const load = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};
const openFilter = async (page) => {
  await openSheet(page);
};
const fits = async (page, label) => {
  const o = await overflow(page);
  check(o.scroll <= 0 && o.wide.length === 0, `${label}: no horizontal scroll (${o.wide})`);
  const small = await smallTargets(page);
  check(small.length === 0, `${label}: every target is at least 44 px (${small.join(', ')})`);
};
const keys = async (page) =>
  (
    await page
      .locator('.dish-rows li[data-key]')
      .evaluateAll((items) => items.map((li) => li.dataset.key.replace(/^shipped:/, '')))
  ).sort();
const waitItems = async (page, count) => {
  for (let i = 0; i < 200; i++) {
    if ((await stockItems(page)).length === count) return;
    await page.waitForTimeout(25);
  }
  throw new Error(`the stock did not reach ${count} items`);
};

const run = async (browser, origin, lang, shots) => {
  const t = TEXT[lang];
  const label = `360px ${lang} without shopping`;
  const context = await browser.newContext({
    viewport: { width: 360, height: 720 },
    locale: t.locale,
    serviceWorkers: 'block',
  });
  const problems = watch(context, origin);
  const page = await context.newPage();
  const shot = async (name) => {
    if (shots !== undefined) await page.screenshot({ path: `${shots}/${lang}-${name}.png` });
  };

  // No staples: the choice is there with its quiet line, and finds nothing.
  await load(page, origin, 'cook');
  await page.getByRole('button', { name: t.later }).click();
  await load(page, origin, 'browse');
  await page.locator('.dish-rows .dish-row').first().waitFor();
  const total = (await keys(page)).length;
  await openFilter(page);
  const needs = page.locator('.dish-filter-staples');
  check(
    (await needs.locator('p').innerText()) === t.needs &&
      (await needs.getByRole('link', { name: t.go }).count()) === 1,
    `${label}: with no staples the choice says that it needs them, with the way to set them up`,
  );
  await page.getByLabel(t.choice).check();
  await page.getByText(t.none).waitFor();
  check((await keys(page)).length === 0, `${label}: with no staples no dish is found (control)`);
  check(
    (await page.locator('.filter-chip-noShopping .filter-chip-name').innerText()).startsWith(
      t.choice,
    ),
    `${label}: the choice stands as a chip under the search`,
  );
  await page.locator('.dish-filter-staples').scrollIntoViewIfNeeded();
  await fits(page, `${label}: the choice with no staples`);
  await shot('no-staples');

  // The line leads to the set-up; the preselection is saved as it is.
  await needs.getByRole('link', { name: t.go }).click();
  await page.getByRole('heading', { level: 1, name: t.staples }).waitFor();
  const all = await page.getByRole('checkbox').count();
  await page.getByRole('button', { name: t.save }).click();
  await page.getByRole('heading', { level: 1, name: t.stock, exact: true }).waitFor();
  await waitItems(page, all);
  const before = JSON.stringify(await stockRecords(page));

  // With staples: the kept choice lists the dishes they allow, and the line is gone.
  await load(page, origin, 'browse');
  await page.locator('.dish-rows .dish-row').first().waitFor();
  await page.getByText(t.count, { exact: true }).first().waitFor();
  const found = await keys(page);
  check(
    found.join() === FOUND.join(),
    `${label}: the staples allow ${FOUND.length} of ${total} dishes (${found.join(', ')})`,
  );
  check(
    !found.includes('tacos') && found.includes('gohan'),
    `${label}: plain rice is listed, the tacos are not`,
  );
  await openFilter(page);
  check(
    (await page.locator('.dish-filter-staples').count()) === 0 &&
      (await page.getByLabel(t.choice).isChecked()),
    `${label}: the choice is kept over a reload, and the line about the staples is gone`,
  );
  await fits(page, `${label}: the list under the choice`);
  await shot('found');

  // A dish opened and the way back: the same list. Then the choice let go: every dish again.
  await closeSheet(page);
  await page.locator('.dish-rows li[data-key="shipped:gohan"] a').click();
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.goBack();
  await page.locator('.dish-rows li[data-key="shipped:gohan"]').waitFor();
  check((await keys(page)).join() === FOUND.join(), `${label}: the way back shows the same list`);
  await openFilter(page);
  await page.getByLabel(t.choice).uncheck();
  await page.locator('.dish-rows li[data-key="shipped:tacos"]').waitFor();
  check((await keys(page)).length === total, `${label}: without the choice all ${total} again`);
  check(
    JSON.stringify(await stockRecords(page)) === before,
    `${label}: the stock holds the same records as before the choice`,
  );

  check(problems.length === 0, `${label}: no console error (${problems.join('; ')})`);
  await context.close();
};

export const withoutShopping = async (browser, server, shots) => {
  await run(browser, server.origin, 'en', shots);
  await run(browser, server.origin, 'de', shots);
};
