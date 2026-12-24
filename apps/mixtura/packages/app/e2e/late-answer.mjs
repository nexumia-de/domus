// A tasting note while something the page waited for comes in and redraws it (issue 286): between
// two words, between press and release of "Save note" (mouse and touch), and while the saved note is
// read back. Every time the note must be listed in full. Then the open Sort menu of the drinks list
// (issue 291): it stays open with the focus where it was, and closes when the person closes it or
// goes elsewhere. The late answer is held by the test: the
// browser's word on persistent storage, asked for after the first save, and the read of the notes.
// A real slow phone, its on-screen keyboard and a real sync are not proved here.
//
//   node e2e/late-answer.mjs [width height] [--throttle=N] [--slow-frames=MS]
/* global window, document, IDBObjectStore -- in functions the page runs */
import { launch, throttle } from './browser.mjs';
import { expect, serve } from './serve.mjs';

const args = process.argv.slice(2);
const [width = 1200, height = 800] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const site = await serve();
const browser = await launch();

/** Installed before the app: both answers wait for the test. */
function installHolds() {
  Object.defineProperty(navigator.storage, 'persisted', { value: async () => false });
  Object.defineProperty(navigator.storage, 'persist', {
    value: () => new Promise((resolve) => (window.__answer = () => resolve(true))),
  });
  // While `__reads` is a list, a finished read of the notes is kept in it.
  const real = IDBObjectStore.prototype.get;
  IDBObjectStore.prototype.get = function (key) {
    const { transaction } = this;
    if (window.__reads && key[1] === 'tasting' && transaction.mode === 'readonly') {
      const done = transaction.oncomplete;
      transaction.oncomplete = () => window.__reads.push(done);
    }
    return real.call(this, key);
  };
}

const field = (page) => page.locator('[data-tasting] textarea');
const save = (page) => page.locator('[data-action="tasting-save"]');

/** A new drink just saved, its page open, the browser's answer still out. */
const newDrink = async (touch = false) => {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.addInitScript(installHolds);
  await throttle(page, args);
  await page.goto(`${site.url}#/drinks/new`, { waitUntil: 'load' });
  await page.locator('select#template').selectOption({ label: 'Daiquiri' });
  await page.locator('input#name').fill('Late Daiquiri');
  await page.locator('[data-line-card] .line-ingredient').first().click();
  await page.locator('[data-focus="pick-search"]').fill('light rum');
  await page.locator('[data-focus="pick-search"]').press('Enter');
  await page.locator('.picker-sheet').waitFor({ state: 'detached' });
  await page.keyboard.type('60 ml');
  await page.locator('[data-action="save"]').click();
  await field(page).waitFor();
  await page.waitForFunction(() => window.__answer !== undefined);
  return { context, page };
};

/** Lets the answer in; `drawn` says whether the page redrew (the old nodes are gone). */
const answer = async (page) => {
  await page.evaluate(() => {
    window.__before = document.querySelector('[data-tasting]');
    window.__answer();
  });
  // While a finger is down nothing on the page says that the answer is in.
  await page.waitForTimeout(500);
};
const redrawn = (page) => page.waitForFunction(() => window.__before?.isConnected === false);

const lost = [];
/** The note is listed as `text`, or the check says what the page shows instead. */
const listed = async (page, label, text) => {
  await page
    .locator('[data-tasting-list]')
    .waitFor({ timeout: 10000 })
    .catch(() => undefined);
  const card = (await page.locator('[data-tasting]').innerText()).split('\n');
  const ok = card.includes(`You: ${text}`);
  console.log(`${ok ? 'ok' : 'FAILED'}: ${label}: "${text}" is listed (${card.join(' | ')})`);
  if (!ok) lost.push(label);
};

// ---- An answer between two words, with the caret in the middle ----
{
  const { context, page } = await newDrink();
  await field(page).click();
  await page.keyboard.type('too lime');
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await answer(page);
  await redrawn(page);
  await page.keyboard.type('much ');
  await save(page).click();
  await listed(page, 'an answer while typing', 'too much lime');
  await context.close();
}

// ---- An answer between press and release ----
for (const touch of [false, true]) {
  const { context, page } = await newDrink(touch);
  await field(page).fill('just right');
  await save(page).scrollIntoViewIfNeeded();
  const box = await save(page).boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const cdp = await context.newCDPSession(page);
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  if (touch) await send('touchStart', [at]);
  else {
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
  }
  await answer(page);
  if (touch) await send('touchEnd', []);
  else await page.mouse.up();
  await listed(page, `an answer while ${touch ? 'a finger' : 'the mouse'} is down`, 'just right');
  await redrawn(page);
  await context.close();
}

// ---- A second tap while the saved note is read back ----
{
  const { context, page } = await newDrink();
  await field(page).fill('once more');
  await page.evaluate(() => {
    window.__before = document.querySelector('[data-tasting]');
    window.__reads = [];
  });
  await save(page).click();
  await page.waitForFunction(() => window.__reads.length > 0);
  await redrawn(page);
  const kept = await field(page).inputValue();
  await save(page).click();
  // The second write asks for the notes again; both reads end now.
  await page.waitForFunction(() => window.__reads.length > 1);
  await page.evaluate(() => {
    for (const end of window.__reads) end();
  });
  await listed(page, `a second tap, "${kept}" in the field`, 'once more');
  await context.close();
}

// ---- An answer while the Sort menu is open ----
{
  const { context, page } = await newDrink();
  const says = (label, ok) => {
    console.log(`${ok ? 'ok' : 'FAILED'}: ${label}`);
    if (!ok) lost.push(label);
  };
  const sort = page.locator('[data-focus="sort"]');
  const menu = page.getByRole('menu', { name: 'Sort drinks by' });
  const go = (hash) => page.evaluate((to) => (window.location.hash = to), hash);
  const focused = () =>
    page.evaluate(() => document.activeElement?.textContent?.trim().slice(0, 30));
  const isOpen = async () =>
    (await menu.isVisible()) && (await sort.getAttribute('aria-expanded')) === 'true';
  await go('#/drinks');
  await page.locator('.pane.list .list-rows li').first().waitFor();
  await sort.click();
  await page.keyboard.press('ArrowDown');
  await page.evaluate(() => {
    window.__before = document.querySelector('[data-focus="sort"]');
    window.__answer();
  });
  await redrawn(page);
  says('an answer while Sort is open: the menu stays open', await isOpen());
  const entry = await focused();
  says(`the focus stays on its entry (${entry})`, entry === 'Recently changed');
  await page.keyboard.press('ArrowDown');
  says('the arrow keys go on from there', (await focused()) === 'Template');

  // It still closes: by Escape, a click outside, a choice, another screen and the way back.
  if (!(await isOpen())) await sort.click();
  await page.keyboard.press('Escape');
  says('Escape closes it', !(await isOpen()));
  await sort.click();
  await page.mouse.click(5, height - 5);
  says('a click outside closes it', !(await isOpen()));
  await sort.click();
  await menu.getByRole('menuitemradio', { name: 'Template' }).click();
  await page.waitForFunction(() => window.location.hash.includes('sort=template'));
  await page.getByRole('button', { name: 'Sort, Template' }).waitFor();
  says('a choice closes it', !(await isOpen()));
  await sort.click();
  await go('#/settings');
  await sort.waitFor({ state: 'detached' });
  await go('#/drinks?sort=template');
  await sort.waitFor();
  says('it is closed after another screen', !(await isOpen()));
  // At desktop size the list, and with it the button, stays beside the drink.
  await sort.click();
  await page.evaluate(() => {
    window.__before = document.querySelector('[data-focus="sort"]');
    window.location.hash = document.querySelector('.list-rows a.row').getAttribute('href');
  });
  await redrawn(page);
  says('a drink that opens closes it', !(await isOpen()));
  await context.close();
}

await site.close();
await browser.close();
expect(lost.length === 0, `nothing is lost to a late answer (${lost.join(', ')})`);
console.log(`late-answer ${width}x${height}: passed`);
