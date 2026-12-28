// `npm run interact -w @emptio/linux`: drives the native app through GTK's
// Broadway backend with Playwright and checks the result in the data files.
// Broadway draws a canvas, so the widgets are clicked by coordinates in a
// 360x720 viewport (found in screenshots) and every step is verified in the
// JSON files of EMPTIO_DATA_DIR. SHOTS=<folder> keeps a screenshot per step.
// Run with PLAYWRIGHT_CHROMIUM_PATH set when Chromium is not Playwright's own.
// Needs gjs, gtk4-broadwayd, dbus-daemon and gdbus (docs/native-linux.md).
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundleApp, bundleAppWith } from './interact-build.mjs';
import { Session, defects, sleep, stopAll } from '@nexumia-de/gjs/tooling/interact-lib';
import { chooseTakesUndo, createAndLeave } from '@nexumia-de/gjs/tooling/interact-spaces';
import {
  heightOf,
  isNear,
  difference,
  isRed,
  pixelAt,
  scrolledBy,
} from '@nexumia-de/gjs/tooling/interact-pixels';

const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });
const root = mkdtempSync(join(tmpdir(), 'emptio-interact-data-'));
let failed = 0;
const say = (kind, text) => console.log(`${kind} ${text}`);
const check = (good, text, detail = '') => {
  if (!good) failed++;
  say(good ? 'ok  ' : 'FAIL', detail && !good ? `${text} (${detail})` : text);
  return good;
};

// Coordinates at 360x720, from the screenshots.
const FIELD = [100, 686];
/** The amount, above the add field while a name is typed. */
const AMOUNT = [180, 636];
const PRESSING = [240, 686];
const ADD = [322, 686];
const NOW_CHOICE = [246, 540];
const ROW = { bread: [180, 125], toilet: [180, 180] };
const TICK_BREAD = [43, 125];
const TICK_BREAD_BOUGHT = [43, 570];
const REMOVE = [180, 416];
const SAVE = [180, 686];
const NAME = [180, 90];
const UNDO = [268, 618];
const CLEAR_BOUGHT = [296, 575];
// A row of the scrolled long list (step 13c).
const TICK_LONG = [43, 193];
// The last row of that list, scrolled to its end while a toast shows (its room is 46 px).
const TICK_LAST = [43, 557];
const FIRST_SWITCH = [241, 222];
// The pencils of the categories at 360x720 are one column at the right.
const PENCIL_X = 302;
// The first category at 1000x700: its name, its pencil; the row that adds one, at the end.
const WIDE_FIRST_NAME = [281, 204];
const WIDE_FIRST_PENCIL = [742, 204];
const WIDE_SECOND_PENCIL = [742, 263];
const WIDE_ADD = [500, 649];
// Scrolled to the end at 1000x700: the remove button of "Garden"; the header bar.
const WIDE_GARDEN_REMOVE = [672, 516];
const WIDE_HEADER = [300, 22];
// The recognised words (step 14): their row on the categories page, the bar's button, the fields of
// the page New Word, the first choice of its open list, the remove button of the first own word.
const WORDS_AT = {
  row: [180, 85],
  bar: [180, 686],
  word: [120, 85],
  category: [180, 140],
  firstChoice: [224, 205],
  remove: [302, 192],
  undo: UNDO,
  back: [22, 22],
};
// The preferences (a bottom sheet at 360x720), the page Create a Space and the confirmation.
const SPACES_AT = {
  createRow: [180, 410],
  repository: [150, 398],
  token: [150, 453],
  create: [180, 681],
  leaveSecond: [301, 407],
  cancel: [104, 477],
  confirm: [254, 477],
  leaveFirst: [301, 352],
  confirmShort: [254, 443],
};

const keys = new Map();
const seed = (name, ...more) => {
  const dir = join(root, name);
  const run = spawnSync(
    process.execPath,
    [join(import.meta.dirname, 'seed.mjs'), dir, 'en', ...more],
    { encoding: 'utf8' },
  );
  if (run.status !== 0) throw new Error(`seed failed: ${run.stderr}`);
  // A removed record keeps only its key, so the seeded names are remembered.
  keys.set(dir, new Map(list(dir).map((r) => [r.value.name, r.key])));
  return dir;
};
const read = (dir, suffix) => {
  const file = readdirSync(dir).find((f) => f.endsWith(suffix));
  return JSON.parse(readFileSync(join(dir, file), 'utf8')).records;
};
const list = (dir) => read(dir, '.list.json');
const live = (dir) => list(dir).filter((r) => !r.deleted);
const named = (dir, name) => {
  const key = keys.get(dir)?.get(name);
  return list(dir).find((r) => (key ? r.key === key : r.value?.name === name));
};
const shotName = (name) => (shots ? join(shots, `${name}.png`) : undefined);
const forAScreen = (width, height, dir, file) =>
  new Session({
    appId: 'de.nexumia.Emptio',
    dataEnv: 'EMPTIO_DATA_DIR',
    gjsFile: file,
    dataDir: dir,
    width,
    height,
  });

async function onList(s, name) {
  const file = shotName(name);
  await s.shot(file);
  return file;
}
/** Emptio's accent (root docs/design.md); libadwaita's blue would fail every check of it. */
const isAccent = isNear('#1f6b4a');
/** The list page shows the add bar; the entry page a Save button in the accent at that place. */
const isListPage = async (s) => !isAccent(await pixelAt(s, ...FIELD));

async function addTyped(s, text) {
  await s.click(...FIELD);
  await s.type(text);
  await s.press('Enter');
  await sleep(500);
}

/**
 * Shows another app's window on the session's Broadway display for a moment, so the app's window
 * is no longer the active one (as when a person switches to another app), then clicks the app's
 * header bar to make it active again.
 */
async function coverWindow(s) {
  const code = [
    "imports.gi.versions.Gtk = '4.0';",
    'const { Gtk, GLib } = imports.gi;',
    'Gtk.init();',
    'const loop = GLib.MainLoop.new(null, false);',
    "const w = new Gtk.Window({ title: 'other', child: new Gtk.Entry() });",
    'w.present();',
    'GLib.timeout_add(0, 1500, () => { w.destroy(); loop.quit(); return false; });',
    'loop.run();',
  ].join('\n');
  const other = spawnSync('gjs', ['-c', code], {
    env: {
      ...process.env,
      GDK_BACKEND: 'broadway',
      BROADWAY_DISPLAY: `:${Number(new URL(s.page.url()).port) - 8080}`,
      XDG_RUNTIME_DIR: join(s.work, 'run'),
      DBUS_SESSION_BUS_ADDRESS: s.bus,
    },
    encoding: 'utf8',
    timeout: 15000,
  });
  if (other.status !== 0) throw new Error(`the other window: ${other.stderr.slice(-400)}`);
  await sleep(500);
  await s.click(...WIDE_HEADER);
  await sleep(500);
}

const heights = [];
const measure = async (s, label, x, y, want) => {
  const h = await heightOf(s, x, y, want);
  heights.push([label, h]);
};

async function main() {
  const gjsFile = await bundleApp();

  // 1-3: start, add, spelling.
  {
    const dir = seed('add');
    const s = forAScreen(360, 720, dir, gjsFile);
    try {
      await s.start();
      await onList(s, '01-start');
      await measure(s, 'add button', 322, 696, isAccent);
      await s.press('x');
      await s.click(...ADD);
      await sleep(500);
      check(
        live(dir).length === 8,
        'no text field has the focus at the start: a key and the add button add nothing',
        `${live(dir).length} live entries`,
      );
      await s.shot(shotName('01-key-then-add'));

      await addTyped(s, 'Eggs');
      const eggs = named(dir, 'Eggs');
      check(
        eggs?.value.priority === 'soon',
        'typing a name and pressing Enter adds it as "soon"',
        JSON.stringify(eggs?.value),
      );
      await s.shot(shotName('02-added-enter'));

      await s.click(...PRESSING);
      await s.shot(shotName('02-dropdown'));
      await s.click(...NOW_CHOICE);
      await s.click(...FIELD);
      await s.type('Flour');
      await s.click(...ADD);
      await sleep(500);
      const flour = named(dir, 'Flour');
      check(
        flour?.value.priority === 'now',
        'the add button with "Now" chosen adds it as "now"',
        JSON.stringify(flour?.value),
      );
      await s.shot(shotName('02-added-button'));

      const before = live(dir).length;
      await addTyped(s, 'milk');
      const milks = live(dir).filter((r) => r.value.name.toLowerCase() === 'milk');
      check(
        milks.length === 1 && live(dir).length === before,
        'adding "milk" creates no second record for Milk',
        `${milks.length} milk records, ${live(dir).length - before} new`,
      );
      await s.shot(shotName('03-milk'));
    } finally {
      await s.stop();
    }
  }

  // 3b (issue 227): the toast with Undo belongs to the last action. An older one used to stay, and
  // a new one waited behind it.
  {
    const tdir = seed('tick');
    const s = forAScreen(360, 720, tdir, gjsFile);
    const bought = (name) => named(tdir, name)?.value?.bought !== undefined;
    const said = () => live(tdir).map((r) => [r.value.name, r.value.bought !== undefined]);
    try {
      await s.start();
      const start = join(root, 'tick-start.png');
      await s.shot(start);
      await s.click(...TICK_BREAD);
      await sleep(500);
      await s.shot(shotName('03b-ticked-toast'));
      const ticked = bought('Bread');
      await s.click(...UNDO);
      await sleep(500);
      check(ticked && !bought('Bread'), 'Undo after a tick opens the entry again', said());
      await sleep(500);
      const back = shotName('03b-tick-undone') ?? join(root, 'tick-back.png');
      await s.shot(back);
      const diff = await difference(s, start, back);
      check(diff < 0.002, 'the entry is back at its place, the toast is gone', diff);

      await addTyped(s, 'Soap');
      await s.click(...TICK_BREAD);
      await sleep(500);
      await s.click(...UNDO);
      await sleep(500);
      check(
        !bought('Bread') && named(tdir, 'Soap')?.deleted !== true,
        'add, tick, Undo: the ticked entry is open again and the added one stays',
        said(),
      );

      // Two ticks at once: Toilet paper is the first row once Bread is bought.
      await s.click(...TICK_BREAD);
      await sleep(500);
      await s.click(...TICK_BREAD);
      await sleep(700);
      await s.shot(shotName('03b-second-tick'));
      await s.click(...UNDO);
      await sleep(500);
      check(
        bought('Bread') && !bought('Toilet paper'),
        'a second tick replaces the toast: Undo is for the last one',
        said(),
      );

      // An action that says nothing (adding, natively) takes the toast away: no Undo to press.
      await s.click(...TICK_BREAD);
      await sleep(500);
      await addTyped(s, 'Salt');
      await s.shot(shotName('03b-added-no-toast'));
      await s.click(...UNDO);
      await sleep(500);
      check(
        bought('Toilet paper') && named(tdir, 'Salt')?.deleted !== true,
        'an action without a message takes the older toast away',
        said(),
      );

      // A page opened while the toast shows (issue 268). The tap before opened Bread, which lies
      // where Undo was; back on the list Apples is ticked and then the entry below it is opened.
      await s.click(...WORDS_AT.back);
      await s.click(...TICK_BREAD);
      check(bought('Apples'), 'back on the list a tick marks the first entry bought', said());
      await s.click(...ROW.bread);
      await s.shot(shotName('03b-entry-with-toast'));
      check(!(await isListPage(s)), 'an entry opens while the toast shows');
      check(defects(s).length === 0, 'no error in the app log', defects(s).join(' | '));
    } finally {
      await s.stop();
    }
  }

  // 3c (issue 232): an amount typed before the name shows in the field above it before Add, and
  // becomes the entry's amount; the same thing joins the entry then.
  {
    const adir = seed('amount');
    const s = forAScreen(360, 720, adir, gjsFile);
    const thing = (name) => live(adir).filter((r) => r.value.name === name);
    const said = () => live(adir).map((r) => [r.value.name, r.value.amount]);
    try {
      await s.start();
      await s.click(...FIELD);
      await s.type('2 kg Potatoes');
      await sleep(500);
      await s.shot(shotName('03c-amount-read'));
      await s.press('Enter');
      await sleep(500);
      check(
        thing('Potatoes')[0]?.value.amount === '2 kg',
        'an amount typed before the name is the amount of the entry',
        JSON.stringify(said()),
      );
      await addTyped(s, 'potatoes');
      await s.shot(shotName('03c-joined'));
      check(
        thing('Potatoes').length === 1 && thing('potatoes').length === 0,
        'the same thing without an amount joins it',
        JSON.stringify(said()),
      );
      // The toast "already on the list" is on the screen now.
      await s.click(...FIELD);
      await s.type('3x Lemons');
      await sleep(300);
      await s.shot(shotName('03c-toast-over-taller-bar'));
      await s.click(...AMOUNT);
      await s.press('End');
      for (let i = 0; i < 2; i++) await s.press('Backspace');
      await s.type('4');
      await s.press('Enter');
      await sleep(500);
      check(
        thing('Lemons')[0]?.value.amount === '4',
        'an amount changed in its field wins; a toast covers neither field',
        JSON.stringify(said()),
      );
    } finally {
      await s.stop();
    }
  }

  // 4-7, then 9 on the same folder.
  const dir = seed('flow');
  let beforeStop;
  {
    const s = forAScreen(360, 720, dir, gjsFile);
    try {
      await s.start();
      await s.click(...TICK_BREAD);
      await sleep(500);
      check(
        named(dir, 'Bread')?.value.bought?.at !== undefined,
        'ticking an open entry gives its record bought.at',
        JSON.stringify(named(dir, 'Bread')?.value.bought),
      );
      await s.shot(shotName('04-ticked'));
      await s.click(...TICK_BREAD_BOUGHT);
      await sleep(500);
      check(
        named(dir, 'Bread')?.value.bought === undefined,
        'unticking removes bought',
        JSON.stringify(named(dir, 'Bread')?.value.bought),
      );
      await s.shot(shotName('04-unticked'));

      await s.click(...ROW.toilet);
      const pushed = !(await isListPage(s));
      await s.shot(shotName('05-entry-page'));
      check(pushed, 'tapping a row pushes the entry page');
      await measure(s, 'Save button', 40, 696, isAccent);
      await measure(s, 'Remove button', 100, 416, isRed);
      // No field has the focus when the page opens: a stray key changes nothing, so Save keeps
      // the name (with Name focused and selected, as before, the name became "x").
      await s.type('x');
      await s.click(...SAVE);
      await sleep(500);
      check(
        named(dir, 'Toilet paper')?.value?.name === 'Toilet paper',
        'a key on the opened entry page goes into no field',
        JSON.stringify(live(dir).map((r) => r.value.name)),
      );
      await s.click(...ROW.toilet);
      await s.click(...NAME);
      await s.page.keyboard.press('Control+a');
      await s.type('Loo roll');
      await s.click(...SAVE);
      await sleep(500);
      check(
        named(dir, 'Toilet paper')?.value?.name === 'Loo roll',
        'Save stores the changed name',
        JSON.stringify(live(dir).map((r) => r.value.name)),
      );
      check(await isListPage(s), 'Save returns to the list page');
      await s.shot(shotName('05-saved'));

      await s.click(...ROW.bread);
      // Said apart, so a failure of the next check tells a lost tap on the row from a wrong
      // Remove: in 8 runs on 2026-11-22 the record was deleted at the first read, 400 ms
      // after the click on Remove, every time.
      check(!(await isListPage(s)), 'tapping Bread pushes its entry page');
      await s.click(...REMOVE);
      await sleep(400);
      const removed = named(dir, 'Bread')?.deleted === true;
      check(
        removed,
        'Remove marks the record deleted',
        `${JSON.stringify(named(dir, 'Bread'))}, ${removed || (await isListPage(s)) ? 'list page' : 'still the entry page'}`,
      );
      await s.shot(shotName('06-removed-toast'));
      await s.click(...UNDO);
      await sleep(500);
      check(
        named(dir, 'Bread')?.deleted !== true,
        'Undo makes the record live again',
        JSON.stringify(named(dir, 'Bread')),
      );
      await s.shot(shotName('06-undone'));

      const bought = ['Rice', 'Butter'];
      await s.click(...CLEAR_BOUGHT);
      await sleep(500);
      check(
        bought.every((n) => named(dir, n)?.deleted === true),
        'Clear bought deletes the bought records',
        bought.map((n) => named(dir, n)?.deleted).join(),
      );
      await s.shot(shotName('07-cleared-toast'));
      await s.click(...UNDO);
      await sleep(500);
      check(
        bought.every(
          (n) => named(dir, n) && named(dir, n).deleted !== true && named(dir, n).value.bought,
        ),
        'Undo restores the bought records',
        bought.map((n) => named(dir, n)?.deleted).join(),
      );
      await sleep(9000); // the toast goes (8 s with Undo)
      beforeStop = shotName('09-before-restart');
      await s.shot(beforeStop ?? join(root, 'before.png'));
      beforeStop ??= join(root, 'before.png');
    } finally {
      await s.stop();
    }
  }
  {
    const s = forAScreen(360, 720, dir, gjsFile);
    try {
      await s.start();
      const after = shotName('09-after-restart') ?? join(root, 'after.png');
      await s.shot(after);
      const diff = await difference(s, beforeStop, after);
      check(
        diff < 0.002,
        'after a restart the list looks as it was left (screenshots, list area)',
        `${(diff * 100).toFixed(2)} % of the pixels differ`,
      );
      check(
        live(dir).length === 8,
        'after a restart the data holds the same 8 live entries',
        `${live(dir).length}`,
      );
    } finally {
      await s.stop();
    }
  }

  // 8: categories page through the app action.
  {
    const cdir = seed('categories');
    const s = forAScreen(360, 720, cdir, gjsFile);
    try {
      await s.start();
      s.activate('categories');
      await s.page.waitForTimeout(1000);
      await s.shot(shotName('08-categories'));
      await s.click(...FIRST_SWITCH);
      await sleep(500);
      const record = read(cdir, '.list-categories.json').find((r) => r.key === 'produce');
      check(
        record?.value?.hidden === true,
        'the first category switch hides "produce" in the categories file',
        JSON.stringify(record),
      );
      await s.shot(shotName('08-hidden'));
      s.activate('about');
      await s.page.waitForTimeout(1000);
      await s.shot(shotName('10-about'));
      await s.page.keyboard.press('Escape');
      await sleep(500);
      // The shared Report a Problem dialog (docs/feedback.md), in memory for the token.
      const beforeReport = join(root, 'before-report.png');
      await s.shot(beforeReport);
      s.activate('report-problem');
      await s.page.waitForTimeout(1000);
      const report = shotName('13-report-problem') ?? join(root, 'report.png');
      await s.shot(report);
      const reportDiff = await difference(s, beforeReport, report);
      check(reportDiff > 0.05, 'Report a Problem opens a dialog over the window', reportDiff);
      await s.page.keyboard.press('Escape');
      await sleep(500);
      // The preferences with the KitchenOwl group at the bottom (look; not judged by the script).
      s.activate('preferences');
      await s.page.waitForTimeout(1000);
      await s.page.mouse.move(180, 400);
      for (let i = 0; i < 10; i++) await s.page.mouse.wheel(0, 400);
      await s.page.waitForTimeout(800);
      await s.shot(shotName('12-preferences-kitchenowl'));
    } finally {
      await s.stop();
    }
  }

  // 13: the categories at 360x720, by touch (issue 162). The rows are no text fields: the owner
  // could not scroll them on Phosh while every row was one (a drag that starts on a field can
  // focus it, the on-screen keyboard comes up and the list scrolls back). Only a row's pencil
  // puts a field in its place. The proof is "a tap on a name opens no field": on the code before,
  // a tap focused the name and what was typed renamed it. The drag is a control: in Broadway the
  // list moved before the fix too, and Broadway has no on-screen keyboard.
  {
    const sdir = seed('scroll');
    const s = forAScreen(360, 720, sdir, gjsFile);
    try {
      await s.start();
      s.activate('categories');
      await s.page.waitForTimeout(1000);
      const before = shotName('13-categories-top') ?? join(root, 'scroll-before.png');
      await s.shot(before);
      const categories = () => JSON.stringify(read(sdir, '.list-categories.json'));
      const names = () =>
        read(sdir, '.list-categories.json').map((r) => String(r.value?.name ?? ''));
      const kept = categories();
      await s.touch(120, 560, 120, 210);
      await sleep(1500); // the kinetic scrolling comes to rest
      const after = shotName('13-categories-scrolled') ?? join(root, 'scroll-after.png');
      await s.shot(after);
      const moved = await scrolledBy(s, before, after);
      say('info', `step 13: the list moved ${moved.dy} px for a drag of 350 px`);
      // The finger moves 350 px; the list moved 192 to 510 px in the runs (kinetic scrolling
      // carries it on), less when GTK starts the drag late. 100 px is more than a row (59 px).
      check(
        moved.dy >= 100 && moved.rest < 0.05,
        'control: a touch drag that starts on a category name scrolls the list up by more than a row',
        `moved ${moved.dy} px, ${(moved.rest * 100).toFixed(1)} % of the band differ`,
      );
      await s.type('x');
      await s.press('Enter');
      await sleep(500);
      check(
        categories() === kept,
        'the drag focused no field: typing and Enter afterwards rename no category',
      );
      // The middle of the row nearest to the middle of the screen, from how far the list moved: rows
      // are 59 px apart, one had its middle at 424 after 210 px. A fixed y = 400 was the very edge of
      // that pencil and missed it after 206 or 208 px (issue 218).
      const row = 385 + ((((634 - moved.dy - 385) % 59) + 59) % 59);
      // The proof: a tap on a name, then a key and Enter.
      await s.touch(120, row);
      await s.type('y');
      await s.press('Enter');
      await sleep(500);
      await s.shot(shotName('13-categories-after-typing'));
      check(categories() === kept, 'a tap on a category name opens no field: nothing is renamed');
      // The pencil of the same row opens its field with the cursor at the end; Escape closes it.
      const atRest = join(root, 'pencil-before.png');
      await s.shot(atRest);
      await s.touch(PENCIL_X, row);
      await sleep(500);
      await s.shot(shotName('13-categories-pencil'));
      await s.type('W');
      await s.press('Escape');
      await sleep(500);
      check(categories() === kept, 'Escape closes the field of a pencil without renaming');
      await s.touch(PENCIL_X, row);
      await sleep(500);
      await s.type('Z');
      await s.press('Enter');
      await sleep(1000);
      const renamed = names().filter((name) => name.includes('Z'));
      check(
        renamed.length === 1 && renamed[0].endsWith('Z'),
        'the pencil opens the name: typing and Enter rename that category',
        JSON.stringify(names()),
      );
      const done = shotName('13-categories-renamed') ?? join(root, 'pencil-after.png');
      await s.shot(done);
      const stayed = await scrolledBy(s, atRest, done, { top: 60, bottom: 360 });
      check(
        stayed.dy === 0 && stayed.rest < 0.05,
        'renaming keeps the list where it was scrolled to',
        `the rows above moved ${stayed.dy} px, ${(stayed.rest * 100).toFixed(1)} % differ`,
      );
    } finally {
      await s.stop();
    }
  }

  // 13c: a list that scrolls, at 360x720. Ticking an entry rebuilds the rows; the list used to
  // jump back to the top, away from the entry the person was at (issue 132). Scrolled down to
  // the end, Item 8 is ticked and the part of the list above it must stay where it was.
  // Broadway is not Phosh: the touch is made in the page, not by a finger.
  {
    const ldir = seed('long', 'long');
    const s = forAScreen(360, 720, ldir, gjsFile);
    try {
      await s.start();
      await s.page.waitForTimeout(1000);
      for (let drag = 0; drag < 2; drag++) {
        await s.touch(180, 600, 180, 100);
        await sleep(1500); // the kinetic scrolling comes to rest
      }
      const before = shotName('13c-list-scrolled') ?? join(root, 'tick-before.png');
      await s.shot(before);
      await s.touch(...TICK_LONG);
      await sleep(1000);
      const after = shotName('13c-list-after-tick') ?? join(root, 'tick-after.png');
      await s.shot(after);
      const bought = live(ldir).filter((r) => r.value?.bought !== undefined).length;
      const item8 = named(ldir, 'Item 8')?.value?.bought !== undefined;
      check(
        item8 && bought === 3,
        'ticking an entry of the scrolled list marks it bought',
        `${bought} bought, Item 8 ${item8 ? 'among them' : 'not'}`,
      );
      const kept = await scrolledBy(s, before, after, { top: 60, bottom: TICK_LONG[1] - 40 });
      check(
        kept.dy === 0 && kept.rest < 0.05,
        'ticking an entry keeps the list where it was scrolled to',
        `the list above the tick moved ${kept.dy} px, ${(kept.rest * 100).toFixed(1)} % differ`,
      );
      // The toast of that tick covers no row: the list scrolls on until its last row is above it.
      // (Without the room the last row ends under the toast and this tap is on the row before.)
      await s.touch(180, 500, 180, 200);
      await sleep(500);
      await s.shot(shotName('13c-room-for-the-toast'));
      const last = ['Butter', 'Rice'].filter((n) => named(ldir, n)?.value?.bought !== undefined);
      await s.touch(...TICK_LAST);
      await sleep(700);
      const still = ['Butter', 'Rice'].filter((n) => named(ldir, n)?.value?.bought !== undefined);
      check(
        last.length === 2 && still.join() === 'Rice',
        'while a toast shows, the last row can be scrolled above it and tapped',
        `still bought: ${still.join(', ')}`,
      );
    } finally {
      await s.stop();
    }
  }

  // 13b: with a mouse at 1000x700. A click on a name opens no field either; the pencil does,
  // and the row at the end adds a category.
  {
    const mdir = seed('mouse');
    const s = forAScreen(1000, 700, mdir, gjsFile);
    try {
      await s.start();
      s.activate('categories');
      await s.page.waitForTimeout(1000);
      await s.shot(shotName('13b-categories-wide'));
      const names = () =>
        read(mdir, '.list-categories.json').map((r) => String(r.value?.name ?? ''));
      const kept = JSON.stringify(names());
      await s.click(...WIDE_FIRST_NAME);
      await s.type('P');
      await s.press('Enter');
      await sleep(500);
      check(JSON.stringify(names()) === kept, 'a mouse click on a category name opens no field');
      await s.click(...WIDE_FIRST_PENCIL);
      await sleep(500);
      await s.type('Q');
      await s.press('Enter');
      await sleep(500);
      await s.shot(shotName('13b-pencil-and-typed'));
      check(
        names().some((name) => name === 'Fruit & vegetablesQ'),
        'a click on the first pencil opens its name with the cursor at the end: typing and Enter rename it',
        JSON.stringify(names()),
      );
      // A field closes when the focus leaves it: the second pencil, opened while the first field
      // is open and typed in, renames only the second category.
      await s.click(...WIDE_FIRST_PENCIL);
      await sleep(500);
      await s.type('R');
      await s.click(...WIDE_SECOND_PENCIL);
      await sleep(500);
      await s.type('S');
      await s.press('Enter');
      await sleep(500);
      await s.shot(shotName('13b-second-pencil'));
      check(
        names().includes('Bread & bakeryS') && names().includes('Fruit & vegetablesQ'),
        'the focus leaving a field closes it unapplied: another pencil renames only its own category',
        JSON.stringify(names()),
      );
      const toEnd = async () => {
        await s.page.mouse.move(500, 400);
        for (let i = 0; i < 10; i++) await s.page.mouse.wheel(0, 400);
        await s.page.waitForTimeout(800);
      };
      // A removed category's row hands the focus to the row that takes its place ("Other", whose
      // only control is its pencil): Enter opens that name.
      await toEnd();
      await s.click(...WIDE_GARDEN_REMOVE);
      await sleep(1000);
      await s.press('Enter');
      await sleep(500);
      await s.type('T');
      await s.press('Enter');
      await sleep(500);
      check(
        !names().includes('Garden') && names().includes('OtherT'),
        'removing a category hands the focus to the next row: Enter opens its pencil',
        JSON.stringify(names()),
      );
      await toEnd();
      const atEnd = join(root, 'add-before.png');
      await s.shot(atEnd);
      await s.click(...WIDE_ADD);
      await sleep(500);
      await s.shot(shotName('13b-add-open'));
      await s.type('Garage');
      await s.press('Enter');
      await sleep(1000);
      const added = shotName('13b-added') ?? join(root, 'add-after.png');
      await s.shot(added);
      check(
        names().includes('Garage'),
        'the add row opens a field: typing and Enter add a category',
      );
      const stayed = await scrolledBy(s, atEnd, added, { top: 60, bottom: 400, width: 900 });
      check(
        stayed.dy === 0 && stayed.rest < 0.05,
        'adding a category keeps the list where it was scrolled to',
        `the rows above moved ${stayed.dy} px, ${(stayed.rest * 100).toFixed(1)} % differ`,
      );
      await s.press('Enter');
      await sleep(500);
      await s.type('Shed');
      await s.press('Enter');
      await sleep(1000);
      check(
        names().includes('Shed'),
        'after adding, the focus is on the add row: Enter opens another field',
        JSON.stringify(names()),
      );
      // Another window in front is no leaving: the field stays open with what was typed.
      await s.page.mouse.move(500, 400);
      for (let i = 0; i < 10; i++) await s.page.mouse.wheel(0, -400);
      await s.page.waitForTimeout(800);
      await s.click(...WIDE_FIRST_PENCIL);
      await sleep(500);
      await s.type('V');
      await coverWindow(s);
      await s.shot(shotName('13b-after-other-window'));
      await s.type('X');
      await s.press('Enter');
      await sleep(500);
      check(
        names().includes('Fruit & vegetablesQVX'),
        'another window in front closes no field: what was typed before and after is applied',
        JSON.stringify(names()),
      );
    } finally {
      await s.stop();
    }
  }

  // 14: the recognised words (issue 163): a word of the household is added with a category, taken
  // away, brought back by Undo, and a new entry that holds it goes to that category.
  {
    const wdir = seed('words');
    const s = forAScreen(360, 720, wdir, gjsFile);
    try {
      await s.start();
      s.activate('categories');
      await s.page.waitForTimeout(1000);
      await s.click(...WORDS_AT.row);
      await s.shot(shotName('14-words'));
      const wordsOf = () =>
        JSON.stringify(
          read(wdir, '.list-categories.json').find((r) => r.key === 'produce')?.value?.words,
        );
      await s.click(...WORDS_AT.bar);
      await s.type('z');
      await s.click(...WORDS_AT.word);
      await s.type('Tofu');
      await sleep(300);
      await s.shot(shotName('14-new-word'));
      await s.click(...WORDS_AT.category);
      await s.click(...WORDS_AT.firstChoice);
      await s.click(...WORDS_AT.bar);
      await sleep(500);
      await s.shot(shotName('14-added'));
      check(
        wordsOf() === '["Tofu"]',
        'a word is added to the chosen category (and a key before the field was tapped goes nowhere)',
        wordsOf(),
      );
      await s.click(...WORDS_AT.remove);
      await sleep(500);
      await s.shot(shotName('14-removed'));
      check(wordsOf() === undefined, 'the bin takes the word away', wordsOf());
      await s.click(...WORDS_AT.undo);
      await sleep(500);
      await s.shot(shotName('14-undone'));
      check(wordsOf() === '["Tofu"]', 'Undo brings the word back', wordsOf());
      await sleep(4000); // the toast leaves the add bar
      await s.click(...WORDS_AT.back);
      await s.click(...WORDS_AT.back);
      await addTyped(s, 'Smoked tofu');
      await s.shot(shotName('14-entry'));
      const entry = list(wdir).find((r) => r.value?.name === 'Smoked tofu');
      check(
        entry?.value?.categoryId === 'produce',
        'a new entry that holds the word gets its category',
        JSON.stringify(entry),
      );
    } finally {
      await s.stop();
    }
  }

  // Spaces: create a space in the preferences (a fake GitHub on localhost, compiled in as the
  // address), then leave it; the steps are the shared ones of the native apps.
  await createAndLeave({
    dir: seed('create'),
    collection: 'list',
    bundleWith: (api) => bundleAppWith(api, join(root, 'with-fake-github.js')),
    session: (dir, file) => forAScreen(360, 720, dir, file),
    shot: shotName,
    check,
    at: SPACES_AT,
  });

  // Undo after another space was chosen (issue 236): "Clear bought" would write its entries there.
  await chooseTakesUndo({
    dir: seed('choose'),
    collection: 'list',
    session: (dir) => forAScreen(360, 720, dir, gjsFile),
    act: (s) => s.click(...CLEAR_BOUGHT),
    shot: shotName,
    check,
    at: { chooseSecond: [180, 407], undo: UNDO },
  });

  // Desktop size, one screenshot.
  {
    const s = forAScreen(1000, 700, seed('wide'), gjsFile);
    try {
      await s.start();
      await s.shot(shotName('11-wide-list'));
      say(
        'ok  ',
        '1000x700: the list was drawn (look at 11-wide-list.png; not judged by the script)',
      );
    } finally {
      await s.stop();
    }
  }

  say(
    'info',
    `control heights (px, measured from pixels): ${heights.map(([l, h]) => `${l} ${h}`).join('; ')}`,
  );
  say(
    'skip ',
    'swipe back, on-screen keyboard and a real compositor cannot be driven through Broadway',
  );
}

try {
  await main();
} catch (error) {
  failed++;
  say('FAIL', `the check stopped: ${error.message}`);
} finally {
  await stopAll();
  rmSync(root, { recursive: true, force: true });
}
process.exit(failed === 0 ? 0 : 1);
