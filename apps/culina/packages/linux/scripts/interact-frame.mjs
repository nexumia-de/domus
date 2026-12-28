// The steps of interact.mjs for what a frame says (issue 153), on the grain salad: a tap on a named
// combination turns its radio button on, a choice by hand turns it off again, a part opens the note
// of its technique, a question opens, and cooking ends after "Taste and adjust", the ninth step. The
// choice is in memory only, so the screen is read: the accent in a radio button and the bottom bar.
import { sleep } from '@nexumia-de/gjs/tooling/interact-lib';

// Coordinates at 360x720, from the screenshots (80 to 87, as of 2026-12-23).
const GRAIN_SALAD = [180, 314];
const FIRST_COMBINATION = [180, 137];
const SECOND_COMBINATION = [180, 192];
const STARCH = [180, 313];
const FIRST_STARCH = [250, 378];
// The filled ring of a radio button, left of its white dot, is 14 px high there. The list of
// ingredients above changes with the choice, so it is looked for around its place; the next one is
// 55 px away.
const RADIO_X = 32;
const RADIO_AROUND = [-8, 4, 16];
const FIRST_PART = [180, 547];
const FIRST_QUESTION = [180, 244];
const BACK_ARROW = [23, 22];
const BAR_BUTTON = [180, 681];
const COOK_NEXT = [240, 675];
/** The steps of its parts and "Taste and adjust". */
const STEPS = 9;

/** Scrolls by a slow drag that ends at `toY`: a quick one runs on by its speed, never the same way. */
const drag = (s, toY) => s.touch(180, 600, 180, toY, { stepMs: 60, restMs: 600 });

/** `isOn(s, x, y)` says whether the accent is at a place; the others are interact.mjs's own. */
export async function frameSteps({ session, shot, check, defects, changedSince, pageOf, isOn }) {
  const s = session();
  const radioOn = async ([, y]) => {
    for (const off of RADIO_AROUND) if (await isOn(s, RADIO_X, y + off)) return true;
    return false;
  };
  const radios = async () =>
    `${await radioOn(FIRST_COMBINATION)},${await radioOn(SECOND_COMBINATION)}`;
  const read = async (name) => {
    await sleep(600);
    await s.shot(shot(name));
    return radios();
  };
  try {
    await s.start();
    await drag(s, 300);
    await s.click(...GRAIN_SALAD);
    await sleep(600);
    check((await pageOf(s)) === 'dish', 'the grain salad opens');
    await drag(s, 100);
    await drag(s, 400);
    let on = await read('80-frame-choice');
    check(on === 'false,false', 'as shipped no combination is on', on);
    await s.click(...FIRST_COMBINATION);
    on = await read('81-frame-first-combination');
    check(on === 'true,false', 'a tap on a combination turns it on', on);
    await s.click(...SECOND_COMBINATION);
    on = await read('82-frame-second-combination');
    check(on === 'false,true', 'a tap on another moves it', on);
    await s.click(...STARCH);
    await sleep(600);
    await s.click(...FIRST_STARCH);
    on = await read('83-frame-by-hand');
    check(on === 'false,false', 'another starch by hand: no combination is on', on);

    const dish = shot('83-frame-by-hand');
    await s.click(...FIRST_PART);
    await sleep(600);
    check(
      (await changedSince(s, dish, '84-frame-technique')) > 0.1 && (await pageOf(s)) === 'search',
      'a part opens the note of its technique',
    );
    await s.click(...BACK_ARROW);
    await sleep(600);
    check((await pageOf(s)) === 'dish', 'and back leads to the dish');

    for (let i = 0; i < 6; i++) await s.touch(180, 600, 180, 80, { restMs: 100 });
    await sleep(800);
    const foot = shot('85-frame-questions');
    await s.shot(foot);
    await s.click(...FIRST_QUESTION);
    await sleep(600);
    const opened = await changedSince(s, foot, '86-frame-question-open');
    check(opened > 0.03, 'a question opens with its answer', String(opened));

    await s.click(...BAR_BUTTON);
    await sleep(600);
    for (let i = 1; i < STEPS; i++) await s.click(...COOK_NEXT);
    await s.shot(shot('87-frame-taste-step'));
    const last = await pageOf(s);
    await s.click(...COOK_NEXT);
    const done = await pageOf(s);
    check(
      last === 'step' && done === 'search',
      `cooking has ${STEPS} steps, "Taste and adjust" the last`,
      `${last}, ${done}`,
    );
    check(defects(s).length === 0, 'no error in the app log (frame)', defects(s).join(' | '));
  } finally {
    await s.stop();
  }
}
