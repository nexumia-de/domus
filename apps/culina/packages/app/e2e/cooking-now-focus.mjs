// The keyboard focus on "Cooking now" and "What I have" when an answer comes in late and the screen
// draws itself again (issue 283), at 360 x 720: whatever control had the focus has it afterwards and
// nothing scrolls. The dishes of "What it can become" and the pairings are held back by the test
// until the control has the focus. Also "Show N more" with the keyboard (issue 288): every press
// gives the focus to the first row it added, inside the window, and a key held down ticks nothing.
// Not proved: a screen reader, a browser other than Chromium.
import { check, until, watch } from './harness.mjs';
import { holdSlices } from './late-answers.mjs';

const CHICKEN = 'fdc-group-chicken';
const CARROTS = 'fdc-170393';
const ONIONS = 'fdc-170000';

/** What has the focus, in words that stay the same when it is drawn anew. */
const focused = (page) =>
  page.evaluate(() => {
    const n = document.activeElement;
    return n === null || n === document.body
      ? 'nothing'
      : [n.tagName, n.className, n.dataset.id, n.dataset.section, n.getAttribute('href')]
          .concat(n.closest('[data-part]')?.dataset.part)
          .filter((word) => word)
          .join(' ');
  });
const settled = (page) => page.locator('.cooking-results:not([aria-busy])').waitFor();
const chip = (page, id) => page.locator(`.cooking-chip[data-id="${id}"]`);

const PHONE = { width: 360, height: 720 };
const DESKTOP = { width: 1000, height: 700 };

const open = async (browser, server, action, pairings = Promise.resolve(), viewport = PHONE) => {
  const context = await browser.newContext({
    viewport,
    locale: 'en-GB',
    serviceWorkers: 'block',
  });
  const problems = watch(context, server.origin);
  await context.addInitScript(holdSlices);
  await context.route('**/pairings.json', async (route) => {
    await pairings;
    await route.continue();
  });
  const page = await context.newPage();
  await page.goto(`${server.origin}/?no-sw&e2e-store#/cook/${action}`);
  await page.locator('.cooking-starter').first().waitFor();
  return { context, page, problems };
};
const tickFound = async (page, word, id) => {
  await page.getByLabel('Search an ingredient').fill(word);
  await page.locator(`.cooking-row[data-id="${id}"]`).click();
  await chip(page, id).waitFor();
};

/** Takes the onions out, gives `control` the focus, lets the dishes come in; then puts them back. */
const duringDishes = async (page, label, control) => {
  await page.evaluate(() => (window.heldSlices = []));
  await chip(page, ONIONS).click();
  await control.focus();
  const before = await focused(page);
  // The cook has scrolled on: giving the focus back must not pull the page to the control.
  await page.evaluate(() => window.scrollTo(0, 0));
  const busy = await page.locator('.cooking-results[aria-busy]').count();
  await page.evaluate(() => window.releaseSlices());
  await settled(page);
  const after = await focused(page);
  const top = await page.evaluate(() => window.scrollY);
  check(
    busy === 1 && before !== 'nothing' && after === before && top === 0,
    `${label} keeps the focus when the dishes come in, nothing scrolls (${before} -> ${after}, ${top} px)`,
  );
  await page.locator('.fr-toast-action').click();
  await chip(page, ONIONS).waitFor();
  await settled(page);
};

/** The row with the focus: where it stands among the rows of `list`, and whether all of it is seen. */
const focusedRow = (list) =>
  list.evaluate((root) => {
    const row = document.activeElement;
    const { top, bottom, left, width } = row.getBoundingClientRect();
    const seen = [top + 2, bottom - 2].every((y) =>
      row.contains(document.elementFromPoint(left + width / 2, y)),
    );
    return { at: [...root.querySelectorAll('.cooking-row')].indexOf(row), seen, top, bottom };
  });

/**
 * Presses the last "Show more" of `list` with Enter, the button at the lower edge of the window,
 * where a row, which is taller, has the least room. The key is held down for a moment.
 */
const pressMore = async (page, label, list, left) => {
  const more = list.locator('.cooking-more').last();
  const rows = list.locator('.cooking-row');
  const chips = await page.locator('.cooking-chip').count();
  const before = await rows.count();
  await more.focus();
  await more.evaluate((n) => n.scrollIntoView({ block: 'end' }));
  await page.keyboard.down('Enter');
  const { at, seen, top, bottom } = await focusedRow(list);
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  const after = await rows.count();
  check(
    after > before && (await more.count()) === left && at === before && seen,
    `${label} gives it to the first row it added, in view (row ${at} of ${before} -> ${after}, ${Math.round(top)} to ${Math.round(bottom)} px)`,
  );
  check(
    (await page.locator('.cooking-chip').count()) === chips,
    `${label}: Enter held down ticks nothing`,
  );
  await page.keyboard.press('Tab');
  check((await focusedRow(list)).at === before + 1, `${label}: Tab goes on to the next added row`);
};

const dishes = async (browser, server) => {
  const { context, page, problems } = await open(browser, server, 'now');
  await tickFound(page, 'carrots', CARROTS);
  await tickFound(page, 'onions', ONIONS);
  await page.locator('.cooking-group').first().waitFor();
  await settled(page);
  const label = '360px cooking now, focus:';
  const group = page.locator('.cooking-group[data-part="vegetable"]');
  const controls = [
    ['the switch to one list', page.getByLabel('All in one list, by fit')],
    ['a row', group.locator('.cooking-row').first()],
    ['the heading of a group', group.locator('summary')],
    ['"Show more"', group.locator('.cooking-more')],
    ['"What it may still need"', page.locator('.cooking-results .taste-needs summary')],
    ['a chip', chip(page, CARROTS)],
  ];
  for (const [name, control] of controls) await duringDishes(page, `${label} ${name}`, control);

  // "Show more" with the keyboard. The group shows all it has with one press.
  await pressMore(page, `${label} the last "Show more"`, group, 0);
  // "Everything else" of the one list has hundreds, and so has what a search finds.
  await page.getByLabel('All in one list, by fit').check();
  const rest = page.locator('.cooking-results');
  await pressMore(page, `${label} "Show more" with more left`, rest, 1);
  await pressMore(page, `${label} "Show more" pressed again`, rest, 1);
  await page.getByLabel('Search an ingredient').fill('a');
  await page.locator('.cooking-list-heading', { hasText: 'Found' }).waitFor();
  await pressMore(page, `${label} "Show more" of what a search found`, rest, 1);
  check(problems.length === 0, `${label} no console errors or foreign requests ${problems}`);
  await context.close();
};

/** The same press at the desktop size, where the navigation is at the side. */
const desktop = async (browser, server) => {
  const { context, page } = await open(browser, server, 'now', undefined, DESKTOP);
  await tickFound(page, 'carrots', CARROTS);
  await settled(page);
  await page.getByLabel('All in one list, by fit').check();
  const list = page.locator('.cooking-results');
  await pressMore(page, '1000px cooking now, focus: "Show more"', list, 1);
  await context.close();
};

/** The pairings come in while a common food, a dish or a chip has the focus. */
const pairings = async (browser, server) => {
  for (const [name, find] of [
    ['a common food', (page) => page.locator('.cooking-starter').nth(2)],
    ['a dish', (page) => page.locator('.become-row').nth(1)],
    ['a chip', (page) => chip(page, CHICKEN)],
  ]) {
    let letThrough;
    const gate = new Promise((resolve) => (letThrough = resolve));
    const { context, page } = await open(browser, server, 'have', gate);
    await page.locator(`.cooking-starter[data-id="${CHICKEN}"]`).click();
    await page.locator('.become-row').nth(1).waitFor();
    await settled(page);
    await find(page).focus();
    const before = await focused(page);
    const loading = page.locator('.cooking-results').getByText('Loading the flavour data…');
    const waited = await loading.count();
    letThrough();
    await until(
      'the pairings',
      () => loading.count(),
      (n) => n === 0,
    );
    const after = await focused(page);
    check(
      waited === 1 && before !== 'nothing' && after === before,
      `360px what I have, focus: ${name} keeps it when the pairings come in (${before} -> ${after})`,
    );
    await context.close();
  }
};

export const cookingNowFocus = async (browser, server) => {
  await dishes(browser, server);
  await desktop(browser, server);
  await pairings(browser, server);
};
