// `npm run interact:large-text -w @nexumia-de/gjs`: the toasts of src/messages-check.ts at larger
// text sizes, 360x720. A toast's corners are round, and every letter must stand on the toast and
// not in the corner beside it (issue 322): read from the pixels around each line's letters, which
// are the toast's dark ground and not the light page. The whole text must be in the window and the
// Undo, beside the text or under it, must work (issue 325). Needs what interact-rows.mjs needs
// (docs/tooling.md#broadway). SHOTS=<folder> keeps a screenshot of each toast.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from './build.mjs';
import { defects, Session, sleep, stopAll } from './interact-lib.mjs';
import { pixelsAt } from './interact-pixels.mjs';

const work = mkdtempSync(join(tmpdir(), 'gjs-large-text-'));
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

const WORDS = {
  en: {
    long: /^Put 3 on/,
    undo: /^Undo$/,
    short: /^Done$/,
    create: 'Create a Space',
    button: 'Create',
    failed: /^The space was not/,
  },
  de: {
    long: /^3 auf die/,
    // The log of a session without a UTF-8 locale has other characters for ü and ä.
    undo: /^R.{1,2}ckg.{1,2}ngig$/,
    short: /^Erledigt$/,
    create: 'Raum anlegen',
    button: 'Anlegen',
    failed: /^Der Raum wurde/,
  },
};
const WIDTH = 360;
const HEIGHT = 720;
/** The desktop's normal size, GNOME's Large Text, and larger. */
const RUNS = [
  { lang: 'de', textScale: 1 },
  { lang: 'de', textScale: 1.25 },
  { lang: 'en', textScale: 1.25 },
  { lang: 'de', textScale: 1.5 },
  { lang: 'de', textScale: 2 },
  { lang: 'en', textScale: 2 },
];

const isToast = (p) => p[0] < 128 && p[1] < 128 && p[2] < 128;
let failed = 0;

async function run({ lang, textScale }, file, started) {
  const w = WORDS[lang];
  const lines = [];
  const check = (good, text, detail) => {
    if (!good) failed++;
    lines.push(
      `${good ? 'ok  ' : 'FAIL'} ${lang} ${textScale * 100} %: ${text}${good ? '' : ` (${JSON.stringify(detail)})`}`,
    );
  };
  const s = new Session({
    appId: 'de.nexumia.MessagesCheck',
    dataEnv: 'MESSAGES_CHECK_DATA',
    gjsFile: file,
    dataDir: work,
    width: WIDTH,
    height: HEIGHT,
    lang,
    textScale,
  });
  const state = () => {
    const all = s.log.split('\n').filter((l) => l.startsWith('STATE {') && l.endsWith('}'));
    return JSON.parse(all.at(-1).slice(6));
  };
  /** The toast whose text matches, once it stands still; undefined after 4 s without one. */
  const toastOf = async (text) => {
    let before = '';
    for (let i = 0; i < 20; i++) {
      await sleep(200);
      const found = state().toasts.find((t) => text.test(t.text));
      const now = JSON.stringify(found?.ink);
      if (found && now === before) return found;
      before = now;
    }
    return undefined;
  };
  /** The corners of the lines' letters, 2 px outside of them, that are not on the toast. */
  const besides = async (toast) => {
    const points = toast.ink.flatMap(([left, top, right, bottom]) =>
      [left - 2, right + 1].flatMap((x) => [top - 2, bottom + 1].map((y) => [x, y])),
    );
    const pixels = await pixelsAt(s, points);
    const off = points
      .map((at, i) => ({ at, pixel: pixels[i] }))
      .filter(({ pixel }) => !isToast(pixel));
    return off;
  };
  const checkToast = async (text, name) => {
    const toast = await toastOf(text);
    await s.shot(shots ? join(shots, `${lang}-${textScale * 100}-${name}.png`) : undefined);
    if (toast === undefined) return check(false, `${name}: the toast shows`, state());
    const off = await besides(toast);
    check(
      off.length === 0 && !toast.cut,
      `${name}: every letter of its ${toast.lines} lines stands on the toast`,
      { off, toast },
    );
    const outside = toast.ink.filter(
      ([left, top, right, bottom]) => left < 0 || top < 0 || right > WIDTH || bottom > HEIGHT,
    );
    check(outside.length === 0, `${name}: every line is in the window`, outside);
  };

  try {
    await s.start();
    started();
    s.activate('long-toast');
    await checkToast(w.long, 'long-toast');
    const undo = state().toasts.find((t) => w.undo.test(t.text));
    check(undo?.cut === false && undo.lines === 1, 'long-toast: its Undo shows whole', undo);
    const [, at] = Object.entries(state().button).find(([label]) => w.undo.test(label));
    await s.touch(...at);
    check((await toastOf(w.short)) !== undefined, 'long-toast: its Undo works', state().toasts);
    s.activate('long-word');
    await checkToast(/^Sonnenblumenkern/, 'long-word');

    // The longest text of a preferences dialog's own toast: a storage that refuses.
    s.activate('preferences');
    await sleep(1200);
    await s.touch(...state().button[w.create]);
    await sleep(600);
    await s.touch(...state().button[w.button]);
    await s.type('me/household');
    await s.touch(...state().button[w.button]);
    await s.type('x');
    await s.touch(...state().button[w.button]);
    await checkToast(w.failed, 'create-failed');
    check(defects(s).length === 0, 'no error in the log', defects(s));
  } catch (error) {
    check(false, 'the steps ran to the end', `${error}\n${s.log.slice(-1200)}`);
  } finally {
    started();
    await s.stop();
  }
  return lines;
}

try {
  const file = join(work, 'messages-check.js');
  await bundle(join(import.meta.dirname, '..', 'src', 'messages-check.ts'), file);
  // Side by side, but each starts after the one before: each looks for a free Broadway port.
  const runs = [];
  for (const each of RUNS) {
    await new Promise((started) => runs.push(run(each, file, started)));
  }
  console.log((await Promise.all(runs)).flat().join('\n'));
} finally {
  await stopAll();
  rmSync(work, { recursive: true, force: true });
}
console.log(
  failed === 0 ? 'interact-large-text: all passed' : `interact-large-text: ${failed} failed`,
);
process.exit(failed === 0 ? 0 : 1);
