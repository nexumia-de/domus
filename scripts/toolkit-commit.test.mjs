import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';

const script = join(import.meta.dirname, 'toolkit-commit.sh');
const dir = mkdtempSync(join(tmpdir(), 'domus-toolkit-'));
after(() => rmSync(dir, { recursive: true, force: true }));

const use = (ref) =>
  `    uses: nexumia-de/phosh-toolkit/.github/workflows/release.yml@${ref} # v1\n`;
function run(...refs) {
  const file = join(dir, 'release.yml');
  writeFileSync(file, refs.map(use).join(''));
  return spawnSync('bash', [script, file], { encoding: 'utf8' });
}

test('the release workflow of this repository pins one commit', () => {
  const result = spawnSync('bash', [script], { encoding: 'utf8' });
  assert.match(result.stdout, /^[0-9a-f]{40}\n$/, result.stderr);
});

test('a tag, no pin and two different pins fail', () => {
  assert.equal(run('a'.repeat(40), 'a'.repeat(40)).status, 0);
  const sha = 'a'.repeat(40);
  for (const refs of [['v1.0.0'], [], [sha, 'b'.repeat(40)], [sha, 'main'], [sha, 'v1.0.0']]) {
    assert.equal(run(...refs).status, 1);
  }
});
