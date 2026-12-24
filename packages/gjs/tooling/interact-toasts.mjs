// `npm run interact:toasts -w @nexumia-de/gjs`: a toast that stays while pages with bottom bars of
// other heights are opened and left, and while a bar grows (src/toasts-check.ts, at 360x720). It must stand 12 px above
// the bar of each page, and GTK must log nothing about sizes (issue 268). Needs what
// interact-rows.mjs needs (docs/tooling.md#broadway).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from './build.mjs';
import { Session, sleep, stopAll } from './interact-lib.mjs';

const work = mkdtempSync(join(tmpdir(), 'gjs-toasts-'));
let failed = 0;
const check = (good, text, detail = '') => {
  if (!good) failed++;
  console.log(`${good ? 'ok  ' : 'FAIL'} ${text}${detail && !good ? ` (${detail})` : ''}`);
};

try {
  const file = join(work, 'toasts-check.js');
  await bundle(join(import.meta.dirname, '..', 'src', 'toasts-check.ts'), file);
  const s = new Session({
    appId: 'de.nexumia.ToastsCheck',
    dataEnv: 'TOASTS_CHECK_DATA',
    gjsFile: file,
    dataDir: work,
    width: 360,
    height: 720,
  });
  await s.start();
  const state = () => {
    const lines = s.log.split('\n').filter((l) => l.startsWith('STATE {') && l.endsWith('}'));
    return JSON.parse(lines.at(-1).slice(6));
  };
  /** The page after `action`, and what GTK said about sizes meanwhile. */
  const step = async (action, page, bar) => {
    // A new toast each time: it would be gone after a few steps.
    s.activate('toast');
    await sleep(700);
    const mark = s.log.length;
    s.activate(action);
    await sleep(1000);
    const now = state();
    check(
      now.page === page && now.bar >= bar && now.gap === 12,
      `${action}: on ${page} the toast stands 12 px above its bar`,
      JSON.stringify(now),
    );
    const said = s.log
      .slice(mark)
      .split('\n')
      .filter((l) => /CRITICAL|size_allocate/.test(l));
    check(said.length === 0, `${action}: GTK logs nothing about sizes`, said.join(' | '));
  };
  await step('none', 'None', 0);
  await step('low', 'Low', 60);
  await step('high', 'High', 120);
  await step('grow', 'High', 160);
  await step('back', 'Low', 60);
  await step('back', 'None', 0);
  await step('high', 'High', 120);
} catch (error) {
  failed++;
  console.log(`FAIL ${error instanceof Error ? error.message : error}`);
} finally {
  await stopAll();
  rmSync(work, { recursive: true, force: true });
}
console.log(failed === 0 ? 'interact-toasts: all passed' : `interact-toasts: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
