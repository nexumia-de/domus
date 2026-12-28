// Two spaces on the device (issue 241): an action on the Stock screen that offers Undo, then another
// space chosen in "Stock of" on the same screen. The Undo goes with the choice, and neither space is
// written by it. For Remove, "It's gone" and "It's there again". Every space's records are read with
// IndexedDB alone. Run by stock.mjs. Not proved here: an action still being written when the space
// is chosen, whose toast comes after the choice (its Undo writes where the action wrote:
// test/stock-notebook.test.ts and test/staples-gone.test.ts), a real phone.
// Then the choice made in a second tab (issue 242): the toast stays here, and the Undo of a tick from
// the catalogue and of "Save staples" writes to the space the action wrote to. The page is told
// that it came to the front by the event alone; a headless browser hides no tab.
import { check, until, watch } from './harness.mjs';
import { seed } from './seed.mjs';
import { rowNamed } from './catalogue-helpers.mjs';
import { putStock } from './stock-helpers.mjs';

const CABIN = 'c'.repeat(32);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const open = async (page, origin, hash = 'stock') => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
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

/** Waits until the page uses Cabin (or, with `cabin` false, the other space). */
const uses = (page, cabin) =>
  until(
    `${cabin ? 'Cabin' : 'Home'} used`,
    () => page.evaluate(() => globalThis.__culinaStock.space()),
    (id) => (id === CABIN) === cabin,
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

const EGG = rowNamed('Egg, whole, fresh');
/** What each action does here, up to its toast. */
const otherTabActions = [
  {
    what: 'a tick from the catalogue',
    hash: 'stock/add',
    said: 'is in stock',
    act: async (page) => {
      await page.getByLabel('Search your notebook to tick').fill(EGG.name);
      await page
        .locator('.stock-add .picker-catalogue')
        .getByRole('button', { name: new RegExp(`^${EGG.name} by `) })
        .first()
        .click();
    },
  },
  {
    what: '"Save staples"',
    hash: 'stock/staples',
    said: 'Staples saved.',
    act: async (page) => {
      await page.locator('.staples-save:enabled').click();
    },
  },
];

const otherTab = async (browser, origin) => {
  const found = [];
  for (const { what, hash, said, act } of otherTabActions) {
    const label = `360px two tabs, two spaces, ${what}`;
    const context = await browser.newContext({ viewport: { width: 360, height: 720 } });
    const problems = watch(context, origin);
    const page = await context.newPage();
    page.setDefaultTimeout(8_000);
    await seed(page, origin);
    await open(page, origin);
    await putCabin(page);
    const other = await context.newPage();
    await open(other, origin);
    // Both are empty: without a choice the app takes either.
    const choice = other.getByLabel('Stock of', { exact: true });
    await choice.selectOption({ label: 'Home' });
    await uses(other, false);
    await open(page, origin, hash);
    await uses(page, false);
    await act(page);
    await page.locator('.fr-toast-text', { hasText: said }).waitFor();
    const { home } = await stored(page);

    // The other tab chooses Cabin, where the same things are in stock.
    await choice.selectOption({ label: 'Cabin' });
    await uses(other, true);
    await putStock(other, Object.fromEntries(home));
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await uses(page, true);
    await page.getByRole('button', { name: 'Undo' }).click();
    const gone = (rows) => rows.every(([, value]) => value.present === false);
    const after = await until(
      'one space without the things after Undo',
      () => stored(page),
      (now) => gone(now.home) || gone(now.cabin),
    );
    check(
      home.length > 0 && gone(after.home) && same(after.cabin, home),
      `${label}: Undo takes ${home.length} back in Home; Cabin, chosen in the other tab, is not written`,
    );
    await context.close();
    found.push(...problems);
  }
  return found;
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
  return [...problems, ...(await otherTab(browser, origin))];
};
