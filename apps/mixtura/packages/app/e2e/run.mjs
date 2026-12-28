// Runs the browser scripts one after another and stops at the first that
// fails: `npm run e2e` (every script) and `npm run e2e:slow` (the
// slow-device pass, docs/development.md). Each script serves the built
// app on its own port and uses its own browser profile, so they share
// nothing; CI splits them over several jobs with --shard
// (.github/workflows/ci.yml, jobs mixtura-e2e and mixtura-e2e-slow).
//
//   node e2e/run.mjs [--slow] [--shard=I/N]
//
// --shard=I/N runs every Nth script starting with the Ith (1 ≤ I ≤ N).
import { spawnSync } from 'node:child_process';

const PHONE = ['360', '720'];
const DESKTOP = ['1200', '800'];
const BOTH = [PHONE, DESKTOP];
// A script without sizes picks its own.
const OWN = [[]];

/** Every script with the sizes it runs at, in the order of the run. */
const SCRIPTS = [
  ['walk', BOTH],
  ['about', BOTH],
  ['store', BOTH],
  ['exchange', BOTH],
  ['share', BOTH],
  ['browse', BOTH],
  ['list-keys', BOTH],
  ['stock', BOTH],
  ['frame', BOTH],
  ['spaces', BOTH],
  ['swap', BOTH],
  ['editor', BOTH],
  ['versions', BOTH],
  ['tasting', BOTH],
  ['late-answer', BOTH],
  ['spec-stock', BOTH],
  ['shopping-list', BOTH],
  ['shelf-variants', BOTH],
  ['substitutes', BOTH],
  ['save-interrupt', BOTH],
  ['alcohol', BOTH],
  ['german', BOTH],
  ['a11y', BOTH],
  ['reflow', OWN],
  ['template-page', OWN],
  ['breakpoint', OWN],
  ['subpath', OWN],
  ['no-sw', OWN],
  ['index-redirect', [PHONE]],
  ['update', OWN],
  ['two-tabs', OWN],
  ['csp', BOTH],
];

/** The slow-device pass: these scripts at both sizes, CPU slowed 4 times, frames delayed by 100 ms. */
const SLOW = [
  'walk',
  'frame',
  'store',
  'exchange',
  'share',
  'browse',
  'list-keys',
  'stock',
  'spaces',
  'swap',
  'editor',
  'versions',
  'tasting',
  'late-answer',
  'spec-stock',
  'shopping-list',
  'shelf-variants',
  'substitutes',
  'save-interrupt',
  'alcohol',
  'breakpoint',
];
const SLOW_FLAGS = ['--throttle=4', '--slow-frames=100'];

const flags = process.argv.slice(2);
const slow = flags.includes('--slow');
const shardFlag = flags.find((flag) => flag.startsWith('--shard='));
const shard = shardFlag ? shardFlag.slice('--shard='.length).split('/').map(Number) : [1, 1];
const [index, count] = shard;
const known = flags.every((flag) => flag === '--slow' || flag === shardFlag);
if (
  !known ||
  shard.length !== 2 ||
  !Number.isInteger(index) ||
  !Number.isInteger(count) ||
  index < 1 ||
  index > count
) {
  console.error('usage: node e2e/run.mjs [--slow] [--shard=I/N]');
  process.exit(2);
}

const runs = slow
  ? SLOW.flatMap((name) => BOTH.map((size) => [name, ...size, ...SLOW_FLAGS]))
  : SCRIPTS.flatMap(([name, sizes]) => sizes.map((size) => [name, ...size]));

for (const [name, ...args] of runs.filter((_, at) => at % count === index - 1)) {
  console.log(`--- ${name} ${args.join(' ')}`);
  const { status } = spawnSync(process.execPath, [`e2e/${name}.mjs`, ...args], {
    stdio: 'inherit',
  });
  if (status !== 0) process.exit(1);
}
