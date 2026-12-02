// A staple that is gone, in a browser at 360 px in English and in German (issue 40): "It's gone" on
// the staple's chip puts it on the shopping list and out of the stock in one tap with one toast;
// Undo takes both back; the staple says "gone, on the list"; an entry ticked in the list as Emptio
// ticks it brings the staple back on the next start; "It's there again" brings it back by hand.
// The list is read through the page's test hook (the same database Emptio writes). Not proved
// here: Emptio's own screens (the site e2e shows its entries), a second device, a synced storage,
// a real phone, the wording by a native reader.
import { check, watch } from './harness.mjs';
import { overflow, smallTargets } from './measure.mjs';
import { stockRecords } from './stock-helpers.mjs';

const SALT = 'fdc-173468';

const TEXT = {
  en: {
    locale: 'en-US',
    stock: 'What is there',
    save: 'Save staples',
    saved: 'Staples saved.',
    undo: 'Undo',
    salt: 'Salt',
    gone: 'is gone',
    onList: /Salt.* is on the shopping list\./,
    state: 'gone, on the list',
    again: 'is there again',
    againToast: /Salt.* is there again\./,
    goneAgain: /Salt.* is gone again\./,
  },
  de: {
    locale: 'de-DE',
    stock: 'Vorrat',
    save: 'Grundvorrat speichern',
    saved: 'Grundvorrat gespeichert.',
    undo: 'Rückgängig',
    salt: 'Salz',
    gone: 'ist alle',
    onList: /Salz.* steht auf der Einkaufsliste\./,
    state: 'alle, auf der Einkaufsliste',
    again: 'ist wieder da',
    againToast: /Salz.* ist wieder da\./,
    goneAgain: /Salz.* ist wieder alle\./,
  },
};

const load = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};
const list = (page) => page.evaluate(() => globalThis.__culinaStock.list());
const buy = (page, key, at) =>
  page.evaluate(
    async ([k, time]) => {
      const entry = (await globalThis.__culinaStock.list()).find((e) => e.key === k);
      await globalThis.__culinaStock.putList({ [k]: { ...entry.value, bought: { at: time } } });
    },
    [key, at],
  );
// Polled here: page.waitForFunction does not await an async predicate (a promise is truthy).
const until = async (what, read, wanted) => {
  for (let i = 0; i < 200; i++) {
    const value = await read();
    if (wanted(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`${what} did not come`);
};
const salt = (page) => stockRecords(page).then((records) => records[SALT]);
const fits = async (page, label) => {
  const o = await overflow(page);
  check(o.scroll <= 0 && o.wide.length === 0, `${label}: no horizontal scroll (${o.wide})`);
  const small = await smallTargets(page);
  check(small.length === 0, `${label}: every target is at least 44 px (${small.join(', ')})`);
};

const run = async (browser, origin, lang) => {
  const t = TEXT[lang];
  const label = `360px ${lang} staple gone`;
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 },
    locale: t.locale,
    serviceWorkers: 'block',
  });
  const problems = watch(context, origin);
  const page = await context.newPage();
  const goneButton = () =>
    page.getByRole('button', { name: new RegExp(`^${t.salt}.* ${t.gone}$`) });

  // Set up the staples as the cook does: the whole preselection.
  await load(page, origin, 'stock/staples');
  await page.getByRole('checkbox', { name: new RegExp(`^${t.salt}`) }).waitFor();
  await page.getByRole('button', { name: t.save }).click();
  await until(
    'the staples',
    () => salt(page),
    (r) => r?.present === true,
  );
  await load(page, origin, 'stock');
  await fits(page, `${label}: the staples with their buttons`);

  // "It's gone": one tap, one toast, the entry on the list, the staple out and still a staple.
  await goneButton().click();
  await page.getByText(t.onList).waitFor();
  const gone = await until(
    'the staple out',
    () => salt(page),
    (r) => r?.present === false,
  );
  check(
    gone.always === true && typeof gone.goneAt === 'string' && Object.keys(gone).length === 3,
    `${label}: out and still a staple, with the time (${JSON.stringify(gone)})`,
  );
  const entries = await list(page);
  check(
    entries.length === 1 &&
      entries[0].value.ingredientId === SALT &&
      entries[0].value.amount === undefined &&
      entries[0].value.bought === undefined &&
      entries[0].value.origins[0].kind === 'staple',
    `${label}: one open entry with no amount (${JSON.stringify(entries)})`,
  );
  await page.locator('.stock-staple-state', { hasText: t.state }).waitFor();
  check(
    (await page.locator('.stock-staple-chip.is-gone').count()) === 1,
    `${label}: the staple says "${t.state}"`,
  );
  await fits(page, `${label}: a staple that is gone`);

  // Undo takes both back.
  await page.getByRole('button', { name: t.undo }).click();
  await until(
    'the staple there',
    () => salt(page),
    (r) => r?.present === true,
  );
  await until(
    'the list empty',
    () => list(page),
    (entries) => entries.length === 0,
  );
  check(
    (await list(page)).length === 0 && (await salt(page)).goneAt === undefined,
    `${label}: Undo takes the entry off the list and the staple is there`,
  );

  // Gone again, then bought as Emptio ticks it: back on the next start.
  await goneButton().click();
  await until(
    'the staple out',
    () => salt(page),
    (r) => r?.present === false,
  );
  const [made] = await list(page);
  // A moment after it went out (a later time would also count against the next "gone" below).
  const goneAt = (await salt(page)).goneAt;
  await buy(page, made.key, new Date(Date.parse(goneAt) + 1).toISOString());
  check(
    (await salt(page)).present === false,
    `${label}: bought, but not read yet: still out until the next read`,
  );
  await load(page, origin, 'stock');
  await until(
    'the staple back',
    () => salt(page),
    (r) => r?.present === true,
  );
  const back = await salt(page);
  check(
    back.always === true && Object.keys(back).length === 2,
    `${label}: bought, so there again, a staple and nothing else (${JSON.stringify(back)})`,
  );
  check(
    (await page.locator('.stock-staple-chip.is-gone').count()) === 0,
    `${label}: no staple is shown as gone`,
  );

  // By hand: gone, then "It's there again", and Undo.
  await goneButton().click();
  await page.locator('.stock-staple-chip.is-gone').waitFor();
  await page.getByRole('button', { name: new RegExp(`^${t.salt}.* ${t.again}$`) }).click();
  await page.getByText(t.againToast).waitFor();
  await until(
    'the staple there',
    () => salt(page),
    (r) => r?.present === true,
  );
  await page.getByRole('button', { name: t.undo }).click();
  await page.getByText(t.goneAgain).waitFor();
  await until(
    'the staple out',
    () => salt(page),
    (r) => r?.present === false,
  );
  check(
    (await page.locator('.stock-staple-chip.is-gone').count()) === 1,
    `${label}: by hand it is there again, and Undo makes it gone again`,
  );
  await fits(page, `${label}: after Undo`);

  check(problems.length === 0, `${label}: no console error (${problems.join('; ')})`);
  await context.close();
};

export const staplesGone = async (browser, server) => {
  for (const lang of ['en', 'de']) await run(browser, server.origin, lang);
};
