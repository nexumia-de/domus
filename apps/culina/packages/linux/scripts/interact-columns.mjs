// The steps of interact.mjs for the column of the ingredient names (issue 174): src/columns-check.ts
// shows the app's page of every shipped dish and prints where each name stands, so this reads widget
// positions, not pixels. One session per width, language and number of portions.
import { join } from 'node:path';
import { bundle } from '@nexumia-de/gjs/tooling/build';
import { Session, sleep } from '@nexumia-de/gjs/tooling/interact-lib';
import { shippedData } from '../build.mjs';

const RUNS = [
  { width: 360, height: 720, lang: 'en', portions: 2 },
  { width: 360, height: 720, lang: 'de', portions: 3 },
  { width: 1000, height: 700, lang: 'en', portions: 2 },
];

/** A session with its window at the size of the run, not measured yet. */
async function started(gjsFile, dataDir, { width, height, lang, portions }) {
  const s = new Session({
    appId: 'de.nexumia.CulinaColumnsCheck',
    dataEnv: 'CULINA_DATA_DIR',
    gjsFile,
    dataDir,
    width,
    height,
    lang,
  });
  process.env.CULINA_PORTIONS = String(portions);
  try {
    await s.start();
  } finally {
    delete process.env.CULINA_PORTIONS;
  }
  return s;
}

/** The pages a session prints, one per dish. */
async function pagesOf(s) {
  s.activate('measure');
  for (const end = Date.now() + 120000; !s.log.includes('COLUMNS done');) {
    if (Date.now() > end) throw new Error(`no end of the dishes:\n${s.log.slice(-800)}`);
    await sleep(200);
  }
  await s.stop();
  return [...s.log.matchAll(/^COLUMNS (\{.*\})$/gm)].map(([, json]) => JSON.parse(json));
}

/** `dir` is an empty folder for the bundle and the data of the sessions. */
export async function columnSteps({ dir, check }) {
  const file = await bundle(
    join(import.meta.dirname, '..', 'src', 'columns-check.ts'),
    join(dir, 'columns-check.js'),
    await shippedData(),
  );
  // Started one after the other (each looks for a free port), then measured at the same time.
  const sessions = [];
  for (const [i, run] of RUNS.entries())
    sessions.push(await started(file, join(dir, `data-${i}`), run));
  const all = await Promise.all(sessions.map(pagesOf));
  for (const [i, run] of RUNS.entries()) {
    const pages = all[i];
    const at = `${run.width}x${run.height}, ${run.lang}, ${run.portions} portions`;
    const rows = pages.flatMap((page) => page.rows);
    const wrapped = rows.filter((row) => row.lines > 1).length;
    const uneven = pages.flatMap(({ id, rows }) => {
      const xs = [...new Set(rows.map((row) => row.x))];
      return xs.length > 1 ? [`${id}: ${xs.join('/')}`] : [];
    });
    check(
      pages.length > 40 &&
        pages.every((page) => page.width === run.width && page.rows.length > 0) &&
        uneven.length === 0,
      `${at}: on each of the ${pages.length} dish pages all names stand at one x (${wrapped} of ${rows.length} amounts are wrapped)`,
      uneven.join(', '),
    );
  }
}
