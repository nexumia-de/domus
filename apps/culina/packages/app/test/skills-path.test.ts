// The learning path: the stages hold every shipped technique once, and the path derives learned,
// practised and new, the progress of a stage and the next skill with its dishes. State is constructed.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type { DishEntry } from '../src/browse/entry';
import { skillPath } from '../src/skills/path';
import { STAGES, type Stage } from '../src/skills/stages';

test('every shipped technique is in exactly one stage, and a stage names only shipped ones', () => {
  const dir = join(import.meta.dirname, '..', '..', 'engine', 'data', 'techniques');
  const shipped = readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, ''))
    .sort();
  const staged = STAGES.flatMap((s) => s.techniques);
  expect([...staged].sort()).toEqual(shipped);
  expect(new Set(staged).size).toBe(staged.length);
});

const dish = (id: string, name: string, techniques: string[], time?: 'quick'): never =>
  ({
    entry: { key: `shipped:${id}`, id, name, href: `#/classic/${id}`, ...(time ? { time } : {}) },
    techniques: new Set(techniques),
  }) as never;

const stages: Stage[] = [
  { id: 'prep', techniques: ['cut', 'brine'] },
  { id: 'heat', techniques: ['sear', 'fry', 'gone'] },
];
const known = new Set(['cut', 'brine', 'sear', 'fry']);
const dishes = [
  dish('a', 'Steak', ['sear', 'cut']),
  dish('b', 'Burger', ['sear', 'fry'], 'quick'),
  dish('c', 'Cutlet', ['sear', 'fry']),
  dish('d', 'Salad', ['cut']),
  dish('e', 'Wings', ['sear']),
];

test('learned, practised in cooked dishes, or new; the stage counts both', () => {
  const path = skillPath(
    known,
    new Set(['brine']),
    dishes,
    new Set(['shipped:a', 'shipped:d']),
    stages,
  );
  const prep = path.stages[0];
  expect(prep?.skills.map((s) => [s.id, s.state, s.practised])).toEqual([
    ['cut', 'practised', 2],
    ['brine', 'learned', 0],
  ]);
  expect([prep?.done, prep?.total]).toEqual([2, 2]);
  // 'gone' is not a technique that exists: left out.
  expect(path.stages[1]?.skills.map((s) => s.id)).toEqual(['sear', 'fry']);
  expect(path.stages[1]?.done).toBe(1);
});

test('the next skill is the first one never practised, with quick and uncooked dishes first', () => {
  const path = skillPath(known, new Set(), dishes, new Set(['shipped:a']), stages);
  // cut and sear are practised by Steak; brine has no dish; fry is next.
  expect(path.next?.id).toBe('fry');
  expect(path.next?.dishes.map((d) => d.id)).toEqual(['b', 'c']);
});

test('when everything is practised the first not learned one is next; learned all: none', () => {
  const all = new Set(dishes.map((d) => (d as { entry: DishEntry }).entry.key));
  const practised = skillPath(known, new Set(), dishes, all, stages);
  expect(practised.next?.id).toBe('cut');
  expect(skillPath(known, known, dishes, all, stages).next).toBeUndefined();
});

test('at most three dishes are offered', () => {
  const many = ['1', '2', '3', '4'].map((i) => dish(i, `D${i}`, ['sear']));
  expect(
    skillPath(new Set(['sear']), new Set(), many, new Set(), stages).next?.dishes,
  ).toHaveLength(3);
});

test('a dish that may not be offered is never a dish to practise with, nor makes a skill next', () => {
  const offered = (e: DishEntry): boolean => e.id !== 'b';
  const path = skillPath(known, new Set(), dishes, new Set(['shipped:a']), stages, offered);
  expect(path.next?.id).toBe('fry');
  expect(path.next?.dishes.map((d) => d.id)).toEqual(['c']);
  const none = (): boolean => false;
  expect(skillPath(known, new Set(), dishes, new Set(), stages, none).next).toBeUndefined();
});
