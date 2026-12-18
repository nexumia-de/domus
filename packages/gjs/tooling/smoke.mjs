// The smoke check of a native app: bundles src/smoke.ts of this package and runs it in
// GJS against a fake GitHub on localhost. Needs `gjs` and the libsoup typelib
// (docs/index.md). An app calls it with the name of the collection it keeps in a space.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MAIN, startFakeGithub } from '@nexumia-de/hospes/testing/fake-github';
import { bundle } from './build.mjs';

// The smoke run takes a few seconds; a GJS that hangs is stopped after this long, so the
// job names the hang instead of running into the job's own timeout (issue 131).
const TIMEOUT_MS = 120_000;

/**
 * @param {{ collection: string, timeoutMs?: number }} options
 * @returns {Promise<number>} the exit status
 */
export async function runSmoke({ collection, timeoutMs = TIMEOUT_MS }) {
  const work = mkdtempSync(join(tmpdir(), 'gjs-smoke-'));
  const fake = await startFakeGithub();
  let status;
  try {
    const script = await bundle(
      join(import.meta.dirname, '..', 'src', 'smoke.ts'),
      join(work, 'smoke.js'),
    );
    // Not spawnSync: the fake storage answers from this process while GJS runs.
    const gjs = spawn('gjs', ['-m', script], {
      stdio: 'inherit',
      env: {
        ...process.env,
        SMOKE_GITHUB_API: fake.origin,
        SMOKE_TOKEN: MAIN,
        SMOKE_DIR: work,
        SMOKE_COLLECTION: collection,
      },
    });
    const timer = setTimeout(() => {
      console.log(`FAIL the GJS smoke run did not end within ${timeoutMs / 1000} s; stopped`);
      gjs.kill('SIGKILL');
    }, timeoutMs);
    status = await new Promise((done) => {
      gjs.on('error', () => done(1));
      gjs.on('exit', (code) => done(code ?? 1));
    });
    clearTimeout(timer);
    const file = [...fake.files.values()][0];
    const sealed = file ? Buffer.from(file.content, 'base64').toString('utf8') : '';
    const clear = sealed.includes('Äpfel') || sealed === '';
    console.log(
      `${clear ? 'FAIL' : 'ok  '} the storage holds a sealed file without the record's text`,
    );
    const others = fake.log.filter((r) => r.token !== undefined && r.token !== MAIN).length;
    console.log(`ok   ${fake.log.length} requests reached the fake, ${others} with another token`);
    if (clear) status = 1;
    // The files hold the secret: nobody but the user may read them.
    const spaces = join(work, 'a', 'spaces.json');
    const mode = existsSync(spaces) ? statSync(spaces).mode & 0o777 : 0;
    console.log(
      `${mode === 0o600 ? 'ok  ' : 'FAIL'} the spaces file is private (${mode.toString(8)})`,
    );
    if (mode !== 0o600) status = 1;
  } finally {
    await fake.close();
    rmSync(work, { recursive: true, force: true });
  }
  return status ?? 1;
}
