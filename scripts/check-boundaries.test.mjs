import assert from 'node:assert/strict';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { problem, purePartOf } from './check-boundaries.mjs';

const root = resolve(import.meta.dirname, '..');
const scopes = ['culina', 'domus', 'emptio', 'mixtura'].map((scope) => ({
  part: `apps/${scope}`,
  scope,
}));
const why = (file, spec) => problem(join(root, file), spec, scopes);

const hostPackages = [
  '@nexumia-de/hospes',
  '@nexumia-de/hospes/frame',
  '@nexumia-de/gjs',
  '@nexumia-de/gjs/language',
];

test('the source of an engine or a pure shared package imports no host package', () => {
  for (const pure of [
    'apps/culina/packages/engine',
    'apps/emptio/packages/engine',
    'apps/mixtura/packages/engine',
    'packages/list',
    'packages/model',
  ]) {
    assert.equal(purePartOf(join(root, pure, 'src/deep/probe.ts')), pure);
    for (const spec of hostPackages) {
      const expected = `is pure and imports the host package ${spec}`;
      assert.equal(why(`${pure}/src/probe.ts`, spec), expected);
      assert.equal(why(`${pure}/src/deep/probe.ts`, spec), expected);
      assert.equal(why(`${pure}/test/probe.test.ts`, spec), null);
    }
  }
});

test("an app's other packages may import the host packages", () => {
  for (const file of [
    'apps/emptio/packages/app/src/probe.ts',
    'apps/emptio/packages/linux/src/probe.ts',
    'apps/domus/src/probe.ts',
  ]) {
    assert.equal(purePartOf(join(root, file)), null);
    for (const spec of hostPackages) assert.equal(why(file, spec), null);
  }
});

test('an engine imports the pure packages and its own files', () => {
  const file = 'apps/emptio/packages/engine/src/probe.ts';
  for (const spec of ['@nexumia-de/materia', '@nexumia-de/list', './suggest.ts', '../data/x.ts']) {
    assert.equal(why(file, spec), null);
  }
});

test('the source of an engine does not leave the engine by a relative path', () => {
  assert.equal(
    why('apps/emptio/packages/engine/src/probe.ts', '../../app/src/x.ts'),
    'is pure and leaves apps/emptio/packages/engine by a relative path',
  );
  assert.equal(why('apps/emptio/packages/engine/test/x.test.ts', '../../app/src/x.ts'), null);
});

test('the source of an engine names no other package of its own app', () => {
  const file = 'apps/emptio/packages/engine/src/probe.ts';
  for (const spec of ['@emptio/app', '@emptio/linux', '@emptio/linux/src/x.ts']) {
    assert.equal(why(file, spec), `is pure and imports ${spec} of its own app`);
    assert.equal(why('apps/emptio/packages/engine/test/x.test.ts', spec), null);
    assert.equal(why('apps/emptio/packages/linux/src/probe.ts', spec), null);
  }
  assert.equal(why(file, '@emptio/engine'), null);
});

test('the parts stay apart', () => {
  const file = 'apps/emptio/packages/app/src/probe.ts';
  assert.equal(why(file, '@culina/engine'), 'imports apps/culina');
  assert.equal(why(file, '@emptio/engine'), null);
  assert.equal(
    why(file, '../../../../culina/packages/app/src/x.ts'),
    'leaves apps/emptio by a relative path',
  );
  assert.equal(why('packages/host/src/probe.ts', '@emptio/app'), 'imports apps/emptio');
});
