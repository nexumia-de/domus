// `npm run interact -w @culina/linux`: drives the native app through GTK's Broadway backend with
// Playwright and checks the result in the data files. Broadway draws a canvas, so the widgets
// are clicked by coordinates in a 360x720 viewport (found in screenshots) and every step is
// verified in the JSON files of CULINA_DATA_DIR or by how much of the screen changed.
// SHOTS=<folder> keeps a screenshot per step. Run with PLAYWRIGHT_CHROMIUM_PATH set when
// Chromium is not Playwright's own. Needs gjs, gtk4-broadwayd, dbus-daemon and gdbus
// (docs/native-linux.md).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Session, defects, sleep, stopAll } from '@nexumia-de/gjs/tooling/interact-lib';
import { chooseTakesUndo, createAndLeave } from '@nexumia-de/gjs/tooling/interact-spaces';
import { difference, isNear, pixelAt } from '@nexumia-de/gjs/tooling/interact-pixels';
import { bundleApp, bundleAppWith } from './interact-build.mjs';
import { becomeSteps } from './interact-become.mjs';
import { columnSteps } from './interact-columns.mjs';
import { fillingSteps } from './interact-filling.mjs';
import { frameSteps } from './interact-frame.mjs';
import { staplesSteps } from './interact-staples.mjs';

const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const root = mkdtempSync(join(tmpdir(), 'culina-interact-data-'));
let failed = 0;
const say = (kind, text) => console.log(`${kind} ${text}`);
const check = (good, text, detail = '') => {
  if (!good) failed++;
  say(good ? 'ok  ' : 'FAIL', detail && !good ? `${text} (${detail})` : text);
  return good;
};

// Coordinates at 360x720, from the screenshots (Cook as of 2026-11-23: 01-start, 11-cook-have,
// 12-order-open, 21-empty-have).
const BAR_BUTTON = [180, 681];
// Cook's bottom bar since issue 228: "What I have" on the left, "Stock" on the right (as of
// 2026-12-22, 10-start).
const WHAT_I_HAVE_BUTTON = [90, 686];
const STOCK_BUTTON = [270, 686];
// "What I have" (as of 2026-12-23): the first of the common foods, the first row of a search, the
// minus of the one ticked food and "Cook with these" under it.
const FIRST_COMMON_FOOD = [61, 162];
const FIRST_FOUND_ROW = [180, 125];
const PAN_REMOVE = [312, 180];
const COOK_WITH = [180, 251];
// "Cooking now", pushed from there, with the rice ticked and scrolled past the dishes it can become
// by one slow drag (as of 2026-12-24, 55-cooking-now-list): "What it may still need", closed, the switch
// "All in one list, by fit" and the first group, "Another vegetable".
const NEEDS_ROW = [180, 202];
const ONE_LIST_SWITCH = [311, 314];
const FIRST_GROUP = [180, 387];
// A dish scrolled to its end (the burgers, 56-dish-foot): the two rows of "Goes with".
const PROVEN_ROW = [180, 465];
const FLAVOUR_ROW = [180, 527];
const BACK_ARROW = [23, 22];
// Cook: the filter row, the switch "Only with what I have", the order row and its popover's
// "Use up first".
const FILTER_ROW = [180, 85];
const HAVE_SWITCH = [311, 140];
const ORDER_ROW = [180, 194];
const USE_UP = [259, 295];
// The first dish by name: the burgers, the first row of the "Put together" group with the switch
// off, and the first row of the first group with it on (20 px lower: "Show all" beside the count).
const BURGERS = [180, 365];
const FIRST_DISH_HAVE = [180, 385];
// The burgers' page: "One more" of the portions, under the name in two lines.
const PLUS = [312, 175];
const COOK_BACK = [57, 675];
const COOK_NEXT = [240, 675];
// Under the row of the staples (as of 2026-12-23, 15-stock).
const FIRST_SWITCH = [311, 248];
const SEARCH = [180, 690];
// Above the bottom bar (issue 232).
const UNDO = [268, 618];
// The first row of the search on Stock (as of 2026-12-24, 18-search).
const FIRST_RESULT_SWITCH = [311, 85];
const SALT = 'fdc-173468';

const seed = (name, lang = 'en') => {
  const dir = join(root, name);
  const run = spawnSync(process.execPath, [join(import.meta.dirname, 'seed.mjs'), dir, lang], {
    encoding: 'utf8',
  });
  if (run.status !== 0) throw new Error(`seed failed: ${run.stderr}`);
  return dir;
};
const records = (dir) => {
  const file = readdirSync(dir).find((f) => f.endsWith('.stock.json'));
  return file ? JSON.parse(readFileSync(join(dir, file), 'utf8')).records : [];
};
const present = (dir) => records(dir).filter((r) => !r.deleted && r.value?.present === true);
/** The pan of "Cooking now" in the preferences file (the web app's draft), or undefined. */
const panOf = (dir) => {
  try {
    const kept = JSON.parse(readFileSync(join(dir, 'prefs.json'), 'utf8'))['culina.cookingNow'];
    return kept === undefined ? undefined : JSON.parse(kept);
  } catch {
    return undefined;
  }
};
/** Whether "What fits" is kept as one list by fit (the web app's key), or undefined. */
const oneListOf = (dir) => {
  try {
    const kept = JSON.parse(readFileSync(join(dir, 'prefs.json'), 'utf8'))['culina.cookingList'];
    return kept === undefined ? undefined : JSON.parse(kept).oneList;
  } catch {
    return undefined;
  }
};
/** Scrolls a page to its end with a finger. */
const toEnd = async (s) => {
  for (let i = 0; i < 12; i++) await s.touch(180, 600, 180, 80, { restMs: 100 });
  await sleep(800);
};
/** Cook's kept choices in the preferences file (the web app's key), or undefined. */
const cookList = (dir) => {
  try {
    const kept = JSON.parse(readFileSync(join(dir, 'prefs.json'), 'utf8'))['culina.cookList'];
    return kept === undefined ? undefined : JSON.parse(kept);
  } catch {
    return undefined;
  }
};
const shotName = (name) => join(shots ?? root, `${name}.png`);
const forAScreen = (width, height, dir, file, lang = 'en') =>
  new Session({
    appId: 'de.nexumia.Culina',
    dataEnv: 'CULINA_DATA_DIR',
    gjsFile: file,
    dataDir: dir,
    width,
    height,
    lang,
  });
/** Takes a screenshot and says how much of the screen differs from an earlier one. */
const changedSince = async (s, earlier, name) => {
  const now = shotName(name);
  await s.shot(now);
  return difference(s, earlier, now);
};
const isBeet = isNear('#a02b45');
/**
 * The page on the screen, read off its bottom bar at three places: "Cook step by step" fills it on
 * a dish, Next its right two thirds on a step, "What I have" its left half on Cook, "Stock" its right
 * half on Cook when the list is empty for want of a stock (issue 259); the search field of "Cooking now" and the stock has no accent. A click
 * that missed leaves another page's bar, so a step that names a page cannot pass on the wrong one.
 * `x0` and `y` are for a wider window.
 */
const pageOf = async (s, x0 = 0, y = 700) => {
  await s.shot();
  const bar = [];
  for (const x of [30, 160, 330]) bar.push(isBeet(await pixelAt(s, x0 + x, y)) ? 'x' : '-');
  const pages = {
    xxx: 'dish',
    '-xx': 'step',
    'xx-': 'cook',
    '--x': 'cook without stock',
    '---': 'search',
  };
  return pages[bar.join('')] ?? 'unknown';
};

async function main() {
  const gjsFile = await bundleApp();

  // Cook: the list of every dish, the filter row, a dish, its portions, cooking step by step and the way back.
  const flow = seed('flow');
  check(present(flow).length === 9, 'the recorded kitchen has 9 things at hand');
  check(
    records(flow).some((r) => typeof r.value?.bestBefore === 'string'),
    'one of them has a use-by date, as the web app writes it',
  );
  {
    const s = forAScreen(360, 720, flow, gjsFile);
    try {
      await s.start();
      const start = shotName('01-start');
      await s.shot(start);

      await s.click(...FILTER_ROW);
      check(
        (await changedSince(s, start, '02-filter-open')) > 0.05,
        'the filter row opens its choices',
      );
      await s.click(...FILTER_ROW);
      check(
        (await changedSince(s, start, '02-filter-closed')) < 0.002,
        'and closes again to the list as it was',
      );
      check(
        (await pageOf(s)) === 'cook',
        'the bottom bar is read as Cook’s: What I have is the filled button, not Stock',
      );
      await s.click(...BURGERS);
      const dish = shotName('03-dish');
      check(
        (await changedSince(s, start, '03-dish')) > 0.1 && (await pageOf(s)) === 'dish',
        'a dish opens its page',
      );
      await s.click(...PLUS);
      const portions = shotName('04-more-portions');
      const amounts = await changedSince(s, dish, '04-more-portions');
      // Measured 0.0085; the count alone is 0.0004. A wrong page can change as little: pageOf tells.
      check(
        amounts > 0.002 && amounts < 0.03 && (await pageOf(s)) === 'dish',
        'one more portion changes the amounts',
        String(amounts),
      );
      await s.click(...BAR_BUTTON);
      const step1 = shotName('05-step-1');
      check(
        (await changedSince(s, portions, '05-step-1')) > 0.1 && (await pageOf(s)) === 'step',
        'Cook step by step opens the first step',
      );
      await s.click(...COOK_NEXT);
      check(
        (await changedSince(s, step1, '06-step-2')) > 0.01 && (await pageOf(s)) === 'step',
        'Next shows the next step',
      );
      await s.click(...COOK_BACK);
      check(
        (await changedSince(s, step1, '07-step-1-again')) < 0.002,
        'Back shows the first step again',
      );
      await s.click(...BACK_ARROW);
      check(
        (await changedSince(s, portions, '08-back-to-dish')) < 0.002,
        'the back button returns to the dish with its portions',
      );
      await s.click(...BACK_ARROW);
      check(
        (await changedSince(s, start, '08-back-to-list')) < 0.002,
        'the back button returns to the list as it was',
      );
      check(defects(s).length === 0, 'no error in the app log', defects(s).join(' | '));
    } finally {
      await s.stop();
    }
  }

  // Cook's switch and order, the stock from Cook and back, and the stock itself: a switch writes
  // the collection, Undo takes it back, a search finds more.
  const dir = seed('stock');
  {
    const s = forAScreen(360, 720, dir, gjsFile);
    try {
      await s.start();
      const start = shotName('10-start');
      await s.shot(start);
      check(cookList(dir) === undefined, 'opening Cook keeps no choice');
      await s.click(...HAVE_SWITCH);
      await sleep(600);
      const have = shotName('11-cook-have');
      check(
        (await changedSince(s, start, '11-cook-have')) > 0.05,
        'Only with what I have narrows the list',
      );
      check(cookList(dir)?.have === true, 'and is kept under culina.cookList');
      await s.click(...ORDER_ROW);
      await sleep(600);
      await s.shot(shotName('12-order-open'));
      await s.click(...USE_UP);
      await sleep(600);
      check(
        (await changedSince(s, have, '13-cook-have-use-up')) > 0.02,
        'Use up first draws the list anew (flat, without the groups)',
      );
      check(
        cookList(dir)?.order === 'use-up' && cookList(dir)?.have === true,
        'the order is kept, and the switch with it',
      );
      await s.click(...HAVE_SWITCH);
      await sleep(600);
      const all = shotName('14-cook-use-up-all');
      check(
        (await changedSince(s, have, '14-cook-use-up-all')) > 0.05,
        'the switch off shows every dish again, the dated ones first',
      );
      check(cookList(dir)?.have === false, 'the switch off is kept');
      await s.click(...STOCK_BUTTON);
      check(
        (await changedSince(s, all, '15-stock')) > 0.1 && (await pageOf(s)) === 'search',
        'Stock in the bottom bar opens the stock',
      );
      await s.click(...BACK_ARROW);
      check(
        (await changedSince(s, all, '16-back-to-cook')) < 0.002,
        'the back button returns to Cook as it was',
      );
      check(present(dir).length === 9, 'looking at Cook and the stock writes no stock record');
      await s.click(...STOCK_BUTTON);
      await sleep(600);
      await s.click(...FIRST_SWITCH);
      await sleep(600);
      check(present(dir).length === 8, 'a switch marks a thing out: one record fewer at hand');
      check(
        records(dir).some((r) => r.value?.present === false),
        'the record stays, with present false',
      );
      await s.shot(shotName('17-unticked'));
      await s.click(...UNDO);
      await sleep(600);
      check(present(dir).length === 9, 'Undo marks it in again');
      await s.click(...SEARCH);
      await s.type('salt');
      await sleep(1200);
      await s.shot(shotName('18-search'));
      // The recorded kitchen has salt, so its switch is on: the first row is the salt when it goes.
      await s.click(...FIRST_RESULT_SWITCH);
      await sleep(600);
      check(
        present(dir).length === 8 && !present(dir).some((r) => r.key === SALT),
        'the search for "salt" lists the salt itself first: its switch marks it out',
      );
      await s.click(...FIRST_RESULT_SWITCH);
      await sleep(600);
      check(
        present(dir).length === 9 && present(dir).some((r) => r.key === SALT),
        'a switch in the search results marks a thing in',
      );
      check(defects(s).length === 0, 'no error in the app log', defects(s).join(' | '));
    } finally {
      await s.stop();
    }
  }
  {
    // After a restart the stock is as it was left.
    const s = forAScreen(360, 720, dir, gjsFile);
    const was = present(dir).length;
    try {
      await s.start();
      await s.shot(shotName('19-after-restart'));
      check(
        cookList(dir)?.order === 'use-up' && cookList(dir)?.have === false,
        'Cook opens with the kept choices',
      );
      await s.click(...STOCK_BUTTON);
      await s.shot(shotName('19-after-restart-stock'));
      check(present(dir).length === was, 'a restart changes nothing in the data');
    } finally {
      await s.stop();
    }
  }

  // "What I have" (issue 228), pushed from Cook: a common food, a search and a tap on what it finds
  // tick it, the minus with Undo, then "Cook with these" to "Cooking now" (issue 25) with "What it
  // may still need", and back twice; what is ticked is kept in the preferences file and nothing is
  // written to the stock. Then "Goes with" on a dish.
  {
    const dir = seed('cooking');
    const stockBefore = JSON.stringify(records(dir));
    const s = forAScreen(360, 720, dir, gjsFile);
    try {
      await s.start();
      const cook = shotName('50-cook');
      await s.shot(cook);
      await s.click(...WHAT_I_HAVE_BUTTON);
      await sleep(800);
      const empty = shotName('51-what-i-have-empty');
      check(
        (await changedSince(s, cook, '51-what-i-have-empty')) > 0.1 &&
          (await pageOf(s)) === 'search',
        'What I have in the bottom bar opens it',
      );
      check(panOf(dir) === undefined, 'opening it ticks nothing');
      await s.click(...FIRST_COMMON_FOOD);
      await sleep(1500);
      await s.shot(shotName('52-what-i-have-common-food'));
      check(
        panOf(dir)?.ids?.join() === 'fdc-group-chicken',
        'a tap on a common food ticks it',
        JSON.stringify(panOf(dir)),
      );
      await s.click(...PAN_REMOVE);
      await sleep(800);
      // The toast covers nothing (issue 232): the field takes the tap while it shows.
      await s.click(...SEARCH);
      await s.type('carrot');
      await sleep(1500);
      await s.shot(shotName('53-what-i-have-search'));
      await s.click(...FIRST_FOUND_ROW);
      await sleep(2000);
      await s.shot(shotName('54-what-i-have-ticked'));
      check(
        panOf(dir)?.ids?.join() === 'fdc-170393',
        'the first row for "carrot" is the carrots; a tap ticks them, kept under culina.cookingNow',
        JSON.stringify(panOf(dir)),
      );
      // Without a tap in the field: the focus is still there, and the field is empty.
      await s.type('rice');
      await sleep(1500);
      await s.click(...FIRST_FOUND_ROW);
      await sleep(1500);
      check(
        panOf(dir)?.ids?.join() === 'fdc-170393,fdc-group-rice',
        'the next word can be typed at once, and ticks the rice',
        JSON.stringify(panOf(dir)),
      );
      await s.click(...PAN_REMOVE);
      await sleep(800);
      check(panOf(dir)?.ids?.join() === 'fdc-group-rice', 'the minus takes the first out');
      await s.click(...UNDO);
      await sleep(1000);
      check(panOf(dir)?.ids?.length === 2, 'Undo puts it back');
      // Down to one, for the place of the button under the list.
      await s.click(...PAN_REMOVE);
      await sleep(9000); // until the toast is gone
      await s.click(...COOK_WITH);
      await sleep(1500);
      check(
        (await changedSince(s, empty, '55-cooking-now')) > 0.05 && (await pageOf(s)) === 'search',
        'Cook with these opens Cooking now',
      );
      await sleep(1500); // the dishes it can become are there
      await s.touch(180, 600, 180, 230, { stepMs: 60, restMs: 600 });
      // The drag ends between two pixels, the first redraw on one: a fold and back does that first.
      for (let i = 0; i < 2; i++) {
        await s.click(...FIRST_GROUP);
        await sleep(800);
      }
      const ranked = shotName('55-cooking-now-list');
      await s.shot(ranked);
      // What fits stands by role (issue 210): a group folds and opens, the switch gives one list.
      await s.click(...FIRST_GROUP);
      await sleep(800);
      const folded = await changedSince(s, ranked, '55-cooking-now-folded');
      check(folded > 0.01, 'a tap on "Another vegetable" folds it', String(folded));
      await s.click(...FIRST_GROUP);
      await sleep(800);
      const again = await changedSince(s, ranked, '55-cooking-now-open-again');
      check(again < 0.01, 'and another opens it as it was', String(again));
      await s.click(...ONE_LIST_SWITCH);
      await sleep(1000);
      const oneList = await changedSince(s, ranked, '55-cooking-now-one-list');
      check(
        oneListOf(dir) === true && oneList > 0.01,
        'the switch shows all in one list, kept under culina.cookingList',
        `${oneListOf(dir)}, ${oneList}`,
      );
      await s.click(...ONE_LIST_SWITCH);
      await sleep(1000);
      const back = await changedSince(s, ranked, '55-cooking-now-by-role');
      check(
        oneListOf(dir) === false && back < 0.01,
        'the switch off groups by role again, as before',
        `${oneListOf(dir)}, ${back}`,
      );
      await s.click(...NEEDS_ROW);
      await sleep(800);
      check(
        (await changedSince(s, ranked, '56-cooking-now-needs')) > 0.05,
        'What it may still need opens with its hints',
      );
      check(JSON.stringify(records(dir)) === stockBefore, 'nothing ticked is written to the stock');
      await s.click(...BACK_ARROW);
      await sleep(800);
      await s.shot(shotName('56-back-to-what-i-have'));
      await s.click(...BACK_ARROW);
      check(
        (await changedSince(s, cook, '56-back-to-cook')) < 0.002,
        'the back button returns to What I have, then to Cook as it was',
      );
      await s.click(...BURGERS);
      await sleep(1200);
      check((await pageOf(s)) === 'dish', 'the first dish opens');
      await toEnd(s);
      const foot = shotName('57-dish-foot');
      await s.shot(foot);
      await s.click(...FLAVOUR_ROW);
      await sleep(2500);
      // The rows open in the lower third of the screen: about 0.02 of it changes.
      const flavourOpen = await changedSince(s, foot, '58-goes-with-flavour');
      check(flavourOpen > 0.01, 'From the flavour data opens with its rows', String(flavourOpen));
      await s.click(...PROVEN_ROW);
      await sleep(1200);
      // The rows open in the lower third of the screen: about 0.02 of it changes.
      const provenOpen = await changedSince(s, foot, '59-goes-with-proven');
      check(provenOpen > 0.01, 'Proven together opens with its rows', String(provenOpen));
      check(defects(s).length === 0, 'no error in the app log', defects(s).join(' | '));
    } finally {
      await s.stop();
    }
  }

  // No stock at all: Only with what I have explains itself and leads to the stock, and looking
  // writes nothing.
  {
    const empty = join(root, 'empty');
    const s = forAScreen(360, 720, empty, gjsFile);
    try {
      await s.start();
      const start = shotName('20-empty');
      await s.shot(start);
      await s.click(...HAVE_SWITCH);
      await sleep(600);
      const explained = shotName('21-empty-have');
      check(
        (await changedSince(s, start, '21-empty-have')) > 0.1,
        'without stock the switch shows an explanation, not an empty list',
      );
      check(
        (await pageOf(s)) === 'cook without stock',
        'and Stock is the filled button, the way out of it',
      );
      await s.click(...HAVE_SWITCH);
      await sleep(600);
      check((await pageOf(s)) === 'cook', 'the switch off: What I have is the filled button again');
      await s.click(...HAVE_SWITCH);
      await sleep(600);
      // The bar's "Stock" is the one way to tick from here (issue 103). The stock page changes
      // about 0.10 of the compared area (the explanation and the card go, the bar button's
      // top rows become the search field); 0.11 while the button was a taller pill.
      await s.click(...STOCK_BUTTON);
      check(
        (await changedSince(s, explained, '22-empty-tick-what')) > 0.05 &&
          (await pageOf(s)) === 'search',
        'with nothing ticked, Stock in the bar opens the stock',
      );
      check(records(empty).length === 0, 'looking writes no record');
    } finally {
      await s.stop();
    }
  }

  // What a frame says (issue 153).
  await frameSteps({
    session: () => forAScreen(360, 720, seed('frame'), gjsFile),
    shot: shotName,
    check,
    defects,
    changedSince,
    pageOf,
    isOn: async (s, x, y) => isBeet(await pixelAt(s, x, y)),
  });

  // "What it can become" (issue 248).
  {
    const dir = seed('become');
    await becomeSteps({
      session: () => forAScreen(360, 720, dir, gjsFile),
      shot: shotName,
      check,
      defects,
      changedSince,
      pageOf,
      pan: () => panOf(dir)?.ids,
      stock: () => JSON.stringify(records(dir)),
    });
  }

  // The choice of filling by its combo row (issue 220).
  await fillingSteps({
    session: () => forAScreen(360, 720, seed('filling'), gjsFile),
    shot: shotName,
    check,
    defects,
    pageOf,
    isOn: async (s, x, y) => isBeet(await pixelAt(s, x, y)),
  });

  // The names of the ingredients in one column on every dish page (issue 174).
  await columnSteps({ dir: join(root, 'columns'), check });

  // "Your staples" (issue 143) on a device that has nothing yet.
  {
    const dir = join(root, 'staples');
    await staplesSteps({
      dir,
      session: () => forAScreen(360, 720, dir, gjsFile),
      records,
      shot: shotName,
      check,
      defects,
    });
  }

  // German, a dish, preferences and About through the app actions.
  {
    const s = forAScreen(360, 720, seed('de', 'de'), gjsFile, 'de');
    try {
      await s.start();
      await s.shot(shotName('30-german'));
      await s.click(...BURGERS);
      await s.shot(shotName('31-german-dish'));
      check((await pageOf(s)) === 'dish', 'German: a dish opens its page');
      s.activate('preferences');
      await s.page.waitForTimeout(1000);
      await s.shot(shotName('32-preferences'));
      await s.page.keyboard.press('Escape');
      await sleep(600);
      s.activate('about');
      await s.page.waitForTimeout(1000);
      await s.shot(shotName('33-about'));
      check(defects(s).length === 0, 'no error in the app log', defects(s).join(' | '));
    } finally {
      await s.stop();
    }
  }

  // Spaces: create a space in the preferences (a fake GitHub on localhost, compiled in as the
  // address), then leave it; the steps are the shared ones of the native apps. Coordinates at
  // 360x720: the preferences are a bottom sheet whose top follows its content.
  await createAndLeave({
    dir: seed('spaces'),
    collection: 'stock',
    bundleWith: (api) => bundleAppWith(api, join(root, 'with-fake-github.js')),
    session: (dir, file) => forAScreen(360, 720, dir, file),
    shot: (name) => (shots ? shotName(name) : undefined),
    check,
    at: {
      createRow: [180, 500],
      repository: [150, 488],
      token: [150, 543],
      create: [180, 681],
      leaveSecond: [301, 441],
      cancel: [104, 477],
      confirm: [254, 477],
      leaveFirst: [301, 442],
      confirmShort: [254, 443],
    },
  });

  // Undo after another space was chosen (issue 236): a thing marked out in the stock.
  await chooseTakesUndo({
    dir: seed('choose'),
    collection: 'stock',
    session: (dir) => forAScreen(360, 720, dir, gjsFile),
    open: (s) => s.click(...STOCK_BUTTON),
    act: (s) => s.click(...FIRST_SWITCH),
    shot: shotName,
    check,
    at: { chooseSecond: [180, 441], undo: UNDO },
  });

  // "In season now" on a dish page: the app's clock is fixed by CULINA_TODAY. The burgers (the
  // first row of the "Put together" group, as of 2026-12-04) have cabbage and carrots, harvested in
  // August and not in January: the page is drawn with the line in August and without it in January.
  {
    let january;
    for (const [day, lang] of [
      ['2026-01-15', 'en'],
      ['2026-08-15', 'en'],
      ['2026-08-15', 'de'],
    ]) {
      process.env.CULINA_TODAY = day;
      const s = forAScreen(360, 720, seed(`season-${day}-${lang}`, lang), gjsFile, lang);
      try {
        await s.start();
        await s.click(...BURGERS);
        const shot = shotName(`50-season-${day}-${lang}`);
        await s.shot(shot);
        check((await pageOf(s)) === 'dish', `the dish opens (season, ${day}, ${lang})`);
        if (january === undefined) january = shot;
        else if (lang === 'en')
          check(
            (await changedSince(s, january, `51-season-${day}-${lang}`)) > 0.02,
            'a dish with produce in season shows the line, the same dish in January does not',
          );
        check(defects(s).length === 0, `no error in the app log (season, ${day}, ${lang})`);
      } finally {
        await s.stop();
        delete process.env.CULINA_TODAY;
      }
    }
  }

  // Desktop size: Cook with the switch off and on, and a dish. The switch and the first dish are
  // at the same height as on a phone; the column is centred (at most 600 px wide).
  {
    const s = forAScreen(1000, 700, seed('wide'), gjsFile);
    try {
      await s.start();
      const wide = shotName('40-wide-start');
      await s.shot(wide);
      await s.click(751, HAVE_SWITCH[1]);
      await sleep(600);
      check(
        (await changedSince(s, wide, '41-wide-have')) > 0.02,
        '1000x700: the switch narrows the list',
      );
      await s.click(500, FIRST_DISH_HAVE[1]);
      await s.shot(shotName('42-wide-dish'));
      // The bar's button is centred, 600 px wide from x = 200.
      check((await pageOf(s, 200, 680)) === 'dish', '1000x700: a dish opens its page');
      // "What I have" at desktop size: the bar is centred like the column.
      await s.click(...BACK_ARROW);
      await sleep(600);
      await s.click(350, WHAT_I_HAVE_BUTTON[1] - 20);
      await sleep(800);
      await s.shot(shotName('43-wide-what-i-have'));
      await s.click(500, SEARCH[1] - 20);
      await s.type('carrot');
      await sleep(1500);
      await s.click(500, FIRST_FOUND_ROW[1]);
      await sleep(2500);
      await s.shot(shotName('44-wide-what-i-have-ticked'));
      check(panOf(s.o.dataDir)?.ids?.length === 1, '1000x700: a tap in What I have ticks a food');
      say(
        'ok  ',
        '1000x700: Cook, a dish and What I have were drawn (look at 40 to 44; not judged by the script)',
      );
    } finally {
      await s.stop();
    }
  }

  say(
    'skip ',
    'swipe back, on-screen keyboard, screen kept on and a real compositor cannot be driven through Broadway',
  );
}

try {
  await main();
} catch (error) {
  failed++;
  console.error(error);
} finally {
  await stopAll();
  rmSync(root, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
