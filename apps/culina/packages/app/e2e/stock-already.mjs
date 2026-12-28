// Another device put a thing in the shared stock that this notebook does not know (issue 250), so
// Stock -> Add offers it "From the catalogue" only. Picking one that is there writes nothing and
// offers no Undo; picking a staple that is out brings it back, and Undo puts it back as it was. A
// quick double tap on an entry is one pick, so its Undo stays. Run by stock.mjs. Not proved here: a second device or a storage; the record is put into the shared
// database as a sync would leave it.
import { check, until, watch } from './harness.mjs';
import { layout } from './editor-helpers.mjs';
import { rowNamed, shownName } from './catalogue-helpers.mjs';
import { seed } from './seed.mjs';
import { putStock, stockRecords } from './stock-helpers.mjs';

const EGG = rowNamed('Egg, whole, fresh');
const label = '360px stock of others';
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * A notebook without the egg, the egg's record as another device wrote it (undefined: none), and
 * the pick of it by one tap or a double one.
 */
const pickEgg = async (browser, origin, record, double = false) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 720 } });
  const problems = watch(context, origin);
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  await seed(page, origin);
  const open = async (hash) => {
    await page.goto('about:blank');
    await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
    await page.getByRole('heading', { level: 1 }).waitFor();
  };
  await open('stock');
  if (record !== undefined) await putStock(page, { [EGG.id]: record });
  await open('stock/add');
  await page.getByLabel('Search your notebook to tick').fill(EGG.name);
  const entry = page
    .locator('.stock-add .picker-catalogue')
    .getByRole('button', { name: new RegExp(`^${EGG.name} by `) })
    .first();
  await (double ? entry.dblclick() : entry.click());
  await page.locator('.fr-toast-text', { hasText: /is in stock\.$/ }).waitFor();
  return {
    page,
    undo: page.getByRole('button', { name: 'Undo' }),
    stored: async () => (await stockRecords(page))[EGG.id],
    close: async () => {
      await context.close();
      return problems;
    },
  };
};

const there = async (browser, origin) => {
  const theirs = { present: true, always: true, storage: 'fridge', note: 'From the market' };
  const { page, undo, stored, close } = await pickEgg(browser, origin, theirs);
  const offered = await undo.count();
  if (offered > 0) {
    // What a person would do; the record below then says what it did.
    await undo.click();
    await page.locator('.fr-toast-text').waitFor({ state: 'detached' });
    await page.waitForTimeout(500);
  }
  const now = await stored();
  check(
    offered === 0 && same(now, theirs),
    `${label}: a pick of what is there already offers no Undo and keeps its details (${offered} offered, ${JSON.stringify(now)})`,
  );
  // The notebook lists it by its kitchen name, ticked.
  await page.getByLabel('Search your notebook to tick').fill(shownName(EGG));
  await page.getByRole('checkbox', { name: shownName(EGG), exact: true, checked: true }).waitFor();
  await layout(page, `${label} (picked, there already)`);
  return close();
};

const out = async (browser, origin) => {
  const theirs = { present: false, always: true, goneAt: '2026-11-17T18:00:00.000Z' };
  const { undo, stored, close } = await pickEgg(browser, origin, theirs);
  const back = await stored();
  await undo.click();
  const now = await until('the staple out again after Undo', stored, (r) => r.present === false);
  check(
    same(back, { present: true, always: true }) && same(now, theirs),
    `${label}: a pick brings a staple that is out back, Undo leaves it out and a staple (${JSON.stringify(now)})`,
  );
  return close();
};

const twice = async (browser, origin) => {
  const { page, undo, stored, close } = await pickEgg(browser, origin, undefined, true);
  // Time for a second pick, if there were one, to put its own toast in place of the first.
  await page.waitForTimeout(500);
  const offered = await undo.count();
  if (offered > 0) await undo.click();
  const now =
    offered > 0 ? await until('out after Undo', stored, (r) => !r.present) : await stored();
  check(
    offered === 1 && same(now, { present: false }),
    `${label}: a double tap on an entry is one pick, its Undo takes it back (${offered} offered, ${JSON.stringify(now)})`,
  );
  return close();
};

export const stockAlready = async (browser, origin) => [
  ...(await there(browser, origin)),
  ...(await out(browser, origin)),
  ...(await twice(browser, origin)),
];
