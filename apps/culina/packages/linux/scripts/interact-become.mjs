// The steps of interact.mjs for "What it can become" on "What I have" (issue 248): two foods are
// ticked, each drawn by the tap itself; the dishes come by themselves, the first is the grain salad, and a
// tap opens it with the tomatoes it was offered with, not as shipped. Which dishes and their order are proven in Node
// (test/can-become.test.ts); here the screen is compared with the page as shipped.
import { sleep } from '@nexumia-de/gjs/tooling/interact-lib';

// Coordinates at 360x720, from the screenshots (90 to 95, as of 2026-12-24).
const GRAIN_SALAD_IN_COOK = [180, 314];
const WHAT_I_HAVE_BUTTON = [91, 686];
const SEARCH = [180, 690];
const FIRST_FOUND_ROW = [180, 125];
const FIRST_DISH = [180, 440];
const BACK_ARROW = [23, 22];
/** The longest the dishes may take to come, ms; about one second on a desktop. */
const PATIENCE = 15000;

export async function becomeSteps({
  session,
  shot,
  check,
  defects,
  changedSince,
  pageOf,
  pan,
  stock,
}) {
  const s = session();
  const stockBefore = stock();
  try {
    await s.start();
    // The salad as shipped, from Cook's list, to compare with.
    await s.touch(180, 600, 180, 300, { stepMs: 60, restMs: 600 });
    await s.click(...GRAIN_SALAD_IN_COOK);
    await sleep(600);
    const shipped = shot('90-become-salad-as-shipped');
    await s.shot(shipped);
    check((await pageOf(s)) === 'dish', 'the grain salad opens from Cook (as shipped)');
    await s.click(...BACK_ARROW);
    await sleep(600);

    await s.click(...WHAT_I_HAVE_BUTTON);
    await sleep(800);
    await s.click(...SEARCH);
    for (const word of ['tomatoes', 'pearl']) {
      await s.type(word);
      await sleep(1300);
      const found = shot(`91-become-found-${word}`);
      await s.shot(found);
      await s.click(...FIRST_FOUND_ROW);
      const drawn = await changedSince(s, found, `92-become-ticked-${word}`);
      check(drawn > 0.02, `"${word}": a tap draws the page anew without a wait`, String(drawn));
    }
    check(pan()?.length === 2, 'two foods are ticked', JSON.stringify(pan()));

    // The dishes come by themselves: until then a tap at their place opens no dish.
    const until = Date.now() + PATIENCE;
    let page = 'search';
    while (page !== 'dish' && Date.now() < until) {
      await sleep(1500);
      await s.shot(shot('93-become-dishes'));
      await s.click(...FIRST_DISH);
      await sleep(600);
      page = await pageOf(s);
    }
    check(page === 'dish', 'a tap on the first dish it can become opens it', page);
    check(pan()?.length === 2, 'and ticks nothing', JSON.stringify(pan()));
    const offered = shot('94-become-salad-as-offered');
    const other = await changedSince(s, shipped, '94-become-salad-as-offered');
    // The same page (name, portions, bar) with the tomatoes for the cucumber: measured 0.003.
    check(
      other > 0.001 && other < 0.05,
      'it is the grain salad with the filling it was offered with, not as shipped',
      String(other),
    );
    await s.click(...BACK_ARROW);
    await sleep(2500);
    await s.shot(shot('95-become-back'));
    check((await pageOf(s)) === 'search', 'back leads to What I have');
    await s.click(...FIRST_DISH);
    await sleep(600);
    const again = await changedSince(s, offered, '95-become-again');
    check(again < 0.002, 'where the dish is still first and opens as before', String(again));
    check(stock() === stockBefore, 'nothing is written to the stock');
    check(defects(s).length === 0, 'no error in the app log (become)', defects(s).join(' | '));
  } finally {
    await s.stop();
  }
}
