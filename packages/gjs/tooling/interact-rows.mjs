// `npm run interact -w @nexumia-de/gjs`: drives `editOnTap` (src/rows.ts) by touch through
// Broadway. src/rows-check.ts is a window with one long list of text fields; it prints the
// scroll position and the focused field, and the time since the list last scrolled at every
// touch, so the steps read the result from its output, not from pixels. A second run with plain
// rows is the control: the same touches focus a field there. Needs gjs, gtk4-broadwayd,
// dbus-daemon and Playwright's Chromium (docs/tooling.md#broadway).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from './build.mjs';
import { Session, stopAll } from './interact-lib.mjs';

const work = mkdtempSync(join(tmpdir(), 'gjs-rows-'));
let failed = 0;
const check = (good, text, detail = '') => {
  if (!good) failed++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${text}${detail && !good ? ` (${detail})` : ''}`);
};

// At 360x720 the text of field n is at y = 143 + 55 n while the list is at the top.
const FIELD_3 = [100, 308];
const LOWER = [100, 400];
const UPPER = [100, 290];

/** What the window printed since `mark`: its states and the touches it saw. */
const since = (s, mark) => {
  const lines = s.log.slice(mark).split('\n');
  const states = lines
    .map((l) => /STATE scroll=(\d+) focus=(\w+)/.exec(l))
    .filter(Boolean)
    .map(([, scroll, focus]) => ({ scroll: Number(scroll), focus }));
  const touches = lines
    .map((l) => /TOUCH (-?\d+)/.exec(l))
    .filter(Boolean)
    .map(([, ms]) => Number(ms));
  return { states, touches, last: states.at(-1) };
};
const focusedAny = (states) => states.some((st) => st.focus !== 'none');

/** A drag of 200 px that starts on a field, in steps of 2 px with a little sideways drift. */
const drag = (s) =>
  s.touch(...FIELD_3, FIELD_3[0] + 6, FIELD_3[1] - 200, { steps: 100, stepMs: 8, restMs: 1500 });
/** A flick of 300 px in 60 ms, then a tap 150 ms after the finger left, while the list moves. */
const flickThenTap = async (s) => {
  await s.touch(100, 560, 100, 260, { steps: 6, stepMs: 10, restMs: 150 });
  const mark = s.log.length;
  await s.touch(...LOWER, ...LOWER, { restMs: 1500 });
  return mark;
};

async function session(plain) {
  if (plain) process.env.ROWS_CHECK_PLAIN = '1';
  else delete process.env.ROWS_CHECK_PLAIN;
  const s = new Session({
    appId: 'de.nexumia.RowsCheck',
    dataEnv: 'ROWS_CHECK_DATA',
    gjsFile: join(work, 'rows-check.js'),
    dataDir: work,
    width: 360,
    height: 720,
  });
  await s.start();
  return s;
}

try {
  await bundle(
    join(import.meta.dirname, '..', 'src', 'rows-check.ts'),
    join(work, 'rows-check.js'),
  );

  const s = await session(false);
  try {
    let mark = s.log.length;
    check(since(s, 0).last?.focus === 'none', 'the window opens with no field focused');
    await drag(s);
    let seen = since(s, mark);
    check(
      (seen.last?.scroll ?? 0) >= 100 && !focusedAny(seen.states),
      'a drag that starts on a field scrolls the list and focuses nothing',
      JSON.stringify(seen.states.at(-1)),
    );

    mark = await flickThenTap(s);
    seen = since(s, mark);
    check(
      seen.touches.length === 1 && seen.touches[0] < 100,
      'precondition: the tap came while the list still moved (last scroll step < 100 ms before)',
      JSON.stringify(seen.touches),
    );
    check(
      !focusedAny(seen.states) && since(s, 0).last?.focus === 'none',
      'a tap that stops a moving list focuses nothing (issue 164)',
      JSON.stringify(seen.states),
    );

    s.activate('unfocus');
    await s.page.waitForTimeout(300);
    mark = s.log.length;
    await s.touch(...LOWER, ...LOWER, { restMs: 1500 });
    seen = since(s, mark);
    check(
      seen.touches[0] >= 300 && seen.last?.focus !== undefined && seen.last.focus !== 'none',
      'a tap on a field of a list at rest focuses it',
      JSON.stringify({ touches: seen.touches, states: seen.states }),
    );

    const tapped = seen.last?.focus;
    mark = s.log.length;
    await s.click(...UPPER);
    seen = since(s, mark);
    check(
      seen.last !== undefined && seen.last.focus !== 'none' && seen.last.focus !== tapped,
      'a mouse click on another field focuses it (GTK’s own behaviour for a mouse)',
      JSON.stringify(seen.states),
    );
  } finally {
    await s.stop();
  }

  // The control: plain rows, the same touches.
  const p = await session(true);
  try {
    let mark = p.log.length;
    await drag(p);
    let seen = since(p, mark);
    check(
      focusedAny(seen.states),
      'control: without editOnTap the same drag focuses the field under the finger',
      JSON.stringify(seen.states.at(-1)),
    );
    p.activate('unfocus');
    await p.page.waitForTimeout(300);
    check(since(p, 0).last?.focus === 'none', 'control: app.unfocus takes the focus off');
    mark = await flickThenTap(p);
    seen = since(p, mark);
    check(
      seen.touches[0] < 100 && focusedAny(seen.states),
      'control: without editOnTap a tap that stops a moving list focuses the field',
      JSON.stringify(seen.states),
    );
  } finally {
    await p.stop();
  }
} catch (error) {
  failed++;
  console.log(`FAIL ${error instanceof Error ? error.message : error}`);
} finally {
  await stopAll();
  rmSync(work, { recursive: true, force: true });
}
console.log(failed === 0 ? 'interact-rows: all passed' : `interact-rows: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
