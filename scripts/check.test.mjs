// scripts/check.sh in an empty project with stand-ins for npm and npx that
// only write down their arguments: which steps it runs, when it installs,
// and that the parts it knows are those of package.json and ci.yml. No real
// install and no real check runs here.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

const repository = join(import.meta.dirname, '..');
const parts = ['root', 'model', 'host', 'list', 'gjs', 'mixtura', 'culina', 'emptio', 'domus'];
const installed = 'node_modules/.package-lock.json';
const built = 'packages/model/dist/index.d.ts';
const source = 'packages/model/src/index.ts';

let dir;

/** Writes a file of the project; `age` is how many seconds old it is. */
function put(name, text, age = 0) {
  const path = join(dir, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  const time = Date.now() / 1000 - age;
  utimesSync(path, time, time);
}

/** Runs check.sh and returns its exit code, output and the npm and npx calls. */
function check(args, env = {}) {
  const log = join(dir, 'calls.txt');
  rmSync(log, { force: true });
  const { PLAYWRIGHT_CHROMIUM_PATH: _path, PLAYWRIGHT_BROWSERS_PATH: _own, ...rest } = process.env;
  const run = spawnSync(join(dir, 'scripts/check.sh'), args, {
    encoding: 'utf8',
    env: { ...rest, PATH: `${join(dir, 'bin')}${delimiter}${process.env.PATH}`, ...env },
  });
  const calls = existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n') : [];
  return { code: run.status, out: run.stdout, err: run.stderr, calls };
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'domus-check-'));
  mkdirSync(join(dir, 'scripts'));
  cpSync(join(repository, 'scripts/check.sh'), join(dir, 'scripts/check.sh'));
  for (const name of ['npm', 'npx']) {
    put(
      `bin/${name}`,
      `#!/bin/sh\necho "${name} $*" >> '${dir}/calls.txt'\n[ "$*" != "\${FAIL:-}" ]\n`,
    );
    chmodSync(join(dir, 'bin', name), 0o755);
  }
  // An installed and built project.
  put('package-lock.json', '{}', 300);
  put(installed, '{}', 200);
  put('packages/model/build.mjs', '', 300);
  put(source, '', 300);
  utimesSync(join(dir, 'packages/model/src'), 1, 1);
  put(built, '', 100);
  put(
    'node_modules/playwright/index.js',
    "exports.chromium = { executablePath: () => '/nowhere/chromium' };",
  );
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

test('without a part runs the root checks and every part', () => {
  const { code, out, calls } = check([]);
  assert.equal(code, 0);
  assert.deepEqual(
    calls,
    parts.map((part) => `npm run check:${part}`),
  );
  assert.match(out, /check: passed\.\n$/);
});

test('a part runs its own check only', () => {
  for (const part of parts) {
    assert.deepEqual(check([part]).calls, [`npm run check:${part}`]);
  }
});

test('stops at the first failure', () => {
  const { code, out, calls } = check([], { FAIL: 'run check:model' });
  assert.equal(code, 1);
  assert.deepEqual(calls, ['npm run check:root', 'npm run check:model']);
  assert.doesNotMatch(out, /passed/);
});

test('installs when node_modules is missing or older than the lock file', () => {
  rmSync(join(dir, installed));
  assert.deepEqual(check(['list']).calls, ['npm ci', 'npm run check:list']);
  put(installed, '{}', 400);
  assert.deepEqual(check(['list']).calls, ['npm ci', 'npm run check:list']);
});

test('a failed install runs no check', () => {
  rmSync(join(dir, installed));
  const { code, calls } = check(['list'], { FAIL: 'ci' });
  assert.equal(code, 1);
  assert.deepEqual(calls, ['npm ci']);
});

test('builds the model when its build is missing or older than its source', () => {
  const expected = ['npm run build -w @nexumia-de/materia', 'npm run check:culina'];
  put(source, '', 50);
  assert.deepEqual(check(['culina']).calls, expected);
  put(source, '', 300);
  rmSync(join(dir, built));
  assert.deepEqual(check(['culina']).calls, expected);
});

test('a failed build of the model is not taken for a build by the next run', () => {
  const build = 'run build -w @nexumia-de/materia';
  put(source, '', 50);
  // The real build writes its declarations before it fails on a type error.
  const npm = join(dir, 'bin/npm');
  writeFileSync(npm, `${readFileSync(npm, 'utf8').replace('\n', `\n: > '${join(dir, built)}'\n`)}`);
  for (let run = 0; run < 2; run += 1) {
    const { code, out, calls } = check(['list'], { FAIL: build });
    assert.equal(code, 1);
    assert.deepEqual(calls, [`npm ${build}`]);
    assert.doesNotMatch(out, /passed/);
  }
});

test('browser checks take the arguments and install Chromium when there is none', () => {
  const install = 'npx playwright install --with-deps chromium';
  assert.deepEqual(check(['mixtura', 'e2e', '--shard=1/3']).calls, [
    install,
    'npm run build -w mixtura',
    'npm run e2e -w @mixtura/app -- --shard=1/3',
  ]);
  assert.deepEqual(check(['site']).calls, [install, 'npm run e2e:site']);
  assert.deepEqual(
    check(['mixtura', 'e2e:slow'], { PLAYWRIGHT_CHROMIUM_PATH: '/some/chromium' }).calls,
    ['npm run build -w mixtura', 'npm run e2e:slow -w @mixtura/app --'],
  );
  put('browsers/chromium', '');
  chmodSync(join(dir, 'browsers/chromium'), 0o755);
  assert.deepEqual(
    check(['culina', 'e2e'], { PLAYWRIGHT_BROWSERS_PATH: join(dir, 'browsers') }).calls,
    ['npm run e2e -w @culina/app --'],
  );
});

test('an unknown part, step or argument runs nothing', () => {
  for (const args of [
    ['drinks'],
    ['host', 'e2e'],
    ['culina', 'e2e:slow'],
    ['host', 'check', '-t'],
  ]) {
    const { code, err, calls } = check(args);
    assert.equal(code, 2, args.join(' '));
    assert.match(err, /^Usage: scripts\/check\.sh/);
    assert.deepEqual(calls, []);
  }
});

test('package.json and ci.yml have the same parts', () => {
  const { scripts } = JSON.parse(readFileSync(join(repository, 'package.json'), 'utf8'));
  const names = Object.keys(scripts).filter((name) => name.startsWith('check:'));
  assert.deepEqual(
    names,
    parts.map((part) => `check:${part}`),
  );
  const workflow = readFileSync(join(repository, '.github/workflows/ci.yml'), 'utf8');
  const jobs = [...workflow.matchAll(/run: scripts\/check\.sh (\w+)$/gm)].map((match) => match[1]);
  assert.deepEqual(jobs.sort(), [...parts, 'site'].sort());
});
