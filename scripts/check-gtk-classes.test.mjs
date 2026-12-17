import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findDeprecated } from './check-gtk-classes.mjs';

test('finds a deprecated class in a class list and in add_css_class', () => {
  const text = "css_classes: ['dim-label', 'caption'],\nline.add_css_class(\"dim-label\");";
  assert.deepEqual(findDeprecated(text), [
    { line: 1, name: 'dim-label' },
    { line: 2, name: 'dim-label' },
  ]);
});

test('passes the replacement and words that only contain the name', () => {
  assert.deepEqual(
    findDeprecated("css_classes: ['dimmed'],\n// a dim-label is gone\n'dim-labels'"),
    [],
  );
});
