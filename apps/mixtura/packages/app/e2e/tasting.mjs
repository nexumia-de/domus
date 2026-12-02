// The household's preferred version and the tasting notes in a real browser: three versions of a
// drink, a note on two of them, the mark on the older one, the drink opening with it, the
// history and the comparison with the notes, a new version that does not take the mark, a restore
// that moves it, and a reload that keeps it all. Screenshots go to dist/walk/; with --docs also
// to docs/screenshots/ at scale 2 as tasting-*.png.
//
//   node e2e/tasting.mjs [width height] [--docs] [--slow-frames=MS]
/* global document, location, innerWidth -- in functions the page runs */
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, throttle } from './browser.mjs';
import { expect, serve } from './serve.mjs';

const args = process.argv.slice(2);
const docs = args.includes('--docs');
const [width = 1200, height = 800] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const OUT = resolve('dist', 'walk');
const DOCS = resolve('..', '..', 'docs', 'screenshots');
mkdirSync(OUT, { recursive: true });

const site = await serve();
const browser = await launch();
const context = await browser.newContext({
  viewport: { width, height },
  deviceScaleFactor: docs ? 2 : 1,
});
const page = await context.newPage();
page.on('pageerror', (error) => {
  throw error;
});
await throttle(page, args);
const external = [];
page.on('request', (r) => {
  if (!r.url().startsWith(site.url) && !r.url().startsWith('data:')) external.push(r.url());
});

const shot = (name) =>
  Promise.all([
    page.screenshot({ path: join(OUT, `tasting-${name}-${width}x${height}.png`) }),
    docs
      ? page.screenshot({ path: join(DOCS, `tasting-${name}-${width}x${height}.png`) })
      : undefined,
  ]);
const open = async (address) => {
  await page.goto('about:blank');
  await page.goto(`${site.url}${address}`, { waitUntil: 'load' });
  await page.locator('.fr-header h1').last().waitFor({ timeout: 5000 });
};
const cards = () => page.locator('[data-line-card]');
const saveButton = () => page.locator('[data-action="save"]');
const tags = () => page.locator('.tags .tag').allInnerTexts();
const pickIngredient = async (line, search) => {
  await cards().nth(line).locator('.line-ingredient').click();
  const field = page.locator('[data-focus="pick-search"]');
  await field.fill(search);
  await field.press('Enter');
  await page.waitForFunction(() => !location.hash.includes('sheet='));
};
const setAmount = (line, text) => cards().nth(line).locator('input[name="amount"]').fill(text);
const saveWithNote = async (note) => {
  await saveButton().click();
  await page.locator('.save-sheet').waitFor({ timeout: 5000 });
  await page.locator('#save-note').fill(note);
  await page.locator('[data-action="save-confirm"]').click();
  await page.locator('.spec').waitFor({ timeout: 5000 });
};
const noOverflow = async (where) => {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(!wide, `no horizontal scrolling ${where}`);
};
const writeNote = async (text) => {
  await page.locator('[data-tasting] textarea').fill(text);
  await page.locator('[data-action="tasting-save"]').click();
  await page.locator('[data-tasting-list]').waitFor();
  expect(
    (await page.locator('[data-tasting-list]').innerText()).includes(`You: ${text}`),
    `the note "${text}" is listed after its author`,
  );
};

// ---- A drink with three versions ----
await open('#/drinks/new');
await page.locator('select#template').selectOption({ label: 'Daiquiri' });
await page.locator('input#name').fill('Tasting Daiquiri');
await pickIngredient(0, 'light rum');
await page.keyboard.type('60 ml');
await pickIngredient(1, 'lime juice');
await page.keyboard.type('1 oz');
await pickIngredient(2, 'simple syrup');
await page.keyboard.type('3/4 oz');
await saveButton().click();
await page.locator('.spec').waitFor({ timeout: 5000 });
const lineage = decodeURIComponent(await page.evaluate(() => location.hash)).split('/')[2];
expect(!(await page.locator('[data-preferred]').count()), 'one version offers no mark to choose');
await open(`#/drinks/${lineage}/edit`);
await setAmount(2, '15 ml');
await saveWithNote('Less syrup');
await open(`#/drinks/${lineage}/edit`);
await setAmount(1, '40 ml');
await saveWithNote('More lime');
const limeOf = async (address) => {
  await open(address);
  return cards().nth(1).locator('input[name="amount"]').inputValue();
};
const limeNewest = await limeOf(`#/drinks/${lineage}/edit`);

// ---- Notes on the newest version; no mark yet ----
await open(`#/drinks/${lineage}`);
await page.locator('[data-tasting]').waitFor();
expect((await tags()).includes('Version 3'), 'without a mark the drink opens with the newest');
expect(!(await page.locator('[data-newer]').count()), 'and says nothing of a newer version');
expect(
  (await page.locator('[data-tasting]').innerText()).includes('No tasting notes yet'),
  'a version without notes says so',
);
await writeNote('too sour, less lime');
await shot('spec-notes');

// ---- A note and the mark on version 2 ----
await open(`#/drinks/${lineage}/v/2`);
await page.locator('[data-preferred]').waitFor();
await writeNote('just right');
await page.locator('[data-action="preferred"]').click();
await page.waitForFunction(() =>
  document
    .querySelector('[data-preferred] [data-action="preferred"]')
    ?.textContent?.includes('Remove'),
);
expect((await tags()).includes('Preferred'), 'version 2 is tagged Preferred');
await page.locator('[data-preferred]').scrollIntoViewIfNeeded();
await shot('version');
await noOverflow('on a version');

// ---- The drink opens with it ----
await open(`#/drinks/${lineage}`);
await page.locator('[data-newer]').waitFor();
let seen = await tags();
expect(seen.includes('Version 2') && seen.includes('Preferred'), 'the drink opens with version 2');
expect(
  (await page.locator('[data-newer]').innerText()).includes('Version 3 is newer'),
  'it says that a newer version exists',
);
expect(
  (await page.locator('[data-tasting]').innerText()).includes('just right'),
  'it shows the notes of that version',
);
expect(
  !(await page.locator('.bar-buttons a[data-focus="edit"]').count()) &&
    (await page.locator('.bar-buttons [data-action="restore"]').count()) === 1,
  'an older version is not edited: Restore as New Version stands where Edit was',
);
await shot('spec-preferred');
await page.locator('[data-preferred]').scrollIntoViewIfNeeded();
await shot('spec-cards');
await noOverflow('on the drink');

// A riff starts from the version shown, not from the newest.
await page.locator('.bar-buttons a', { hasText: 'Riff' }).click();
await page.locator('[data-line-card]').first().waitFor();
const limeRiff = await cards().nth(1).locator('input[name="amount"]').inputValue();
expect(
  limeRiff !== limeNewest,
  `a riff starts from version 2 (lime ${limeRiff}, newest ${limeNewest})`,
);

// ---- History and comparison show the notes ----
await open(`#/drinks/${lineage}/versions`);
await page.locator('.version-row .tasting-note').first().waitFor();
const rows = await page.locator('.version-row').allInnerTexts();
expect(
  rows[0].includes('too sour, less lime') && rows[1].includes('just right'),
  'the history shows the notes under their versions',
);
expect(
  rows[1].includes('Preferred') && !rows[0].includes('Preferred'),
  'and marks the preferred version',
);
await shot('versions');
await noOverflow('in the history');
await open(`#/drinks/${lineage}/versions?a=2&b=3`);
await page.locator('[data-diff-tasting]').waitFor();
const compared = await page.locator('[data-diff-tasting]').innerText();
expect(
  compared.includes('just right') && compared.includes('too sour, less lime'),
  'the comparison shows the notes of both versions',
);
await shot('diff');
await noOverflow('in the comparison');

// ---- A new version does not take the mark ----
await open(`#/drinks/${lineage}/edit`);
await setAmount(0, '50 ml');
await saveWithNote('Less rum');
await open(`#/drinks/${lineage}`);
await page.locator('[data-newer]').waitFor();
expect((await tags()).includes('Version 2'), 'a new version 4 leaves the drink on version 2');

// ---- Restoring the preferred version moves the mark ----
await page.locator('[data-action="restore"]').click();
await page.waitForFunction(() => document.querySelectorAll('.version-row').length === 5);
await open(`#/drinks/${lineage}`);
await page.locator('.spec').waitFor();
seen = await tags();
expect(
  seen.includes('Version 5') && seen.includes('Preferred'),
  'the restored copy, version 5, is the preferred one now',
);
expect(!(await page.locator('[data-newer]').count()), 'and it is the newest');

// ---- Restoring another version leaves the mark ----
await open(`#/drinks/${lineage}/v/1`);
await page.locator('[data-action="restore"]').click();
await page.waitForFunction(() => document.querySelectorAll('.version-row').length === 6);
await open(`#/drinks/${lineage}`);
await page.locator('[data-newer]').waitFor();
expect((await tags()).includes('Version 5'), 'restoring version 1 leaves the mark on version 5');

// ---- A reload keeps the mark and the notes; clearing the mark opens the newest ----
await page.reload({ waitUntil: 'load' });
await page.locator('[data-newer]').waitFor();
expect((await tags()).includes('Version 5'), 'a reload keeps the mark');
await open(`#/drinks/${lineage}/v/2`);
await page.locator('[data-tasting-list]').waitFor();
expect(
  (await page.locator('[data-tasting-list]').innerText()).includes('just right'),
  'a reload keeps the note',
);
await open(`#/drinks/${lineage}/v/5`);
await page.locator('[data-action="preferred"]').click();
await page.waitForFunction(() =>
  document
    .querySelector('[data-preferred] [data-action="preferred"]')
    ?.textContent?.includes('Make'),
);
await open(`#/drinks/${lineage}`);
await page.locator('.spec').waitFor();
expect((await tags()).includes('Version 6'), 'without the mark the drink opens with the newest');

// ---- A note is cleared with its button ----
await open(`#/drinks/${lineage}/v/2`);
await page.locator('[data-action="tasting-clear"]').click();
await page.waitForFunction(() => !document.querySelector('[data-tasting-list]'));

await site.close();
await browser.close();
console.log(`tasting ${width}x${height}: external requests ${external.length}`);
