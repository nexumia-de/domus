// A food that is in the notebook already is found on "Your staples" and becomes a staple (issue 307):
// picked in an editor first, then searched there by its shown name and by another, tapped, saved.
// Also the cook's own food, which no catalogue has, and one with an amount in stock, which it keeps;
// and a focused row stays when the catalogue lands after the typing. At 360 px, in English and in
// German. Not proved here: a real phone, a screen reader, a notebook changed by a sync meanwhile.
import { check, watch } from './harness.mjs';
import { addLine, rowNamed, searchBox } from './catalogue-helpers.mjs';
import { formReady, layout, open, putStore } from './editor-helpers.mjs';
import { putStock, stockRecords, waitStock } from './stock-helpers.mjs';

const ZUCCHINI = rowNamed('Squash, summer, zucchini, includes skin'); // also "Courgettes"
const OWN = { id: 'e2e-dukkah', name: 'Dukkah from the market' };
const phone = { viewport: { width: 360, height: 720 }, serviceWorkers: 'block' };

const search = (page) => page.locator('.staples-screen input[type="search"]');
const own = (page) => page.locator('.staples-notebook .picker-choice');
const box = (page, name) => page.getByRole('checkbox', { name, exact: true });
const text = async (locator) => (await locator.innerText()).replace(/\s+/g, ' ').trim();
const ready = (page) => page.locator('.staples-save:enabled').waitFor();

const editorFirst = async (browser, origin) => {
  const label = 'a staple from the notebook';
  const context = await browser.newContext(phone);
  const problems = watch(context, origin);
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  await open(page, origin, 'components/new');
  await formReady(page);
  await addLine(page);
  await searchBox(page).fill('courgette');
  await page
    .locator('.picker-catalogue .picker-choice')
    .filter({ hasText: 'Courgettes' })
    .first()
    .click();
  await page.locator('.picker').waitFor({ state: 'detached' });
  check((await putStore(page, 'ingredients', OWN)) === 'ok', `${label}: an own food stored`);
  const amount = { value: 300, unit: 'g' };
  await putStock(page, { [ZUCCHINI.id]: { present: true, amount } });

  await open(page, origin, 'stock/staples');
  await ready(page);
  check(!(await own(page).count()), `${label}: without a search the notebook is not listed`);
  await search(page).fill('zucchini');
  check(
    (await own(page).count()) === 1 && (await text(own(page).first())) === 'Zucchini',
    `${label}: the zucchini picked in the editor is found`,
  );
  await search(page).fill('courgette');
  check(
    (await own(page).count()) === 1 && (await text(own(page).first())) === 'Zucchini Courgettes',
    `${label}: found by another name, and the row says which`,
  );
  await layout(page, label);
  await own(page).first().click();
  await box(page, 'Zucchini').waitFor();
  check(
    (await box(page, 'Zucchini').getAttribute('aria-checked')) === 'true' &&
      (await own(page).count()) === 0,
    `${label}: a tap adds it ticked, and it is offered no second time`,
  );
  await search(page).fill('dukkah');
  await own(page).first().click();
  await box(page, OWN.name).waitFor();
  await page.getByRole('button', { name: 'Save staples' }).click();
  await waitStock(page, (items) => items.length > 2, 'the staples');
  const stored = await stockRecords(page);
  check(
    stored[ZUCCHINI.id]?.always === true && stored[ZUCCHINI.id].amount?.value === 300,
    `${label}: saved as always there, its amount kept (${JSON.stringify(stored[ZUCCHINI.id])})`,
  );
  check(
    JSON.stringify(stored[OWN.id]) === '{"present":true,"always":true}',
    `${label}: the cook's own food is saved too (${JSON.stringify(stored[OWN.id])})`,
  );
  check(problems.length === 0, `${label}: no console errors ${problems.join('; ')}`);
  await context.close();
};

/** In German, and with the catalogue landing after the typing: the row stays, with its focus. */
const late = async (browser, origin) => {
  const label = 'a staple from the notebook (German, the catalogue late)';
  const context = await browser.newContext({ ...phone, locale: 'de-DE' });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  await open(page, origin, 'stock');
  const copy = { ...ZUCCHINI };
  delete copy.parentId;
  check((await putStore(page, 'ingredients', copy)) === 'ok', `${label}: stored`);
  let release;
  const held = new Promise((done) => (release = done));
  await page.route('**/catalogue.json', async (route) => {
    await held;
    await route.continue();
  });
  await open(page, origin, 'stock/staples');
  await search(page).fill('zucch');
  const row = own(page).first();
  await row.waitFor();
  await row.focus();
  release();
  await ready(page);
  check(
    await row.evaluate((node) => node === document.activeElement),
    `${label}: the row keeps its focus`,
  );
  await layout(page, label);
  await row.click();
  await page.locator('.staples-list [aria-checked="true"]', { hasText: 'Zucchini' }).waitFor();
  await context.close();
};

export const staplesNotebook = async (browser, server) => {
  await editorFirst(browser, server.origin);
  await late(browser, server.origin);
};
