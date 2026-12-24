// Runs src/become-check.ts in GJS and reads its log: "What it can become" for many pans, none of
// whose turns GJS may drop. A run that stops for good (what a dropped turn does) is ended after a
// while and fails. Called by smoke.mjs.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bundle } from '@nexumia-de/gjs/tooling/build';
import { shippedData } from '../build.mjs';

const TIMEOUT_MS = 90_000;

/** @returns {Promise<number>} the exit status */
export async function becomeCheck() {
  const work = mkdtempSync(join(tmpdir(), 'culina-become-'));
  try {
    const entry = join(import.meta.dirname, '..', 'src', 'become-check.ts');
    const script = await bundle(entry, join(work, 'become-check.js'), await shippedData());
    const run = spawnSync('gjs', ['-m', script], { encoding: 'utf8', timeout: TIMEOUT_MS });
    process.stdout.write(run.stdout ?? '');
    const dropped = (run.stderr ?? '').split('during garbage collection').length - 1;
    const good = run.status === 0 && dropped === 0;
    console.log(`${dropped === 0 ? 'ok  ' : 'FAIL'} GJS dropped ${dropped} callbacks meanwhile`);
    if (!good) console.log(`FAIL What it can become in GJS: ${(run.stderr ?? '').slice(0, 800)}`);
    return good ? 0 : 1;
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
