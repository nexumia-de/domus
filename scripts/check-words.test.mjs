// Tests of scripts/check-words.mjs: which string literals it reads and in which language.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findWords } from './check-words.mjs';

const banned = {
  en: [{ phrase: 'at hand', use: 'in stock' }],
  de: [
    { phrase: 'Space', use: 'Raum' },
    { phrase: 'Spaces', use: 'Raum' },
  ],
};
const phrases = (path, text) => findWords(path, text, banned).map((f) => `${f.line}:${f.phrase}`);

test('a plain string and a template literal are read', () => {
  assert.deepEqual(
    phrases('src/strings.ts', "const s = {\n  a: 'Bottles at hand',\n  b: `${n} at hand`,\n};"),
    ['2:at hand', '3:at hand'],
  );
});

test('keys, code names and comments are not read', () => {
  const text =
    "// at hand\nconst s = {\n  'at hand': 'In stock',\n  b: `${atHand(n)} in stock`,\n};";
  assert.deepEqual(phrases('src/strings.ts', text), []);
});

test('the strings of a ternary inside ${…} are read: German plurals live there', () => {
  const text = "export const textsDe = {\n  n: (n) => `${n} ${n === 1 ? 'Space' : 'Spaces'}`,\n};";
  assert.deepEqual(phrases('src/texts.ts', text), ['2:Space', '2:Spaces']);
});

test('a template literal nested in ${…} is read and the strings after it stay in step', () => {
  const text = [
    'const s = {',
    "  a: (t) => `Recipe${t === '' ? '' : ` (${t}, at hand)`}`,",
    "  b: 'Bottles at hand',",
    '  c: `x`,',
    '};',
  ].join('\n');
  assert.deepEqual(phrases('src/strings.ts', text), ['2:at hand', '3:at hand']);
});

test('German comes from the path or a const ending in De', () => {
  assert.deepEqual(phrases('src/de/strings.ts', "const s = { a: 'Ein Space' };"), ['1:Space']);
  assert.deepEqual(phrases('src/strings-de.ts', "const s = { a: 'Ein Space' };"), ['1:Space']);
  assert.deepEqual(phrases('src/strings.ts', "const s = { a: 'Ein Space' };"), []);
});
