// The steps of interact.mjs for the choice of filling (issue 220), on the burritos: the second option
// of the combo row "Sauce" (the guacamole for the lime sour cream) is chosen with the pointer, the
// first again with the keys alone, which works only while the row has the focus. After each choice
// the page is still the dish page, the radio button of the combination follows and the list of the
// sauce's ingredients is another one, under the same beans. No text is read.
import { sleep } from '@nexumia-de/gjs/tooling/interact-lib';
import { scrolledBy } from '@nexumia-de/gjs/tooling/interact-pixels';

// Coordinates at 360x720, from the screenshots (89 to 95, as of 2026-12-24).
const BURRITOS = [180, 420];
// The page scrolled to the choice (90): the two radio buttons, left of their white dots, the combo row
// and, in its open list (91), the second option.
const CREAMY = [32, 364];
const GREEN = [32, 419];
const SAUCE = [180, 485];
const SECOND_SAUCE = [224, 586];
// The guacamole has two ingredients more, so all of the choice stands this much lower (92).
const LONGER = 110;
// The page scrolled to the sauce's ingredients (89): the beans above them, and their list without its
// heading.
const BEANS = { top: 60, bottom: 340 };
const SAUCE_LINES = { top: 385, bottom: 600 };

/**
 * Waits until the page rests: four equal pictures in a row, 200 ms apart, however long the machine
 * takes to get there.
 */
const atRest = async (s) => {
  const end = Date.now() + 20000;
  let last = await s.page.screenshot();
  for (let equal = 0; equal < 3;) {
    if (Date.now() > end) throw new Error('the page did not come to rest within 20 s');
    await sleep(200);
    const now = await s.page.screenshot();
    equal = now.equals(last) ? equal + 1 : 0;
    last = now;
  }
};

/**
 * Turns the wheel by `notches`, down or (negative) up, and waits until the page rests. A notch is
 * the same way each time; a finger's drag is not on a busy machine, where it runs on by its speed.
 * The rest matters most at the top: notches past it pull the page beyond its edge, and a notch
 * down before it has sprung back (about 0.7 s) starts from there, so the page stops short for good.
 */
const wheel = async (s, notches) => {
  await s.page.mouse.move(180, 300, { steps: 3 });
  for (let i = 0; i < Math.abs(notches); i++) {
    await s.page.mouse.wheel(0, notches < 0 ? -100 : 100);
    await sleep(60);
  }
  await atRest(s);
};

/** `isOn(s, x, y)` says whether the accent is at a place; the others are interact.mjs's own. */
export async function fillingSteps({ session, shot, check, defects, pageOf, isOn }) {
  const s = session();
  /** From the top of the page, so that what stands above the sauce is at the same place each time. */
  const toSauceLines = async (name) => {
    await wheel(s, -45);
    await wheel(s, 24);
    await s.shot(shot(name));
    return shot(name);
  };
  const toChoice = () => wheel(s, 10);
  /** Which combination is on, with the choice `lower` px down, and the page. */
  const read = async (name, lower = 0) => {
    await atRest(s);
    await s.shot(shot(name));
    const on = [];
    for (const [x, y] of [CREAMY, GREEN]) on.push(await isOn(s, x, y + lower));
    return [...on, await pageOf(s)].join();
  };
  /** Share of the band that differs between two screenshots, at the shift where they match best. */
  const differs = async (a, b, band) => (await scrolledBy(s, a, b, band)).rest;
  try {
    await s.start();
    await s.click(...BURRITOS);
    await atRest(s);
    check((await pageOf(s)) === 'dish', 'the burritos open');
    const shipped = await toSauceLines('89-filling-shipped');
    await toChoice();
    let on = await read('90-filling-choice');
    check(on === 'true,false,dish', 'as shipped the first combination is on', on);

    await s.click(...SAUCE);
    await s.shot(shot('91-filling-open'));
    await s.click(...SECOND_SAUCE);
    on = await read('92-filling-second', LONGER);
    check(
      on === 'false,true,dish',
      'the second sauce: the dish page stays, the other combination is on',
      on,
    );
    const second = await toSauceLines('93-filling-second-lines');
    const beans = await differs(shipped, second, BEANS);
    const sauce = await differs(shipped, second, SAUCE_LINES);
    // Measured 0 and 0.074.
    check(
      beans < 0.002 && sauce > 0.02,
      'it has other ingredients, under the same beans',
      `${beans}, ${sauce}`,
    );

    await toChoice();
    // The keys go to the widget with the focus: to the combo row, or they choose nothing.
    await s.press('Space');
    await s.press('ArrowUp');
    await s.press('Enter');
    on = await read('94-filling-by-keys');
    check(
      on === 'true,false,dish',
      'the row kept the focus: Space, Up and Enter choose the first sauce again',
      on,
    );
    const again = await toSauceLines('95-filling-shipped-again');
    const same = await differs(shipped, again, SAUCE_LINES);
    check(same < 0.002, 'and its ingredients are the shipped ones', String(same));
    check(defects(s).length === 0, 'no error in the app log (filling)', defects(s).join(' | '));
  } finally {
    await s.stop();
  }
}
