// Two spaces on the device (issue 241): an action on the Stock screen that offers Undo, then another
// space chosen in "Stock of" on the same screen. The Undo goes with the choice, and neither space is
// written by it. For Remove, "It's gone" and "It's there again". Every space's records are read with
// IndexedDB alone. Run by stock.mjs. Not proved here: an action still being written when the space
// is chosen, whose toast comes after the choice (its Undo writes where the action wrote:
// test/stock-notebook.test.ts and test/staples-gone.test.ts), a second tab, a real phone.
import { check, until, watch } from './harness.mjs';
import { seed } from './seed.mjs';
import { putStock } from './stock-helpers.mjs';

const CABIN = 'c'.repeat(32);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const open = async (page, origin) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/stock`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

/** Puts a second space on the device, as the Household app would. */
const putCabin = (page) =>
  page.evaluate(
    (id) =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('domus');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('spaces', 'readwrite');
          tx.objectStore('spaces').put({
            id,
            secret: 's',
            name: 'Cabin',
            storage: { type: 'device', address: '' },
          });
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onabort = () => reject(tx.error);
        };
      }),
    CABIN,
  );

/** The live records of the stock and the list, of Home and of Cabin: `{ home, cabin }`. */
const stored = async (page) => {
  const rows = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const request = indexedDB.open('domus');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const all = db.transaction('collections').objectStore('collections').getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result);
          };
          all.onerror = () => reject(all.error);
        };
      }),
  );
  const of = (mine) =>
    rows
      .filter((row) => (row.space === CABIN) === mine && ['stock', 'list'].includes(row.name))
      .sort((a, b) => a.name.localeCompare(b.name))
      .flatMap((row) => row.records.filter((r) => r.deleted !== true))
      .map((r) => [r.key, r.value]);
  return { home: of(false), cabin: of(true) };
};

export const undoSpace = async (browser, origin) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 720 } });
  const problems = watch(context, origin);
  const page = await context.newPage();
  await seed(page, origin);
  await open(page, origin);
  await putStock(page, { onion: { present: true }, carrot: { present: true, always: true } });
  await putCabin(page);
  await open(page, origin);

  const choice = page.getByLabel('Stock of', { exact: true });
  const undo = page.getByRole('button', { name: 'Undo' });
  page.setDefaultTimeout(8_000);
  const choose = async (name) => {
    // The screen is drawn again once the records of that space are read.
    await page.evaluate(() => {
      document.querySelector('.stock-space').dataset.drawn = 'before';
    });
    await choice.selectOption({ label: name });
    await page.locator('.stock-space:not([data-drawn])').waitFor();
  };

  const actions = [
    ['Remove', 'Remove Onion from stock', 'Removed Onion from stock.'],
    ['"It\'s gone"', 'Carrot is gone', 'Carrot is on the shopping list.'],
    ['"It\'s there again"', 'Carrot is there again', 'Carrot is there again.'],
  ];
  for (const [what, button, said] of actions) {
    const label = `360px two spaces, ${what}`;
    await choose('Home');
    await page.getByRole('button', { name: button, exact: true }).click();
    await page.locator('.fr-toast-text', { hasText: said }).waitFor();
    const offered = (await undo.count()) === 1;
    const before = await stored(page);
    await choose('Cabin');
    const left = await undo.count();
    check(offered && left === 0, `${label}: choosing another space takes the Undo away (${left})`);
    if (left > 0) {
      // What a person would do; the records below then say what it did.
      await undo.click();
      await until(
        'the message after Undo',
        () => page.locator('.fr-toast-text').allTextContents(),
        (texts) => texts.length === 1 && texts[0] !== said,
      );
    }
    const after = await stored(page);
    check(
      same(after.cabin, []) && same(after.home, before.home),
      `${label}: Cabin is not written and Home stays as the action left it (${JSON.stringify(after)})`,
    );
  }
  await context.close();
  return problems;
};
