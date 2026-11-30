// "Your staples" in a browser, at 360 px in English and in German: the stock list leads with the
// staples section, the set-up screen starts with the whole preselection ticked, two are unticked
// and saved, the stock holds exactly the ticked ones with nothing but "there" and "always there",
// Undo takes the save back, and a dish page's hand-over offer asks for salt while salt is unticked
// (the control) and no longer once it is a staple. Cook offers the set-up once and a "Not now"
// keeps it away. Not proved here: a real phone, a synced storage, the wording by a native reader.
import { check, watch } from './harness.mjs';
import { overflow, smallTargets } from './measure.mjs';
import { putStock, stockItems, stockRecords } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    stock: 'What is there',
    staples: 'Your staples',
    change: 'Change staples',
    save: 'Save staples',
    saved: 'Staples saved.',
    undo: 'Undo',
    salt: 'Salt',
    honey: 'Honey',
    eggs: 'Eggs',
    dish: 'Pan-fried meat loaf',
    open: 'Put on the shopping list',
    go: 'Set up your staples',
    later: 'Not now',
    cook: 'Cook',
  },
  de: {
    locale: 'de-DE',
    stock: 'Vorrat',
    staples: 'Dein Grundvorrat',
    change: 'Grundvorrat ändern',
    save: 'Grundvorrat speichern',
    saved: 'Grundvorrat gespeichert.',
    undo: 'Rückgängig',
    salt: 'Salz',
    honey: 'Honig',
    eggs: 'Eier',
    dish: 'Frikandelle',
    open: 'Auf die Einkaufsliste',
    go: 'Grundvorrat einrichten',
    later: 'Jetzt nicht',
    cook: 'Kochen',
  },
};

const load = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};
const box = (page, name) => page.getByRole('checkbox', { name: new RegExp(`^${name}`) });
// Polled here: page.waitForFunction does not await an async predicate (a promise is truthy), so
// it returned at once and the next page load cut the save short.
const waitItems = async (page, count) => {
  for (let i = 0; i < 200; i++) {
    if ((await stockItems(page)).length === count) return;
    await page.waitForTimeout(25);
  }
  throw new Error(`the stock did not reach ${count} items`);
};
const fits = async (page, label) => {
  const o = await overflow(page);
  check(o.scroll <= 0 && o.wide.length === 0, `${label}: no horizontal scroll (${o.wide})`);
  const small = await smallTargets(page);
  check(small.length === 0, `${label}: every target is at least 44 px (${small.join(', ')})`);
};
const offerLines = async (page, t) => {
  await page.locator('.handover-offer').waitFor();
  await page.getByRole('button', { name: t.open }).first().click();
  const lines = page.locator('.handover-confirm .handover-lines:not(.handover-free) label');
  await lines.first().waitFor();
  return (await lines.allInnerTexts()).map((s) => s.trim());
};

const run = async (browser, origin, lang) => {
  const t = TEXT[lang];
  const label = `360px ${lang} staples`;
  const context = await browser.newContext({
    viewport: { width: 360, height: 800 },
    locale: t.locale,
    serviceWorkers: 'block',
  });
  const problems = watch(context, origin);
  const page = await context.newPage();

  // Cook offers the set-up once; "Not now" keeps it away on the next visit.
  await load(page, origin, 'cook');
  await page.getByRole('link', { name: t.go }).waitFor();
  await fits(page, `${label}: the offer on Cook`);
  await page.getByRole('button', { name: t.later }).click();
  await load(page, origin, 'cook');
  await page.locator('.dish-rows .dish-row').first().waitFor();
  check(
    (await page.locator('.staples-offer').count()) === 0,
    `${label}: declined, not offered again`,
  );

  await load(page, origin, 'stock');
  check(
    (await page.getByRole('heading', { level: 2, name: t.staples }).count()) === 1,
    `${label}: the stock leads with the staples`,
  );
  await page.getByRole('link', { name: t.change }).click();
  await page.getByRole('heading', { level: 1, name: t.staples }).waitFor();
  await box(page, t.salt).waitFor();
  const all = await page.getByRole('checkbox').count();
  check(
    all >= 25 && all <= 40 && (await page.getByRole('checkbox', { checked: true }).count()) === all,
    `${label}: ${all} staples, all ticked`,
  );
  await fits(page, `${label}: the set-up screen`);

  await box(page, t.salt).click();
  await box(page, t.honey).click();
  await page.getByRole('button', { name: t.save }).click();
  await page.getByRole('heading', { level: 1, name: t.stock }).waitFor();
  await waitItems(page, all - 2);
  const items = await stockItems(page);
  const records = Object.values(await stockRecords(page)).map((r) => Object.keys(r).sort());
  check(
    items.every((i) => i.always === true) && records.every((k) => k.join() === 'always,present'),
    `${label}: each is written as there and always there, nothing else (${records[0]})`,
  );
  await fits(page, `${label}: the stock with staples`);

  // Undo takes the whole save back.
  await page.getByRole('button', { name: t.undo }).click();
  await waitItems(page, 0);
  check(true, `${label}: Undo takes the save back`);
  await load(page, origin, 'stock/staples');
  await box(page, t.salt).waitFor();
  await box(page, t.salt).click();
  await box(page, t.honey).click();
  await page.getByRole('button', { name: t.save }).click();
  await waitItems(page, all - 2);

  // The control: salt is unticked, so the dish page asks for it.
  await load(page, origin, 'cook');
  await page.locator('.dish-rows .dish-row', { hasText: t.dish }).first().click();
  await page.getByRole('heading', { level: 1, name: new RegExp(`^${t.dish}`) }).waitFor();
  const asked = await offerLines(page, t);
  check(
    asked.some((l) => l.startsWith(t.salt)),
    `${label}: unticked salt is asked for (${asked.join(' | ')})`,
  );
  check(
    !asked.some((l) => l.startsWith(t.eggs)),
    `${label}: the staple "Egg" covers the dish's whole eggs (${asked.join(' | ')})`,
  );

  await load(page, origin, 'stock/staples');
  await box(page, t.salt).click();
  await page.getByRole('button', { name: t.save }).click();
  await waitItems(page, all - 1);
  await load(page, origin, 'cook');
  await page.locator('.dish-rows .dish-row', { hasText: t.dish }).first().click();
  await page.getByRole('heading', { level: 1, name: new RegExp(`^${t.dish}`) }).waitFor();
  const now = await offerLines(page, t);
  check(
    now.length > 0 && !now.some((l) => l.startsWith(t.salt)),
    `${label}: salt as a staple is no longer asked for (${now.join(' | ')})`,
  );

  check(problems.length === 0, `${label}: no console error (${problems.join('; ')})`);
  await context.close();
};

// Unticking an always-there item with an amount takes only "always there" away, the amount stays;
// and with a catalogue that does not load, the preselection is not written as records the stock
// cannot show. In English only: neither depends on the language.
const edges = async (browser, origin) => {
  const t = TEXT.en;
  const label = '360px en staples';
  const newContext = () =>
    browser.newContext({ viewport: { width: 360, height: 800 }, serviceWorkers: 'block' });
  const saved = async (page) => {
    await page.getByRole('button', { name: t.save }).click();
    await page.getByText(t.saved).waitFor();
  };

  const context = await newContext();
  const page = await context.newPage();
  await load(page, origin, 'stock/staples');
  await box(page, 'Butter').waitFor();
  const all = await page.getByRole('checkbox').count();
  await saved(page);
  await waitItems(page, all);
  const butter = { present: true, always: true, amount: { value: 250, unit: 'g' } };
  await putStock(page, { 'fdc-group-butter': butter });
  await load(page, origin, 'stock/staples');
  await box(page, 'Butter').click();
  await saved(page);
  const kept = (await stockRecords(page))['fdc-group-butter'];
  check(
    kept?.present === true && kept.always === undefined && kept.amount?.value === 250,
    `${label}: unticking butter with an amount keeps the amount (${JSON.stringify(kept)})`,
  );
  await context.close();

  const slow = await newContext();
  await slow.route('**/catalogue.json', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.continue();
  });
  const third = await slow.newPage();
  await load(third, origin, 'stock/staples');
  const early = await third.getByRole('checkbox').allInnerTexts();
  check(
    early.every((name) => !name.includes('fdc-')),
    `${label}: no id is shown while the catalogue loads (${early.slice(0, 3).join(', ')})`,
  );
  await slow.close();

  const offline = await newContext();
  await offline.route('**/catalogue.json', (route) => route.abort());
  const second = await offline.newPage();
  await load(second, origin, 'stock/staples');
  await saved(second);
  const written = Object.keys(await stockRecords(second));
  check(
    written.length === 0,
    `${label}: without the catalogue nothing is written (${written.join(', ')})`,
  );
  await offline.close();
};

export const staples = async (browser, server) => {
  for (const lang of ['en', 'de']) await run(browser, server.origin, lang);
  await edges(browser, server.origin);
};
