// Issue 139: a prefill ("Make it a dish", "Save as dish", a ratio's "Make a recipe") replaces the
// kept draft of a new record; the editor offers that draft back with Undo when it holds anything.
// What is tested here is only which draft counts as unfinished; the toast, the Undo and the
// draft put back are proved in a browser (e2e/dish-swap.mjs, random pick).
import { expect, test } from 'vitest';
import { newComponentForm } from '../src/editor/component-form';
import { newDishForm } from '../src/editor/dish-form';
import { dishFormFromPick, unfinishedDraft } from '../src/editor/prefill';

test('no kept draft and an untouched new dish are nothing to offer back', () => {
  expect(unfinishedDraft(undefined, newDishForm)).toBeUndefined();
  expect(unfinishedDraft(newDishForm('d-1'), newDishForm)).toBeUndefined();
  // The same empty form with its keys in another order (as a store may give them back).
  const reordered = Object.fromEntries(Object.entries(newDishForm('d-1')).reverse());
  expect(unfinishedDraft(reordered as ReturnType<typeof newDishForm>, newDishForm)).toBeUndefined();
  expect(unfinishedDraft(newComponentForm('c-1'), newComponentForm)).toBeUndefined();
});

test('a new dish with a name, a slot or other portions is unfinished and offered back', () => {
  const named = { ...newDishForm('d-1'), name: 'Half done' };
  expect(unfinishedDraft(named, newDishForm)).toBe(named);
  const slotted = dishFormFromPick(
    { slots: [{ role: 'main', ref: { kind: 'component', id: 'c-1' } }] },
    'd-2',
  );
  expect(unfinishedDraft(slotted, newDishForm)).toBe(slotted);
  const portions = { ...newDishForm('d-3'), portions: '4' };
  expect(unfinishedDraft(portions, newDishForm)).toBe(portions);
});

test('a new component with a name is unfinished and offered back', () => {
  const named = { ...newComponentForm('c-1'), name: 'Half written' };
  expect(unfinishedDraft(named, newComponentForm)).toBe(named);
});
