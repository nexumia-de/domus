// Runs src/become-check.ts in GJS and reads its log: "What it can become" for many pans, none of
// whose turns GJS may drop. A run that stops for good (what a dropped turn does) is ended after a
// while and fails. Called by smoke.mjs.
// When a collection begins differs from run to run: without the call of `gc` in src/ui/idle.ts 5 of 9
// single runs failed, with it none of 6 (GJS 1.80, 2026-12-25, with the turns after the pans;
// GJS 1.81.90 and later drop nothing). So it runs three times, at the same time.
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from '@nexumia-de/gjs/tooling/build';
import { shippedData } from '../build.mjs';

const TIMEOUT_MS = 90_000;
const RUNS = 3;

/** One run in GJS. @returns {Promise<{ good: boolean, stdout: string, stderr: string }>} */
const runOnce = (script) =>
  new Promise((done) => {
    execFile('gjs', ['-m', script], { timeout: TIMEOUT_MS }, (error, stdout, stderr) =>
      done({ good: error === null, stdout, stderr: stderr || (error?.message ?? '') }),
    );
  });

/** @returns {Promise<number>} the exit status */
export async function becomeCheck() {
  const work = mkdtempSync(join(tmpdir(), 'culina-become-'));
  try {
    const entry = join(import.meta.dirname, '..', 'src', 'become-check.ts');
    const script = await bundle(entry, join(work, 'become-check.js'), await shippedData());
    const runs = await Promise.all(Array.from({ length: RUNS }, () => runOnce(script)));
    let failed = 0;
    for (const { good, stdout, stderr } of runs) {
      process.stdout.write(stdout);
      const dropped = stderr.split('during garbage collection').length - 1;
      console.log(`${dropped === 0 ? 'ok  ' : 'FAIL'} GJS dropped ${dropped} callbacks meanwhile`);
      if (good && dropped === 0) continue;
      failed += 1;
      console.log(`FAIL What it can become in GJS: ${stderr.slice(0, 800)}`);
    }
    return failed === 0 ? 0 : 1;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
