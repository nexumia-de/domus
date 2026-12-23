// A tap whose finger is down while a late answer comes in (issue 255), at 360 x 720, in "What I have"
// and "Cooking now", with the mouse and with a touch: the pairings, and the dishes of "What it can
// become", are held back until the finger is on a found food, and let through before it lifts. The
// food is ticked and the field is empty, and the answer is drawn afterwards; a finger that scrolls
// away instead ticks nothing and the answer is drawn too. The answers are held by the test: a real
// slow connection and a real phone are not proved here.
import { check, until, watch } from './harness.mjs';

const LOADING = 'Loading the flavour data…';
const CHICKEN = 'fdc-group-chicken';
const CAULIFLOWER = 'fdc-169986';

/** Holds what the page asks for with `setTimeout(…, 0)` (the slices of "What it can become") while `heldSlices` is set. */
const holdSlices = () => {
  const later = window.setTimeout.bind(window);
  window.heldSlices = undefined;
  window.setTimeout = (run, ms, ...rest) =>
    ms === 0 && window.heldSlices !== undefined
      ? window.heldSlices.push(run)
      : later(run, ms, ...rest);
  window.releaseSlices = () => {
    // Every slice to the last one, at once: on a busy machine they outlast any fixed wait.
    for (const run of window.heldSlices) run();
    window.heldSlices = undefined;
  };
};

/** The line that stands above the list until the pairings are drawn. */
const loading = (page) => page.locator('.cooking-results').getByText(LOADING);

const chipIds = (page) =>
  page.locator('.cooking-pan .cooking-chip').evaluateAll((n) => n.map((c) => c.dataset.id));

/** A finger or the mouse on the middle of `locator`: down now, up or scrolled away later. */
const press = async (page, locator, touch) => {
  const box = await locator.boundingBox();
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (!touch) {
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    return { up: () => page.mouse.up() };
  }
  const cdp = await page.context().newCDPSession(page);
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  await send('touchStart', [at]);
  return {
    up: () => send('touchEnd', []),
    scroll: async () => {
      for (const dy of [20, 60, 120]) await send('touchMove', [{ x: at.x, y: at.y - dy }]);
    },
  };
};

const open = async (browser, server, action, touch) => {
  const context = await browser.newContext({
    viewport: { width: 360, height: 720 },
    locale: 'en-GB',
    serviceWorkers: 'block',
    hasTouch: touch,
  });
  const problems = watch(context, server.origin);
  await context.addInitScript(holdSlices);
  let letThrough;
  const gate = new Promise((resolve) => (letThrough = resolve));
  await context.route('**/pairings.json', async (route) => {
    await gate;
    await route.continue();
  });
  const page = await context.newPage();
  await page.goto(`${server.origin}/?no-sw&e2e-store#/cook/${action}`);
  await page.locator('.cooking-starter').first().waitFor();
  return { context, page, problems, letThrough };
};

/** Chicken is ticked and "cauliflower" typed; the answer to `what` is still out. */
const typed = async (page, what) => {
  if (what === 'dishes') await page.evaluate(() => (window.heldSlices = []));
  await page.locator(`.cooking-starter[data-id="${CHICKEN}"]`).click();
  await page.getByLabel('Search an ingredient').click();
  await page.keyboard.type('cauliflower');
  // The other answer is in, so the held one alone comes during the press.
  if (what === 'dishes') await loading(page).waitFor({ state: 'detached' });
  else await page.locator('.cooking-results:not([aria-busy])').waitFor();
  const first = page.locator('.cooking-row').first();
  await first.waitFor();
  return first;
};

/** Lets the answer in and waits until the page has it (the frames after it give a redraw its time). */
const answer = async (page, what, letThrough) => {
  if (what === 'pairings') {
    const got = page.waitForResponse('**/pairings.json');
    letThrough();
    await (await got).finished();
  } else await page.evaluate(() => window.releaseSlices());
  // Read and worked out within the press: nothing on the page says so while the redraw waits.
  await page.waitForTimeout(1500);
};

const tap = async (browser, server, action, touch, what) => {
  const label = `360px ${action}, ${touch ? 'touch' : 'mouse'}, ${what} arrive while pressed`;
  const { context, page, problems, letThrough } = await open(browser, server, action, touch);
  if (what === 'dishes') letThrough();
  const first = await typed(page, what);
  const finger = await press(page, first, touch);
  await answer(page, what, letThrough);
  await finger.up();
  const ids = await until(
    `${label}: the end of the tap`,
    () => chipIds(page),
    (now) => now.length === 2,
    80,
  ).catch(() => chipIds(page));
  const value = await page.getByLabel('Search an ingredient').inputValue();
  check(
    [...ids].sort().join() === [CAULIFLOWER, CHICKEN].sort().join() && value === '',
    `${label}: the tap ticks the food and empties the field (${ids}, "${value}")`,
  );
  await page.getByLabel('Search an ingredient').fill('');
  await loading(page).waitFor({ state: 'detached' });
  await page.locator('.cooking-results:not([aria-busy]) .become-row').first().waitFor();
  check(problems.length === 0, `${label}: the answer is drawn after it, no errors ${problems}`);
  await context.close();
};

const scrolledAway = async (browser, server) => {
  const label = '360px have, touch, pairings arrive while pressed, then a scroll';
  const { context, page, letThrough } = await open(browser, server, 'have', true);
  // One food ticked and nothing typed: the common foods and the dishes are long enough to scroll.
  await page.locator(`.cooking-starter[data-id="${CHICKEN}"]`).click();
  await page.locator('.cooking-results:not([aria-busy]) .become-row').first().waitFor();
  const finger = await press(page, page.locator('.cooking-starter').first(), true);
  await answer(page, 'pairings', letThrough);
  const waits = await loading(page).count();
  await finger.scroll();
  await loading(page).waitFor({ state: 'detached' });
  await finger.up();
  check(
    waits === 1 && (await chipIds(page)).join() === CHICKEN && page.url().endsWith('#/cook/have'),
    `${label}: nothing is ticked or opened, and the list is drawn once the finger scrolls`,
  );
  await context.close();
};

export const tapDuringAnswer = async (browser, server) => {
  for (const action of ['have', 'now'])
    await Promise.all(
      [false, true].flatMap((touch) =>
        ['pairings', 'dishes'].map((what) => tap(browser, server, action, touch, what)),
      ),
    );
  await scrolledAway(browser, server);
};
