// The classics asked a few at a time (`classicsFinder`, issue 298): the answers are those of one
// call of `classicsMakeable`, errors included, and the ingredient tree is read once however many
// classics and calls there are. Proves how often it is read, not how long that takes.
import { describe, expect, test } from 'vitest';
import { classicsFinder, classicsMakeable, rankCandidates } from '../src/index';
import type { Classic, ClassicsMakeableInput } from '../src/index';

const classic = (id: string, ...ingredients: string[]): Classic =>
  ({
    id,
    name: { en: id, de: id },
    persons: { value: 2 },
    country: 'IT',
    course: 'main',
    vegetarian: true,
    slots: ingredients.map((i) => ({ role: 'main', ref: { kind: 'ingredient', id: i } })),
  }) as unknown as Classic;

const CLASSICS = [
  classic('leek-pan', 'leek', 'butter'),
  classic('rice', 'rice'),
  classic('nothing', 'saffron'),
  classic('buttered-rice', 'rice', 'butter', 'saffron'),
];

type Input = Omit<ClassicsMakeableInput, 'classics'>;
/** The tree and a stock of leek and rice; `reads` counts how often the first ingredient is read. */
const counted = (): { input: Input; reads: () => number } => {
  let reads = 0;
  const first = {
    get id() {
      reads += 1;
      return 'leek';
    },
  };
  const input: Input = {
    ingredients: [first, { id: 'rice' }, { id: 'butter' }, { id: 'saffron' }],
    stock: ['leek', 'rice'].map((id) => ({ id: `s-${id}`, ref: { kind: 'ingredient', id } })),
    today: '2026-12-25',
    options: { maxMissing: 2 },
  };
  return { input, reads: () => reads };
};

describe('classics asked a few at a time', () => {
  test('the answers, ranked again, are those of one call', () => {
    const { input } = counted();
    const ask = classicsFinder(input);
    const parts = CLASSICS.flatMap((c) => {
      const found = ask([c]);
      if (!found.ok) throw new Error(found.error.code);
      return found.candidates;
    });
    const once = classicsMakeable({ ...input, classics: CLASSICS });
    expect(once).toEqual({ ok: true, candidates: rankCandidates(parts) });
    expect(parts.map((c) => c.id).sort()).toEqual(['buttered-rice', 'leek-pan', 'rice']);
  });

  test('the tree is read as often for four classics as for one, in one call or in four', () => {
    const one = counted();
    classicsMakeable({ ...one.input, classics: CLASSICS.slice(0, 1) });
    expect(one.reads()).toBeGreaterThan(0);

    const all = counted();
    classicsMakeable({ ...all.input, classics: CLASSICS });
    expect(all.reads()).toBe(one.reads());

    const apart = counted();
    const ask = classicsFinder(apart.input);
    for (const c of CLASSICS) ask([c]);
    expect(apart.reads()).toBe(one.reads());
  });

  test('an error of the tree names the classic asked, on every call; without a classic there is none', () => {
    const { input } = counted();
    const ask = classicsFinder({ ...input, today: 'never' });
    expect(ask([])).toEqual({ ok: true, candidates: [] });
    for (const c of CLASSICS.slice(0, 2)) {
      const error = { code: 'invalid-date', classic: c.id, error: { code: 'invalid-date' } };
      expect(ask([c])).toEqual({ ok: false, error });
      expect(classicsMakeable({ ...input, today: 'never', classics: [c] })).toEqual({
        ok: false,
        error,
      });
    }
  });
});
