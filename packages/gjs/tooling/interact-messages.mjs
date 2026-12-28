// `npm run interact:messages -w @nexumia-de/gjs`: what the preferences of the native apps say
// when joining or creating a space fails, at 360x720 in English and German. src/messages-check.ts
// is a window with the real groups; it prints which field has the focus, which is marked,
// what is said at a field or in a toast (the dialog's and the window's), and whether the whole text shows. Touches and typing go
// through Broadway. Needs what interact-rows.mjs needs (docs/tooling.md#broadway).
// SHOTS=<folder> keeps a screenshot of each message.
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from './build.mjs';
import { Session, sleep, stopAll } from './interact-lib.mjs';

const work = mkdtempSync(join(tmpdir(), 'gjs-messages-'));
const shots = process.env.SHOTS;
if (shots) mkdirSync(shots, { recursive: true });

// The run has no UTF-8 locale, so GJS may print an umlaut as something else.
const WORDS = {
  en: {
    link: 'Invitation link',
    token: 'Access token (optional)',
    needsToken: /^This invitation carries no access/,
    create: 'Create a Space',
    repository: 'Repository (owner/name)',
    createToken: 'Access token',
    button: 'Create',
    badRepository: /^Enter the repository/,
    badToken: /^Enter the access token/,
    failed: /Nothing was kept on this device/,
    readonly: /^The token may read this repository but not write to it$/,
    joined: /^Joined Household$/,
    long: /^Put 3 on the shopping list. 2 were on it already.$/,
    undo: /^Undo$/,
    short: /^Done$/,
  },
  de: {
    link: 'Einladungslink',
    token: 'Zugangstoken (freiwillig)',
    needsToken: /^Diese Einladung enth.{1,2}lt keinen Zugang/,
    create: 'Raum anlegen',
    repository: 'Repository (Besitzer/Name)',
    createToken: 'Zugangstoken',
    button: 'Anlegen',
    badRepository: /^Das Repository als/,
    badToken: /^Das Zugangstoken des/,
    failed: /Auf diesem Ger.{1,2}t wurde nichts behalten/,
    readonly: /^Das Token/,
    joined: /^Household beigetreten$/,
    long: /^3 auf die Einkaufsliste gesetzt. 2 standen schon darauf.$/,
    undo: /^R.{1,2}ckg.{1,2}ngig$/,
    short: /^Erledigt$/,
  },
};

/**
 * libadwaita 1.5 on GTK 4.14 warns of this on every tap on a toast's button, also with no handler
 * of ours on it (tried on 2026-12-24).
 */
const ownWarning = /Broken accounting of active state for widget/;

const lines = { en: [], de: [] };
let failed = 0;

async function run(lang, started) {
  const w = WORDS[lang];
  const check = (good, text, detail) => {
    if (!good) failed++;
    lines[lang].push(
      `${good ? 'ok  ' : 'FAIL'} ${lang}: ${text}${good ? '' : ` (${JSON.stringify(detail)})`}`,
    );
  };
  const s = new Session({
    appId: 'de.nexumia.MessagesCheck',
    dataEnv: 'MESSAGES_CHECK_DATA',
    gjsFile: join(work, 'messages-check.js'),
    dataDir: work,
    width: 360,
    height: 720,
    lang,
  });
  const state = () => {
    const all = s.log.split('\n').filter((l) => l.startsWith('STATE {') && l.endsWith('}'));
    return JSON.parse(all.at(-1).slice(6));
  };
  const shot = (name) => s.shot(shots ? join(shots, `${lang}-${name}.png`) : undefined);
  /** The last state, once `good` holds or after 4 s; never earlier than half a second. */
  const until = async (good) => {
    await sleep(500);
    for (let i = 0; i < 18 && !good(state()); i++) await sleep(200);
    return state();
  };
  const whole = (list, text) => list?.length === 1 && text.test(list[0].text) && !list[0].cut;
  /** The text stands whole at `field`, which has the focus and the only mark; no toast covers it. */
  const saidAt = (field, text) => (st) =>
    whole(st.atField, text) &&
    st.atField[0].inView &&
    st.focusInView &&
    st.focus === field &&
    st.marked.join() === field &&
    st.toasts.length === 0;
  const checkAt = async (field, text, name) => {
    const st = await until(saidAt(field, text));
    await shot(name);
    check(saidAt(field, text)(st), `${name}: said whole at the field, marked and focused`, st);
  };

  try {
    await s.start();
    started();

    const said = (text) => (st) => st.toasts.some((t) => text.test(t.text) && !t.cut);
    // A word longer than a line is broken; whole, it pushed the button over the window's edge.
    s.activate('long-word');
    let st = await until(said(/^Sonnenblumenkern/));
    await shot('long-word');
    check(
      said(/^Sonnenblumenkern/)(st) && said(w.undo)(st),
      'long-word: the text and its Undo show whole',
      st,
    );

    // The window's toast: a long text stands whole beside its Undo, which works; the short one
    // after it has one line.
    s.activate('long-toast');
    st = await until(said(w.long));
    await shot('long-toast');
    check(said(w.long)(st), 'long-toast: the toast with Undo shows its whole text', st);
    await s.click(...Object.entries(st.button).find(([label]) => w.undo.test(label))[1]);
    st = await until(said(w.short));
    check(
      whole(st.toasts, w.short) && st.toasts[0].lines === 1,
      'long-toast: its Undo works, a short text has one line',
      st,
    );

    // Texts of about one line: the toast shows two labels, the text and its Undo, both whole
    // (issue 316: the text took the button's room, "Rüc…").
    const both = (st) =>
      st.toasts.length === 2 && w.undo.test(st.toasts[1].text) && st.toasts.every((t) => !t.cut);
    const seen = new Set();
    for (let i = 1; i <= 7; i++) {
      s.activate('next-toast');
      st = await until((now) => both(now) && !seen.has(now.toasts[0].text));
      await shot(`next-toast-${i}`);
      const text = st.toasts[0]?.text;
      check(
        both(st) && !seen.has(text),
        `next-toast: "${text}" and its Undo show whole`,
        st.toasts,
      );
      seen.add(text);
    }

    s.activate('preferences');
    await sleep(1200);

    // Join: a link without access.
    await s.touch(...state().fields[w.link]);
    s.activate('paste-link');
    await sleep(400);
    await s.touch(...state().apply[w.link]);
    await checkAt(w.token, w.needsToken, 'needs-token');
    s.activate('paste-link');
    st = await until(({ atField }) => atField?.length === 0);
    check(st.marked.length === 0 && st.atField?.length === 0, 'another link takes it away', st);

    // Create: an empty repository, then an empty token, then a storage that refuses.
    await s.touch(...state().button[w.create]);
    await sleep(600);
    await s.touch(...state().button[w.button]);
    await checkAt(w.repository, w.badRepository, 'create-repository');
    await s.type('me/household');
    await sleep(200);
    st = state();
    check(st.marked.length === 0 && st.atField?.length === 0, 'typing takes the text away', st);
    await s.touch(...state().button[w.button]);
    await checkAt(w.createToken, w.badToken, 'create-token');
    await s.type('x');
    await s.touch(...state().button[w.button]);
    st = await until(({ toasts }) => whole(toasts, w.failed));
    await shot('create-failed');
    check(whole(st.toasts, w.failed), 'create-failed: the toast shows its whole text', st);
    check(st.marked.length === 0, 'create-failed: no field is marked', st);

    // Back on the first page, where the toast would cover the token field, the token goes in and
    // is applied from its own row.
    await s.touch(...state().button.back);
    st = await until(({ toasts }) => toasts.length === 0);
    check(st.toasts.length === 0, 'leaving the page takes its toast away', st);
    await s.touch(...(state().fields[w.token] ?? [100, 600]));
    await s.type('github_pat_x');
    await sleep(300);
    const apply = state().apply[w.token];
    check(apply !== undefined, 'the token field has an apply button of its own', state());
    if (apply) await s.touch(...apply);
    st = await until((now) => now.spaces === 1);
    await shot('joined');
    check(st.spaces === 1 && whole(st.toasts, w.joined), 'applying the token joins the space', st);

    // The answer about the token comes after its page was left: a toast says it.
    s.activate('preferences');
    await sleep(1200);
    await s.touch(...state().button[w.create]);
    await sleep(600);
    // Each refusal focuses the next field to fill and scrolls it into view.
    await s.touch(...state().button[w.button]);
    await s.type('me/household');
    await s.touch(...state().button[w.button]);
    await s.type('slow');
    await s.touch(...state().button[w.button]);
    await s.touch(...state().button.back);
    check(state().fields[w.repository] === undefined, 'left: the page is gone meanwhile', state());
    st = await until(({ toasts }) => whole(toasts, w.readonly));
    await shot('left');
    check(whole(st.toasts, w.readonly), 'left: a toast says what is wrong with the token', st);
    const errors = s.log
      .split('\n')
      .filter((l) => !ownWarning.test(l) && /CRITICAL|JS ERROR|WARNING.*Gtk/.test(l));
    check(errors.length === 0, 'no error in the log', errors);
  } catch (error) {
    check(false, 'the steps ran to the end', `${error}\n${s.log.slice(-1200)}`);
  } finally {
    started();
    await s.stop();
  }
}

try {
  const entry = join(import.meta.dirname, '..', 'src', 'messages-check.ts');
  await bundle(entry, join(work, 'messages-check.js'));
  // Side by side, but the second starts after the first: each looks for a free Broadway port.
  const runs = [];
  for (const lang of ['en', 'de']) {
    await new Promise((started) => runs.push(run(lang, started)));
  }
  await Promise.all(runs);
  console.log([...lines.en, ...lines.de].join('\n'));
} finally {
  await stopAll();
  rmSync(work, { recursive: true, force: true });
}
if (failed) console.error(`${failed} failed`);
process.exit(failed ? 1 : 0);
