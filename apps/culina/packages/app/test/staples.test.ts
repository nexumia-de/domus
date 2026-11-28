// The staples list (src/stock/staples.ts): every id is a catalogue entry and none is listed twice,
// the first visit starts from the whole list and a later one from what was set up, and a staple
// counts as there in the finder while an unticked one does not (a control). Not proved here: the
// screen and the writes (e2e/staples.mjs).
import { expect, test } from 'vitest';
import { find } from '../src/cook/finder';
import { CLASSICS } from '../src/classics';
import { initialStaples, listedStaples, STAPLES, stapleIds } from '../src/stock/staples';
import { byId, sourceOf } from './everyday-stock.helpers';

const TODAY = '2026-11-28';
const ids = STAPLES.map((s) => s.id);
const stockOf = (picked: readonly string[]) =>
  picked.map((id) => ({ id, ref: { kind: 'ingredient' as const, id }, always: true as const }));

test('the staples are between 25 and 40 catalogue ingredients, none twice', () => {
  expect(ids.length).toBeGreaterThanOrEqual(25);
  expect(ids.length).toBeLessThanOrEqual(40);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(byId.has(id), id).toBe(true);
  expect(ids).toEqual(expect.arrayContaining(['fdc-173468', 'fdc-170931']));
});

test('a first visit starts from the whole list, a later one from what was set up', () => {
  expect(initialStaples([])).toEqual(ids);
  const set = stockOf(['fdc-173468', 'fdc-169640']);
  expect(initialStaples(set)).toEqual(['fdc-173468', 'fdc-169640']);
  expect(listedStaples(set)).toEqual(ids);
  const own = stockOf(['own-1']);
  expect(listedStaples(own)).toEqual([...ids, 'own-1']);
  const dated = { id: 'x', ref: { kind: 'ingredient' as const, id: 'fdc-170000' } };
  expect(stapleIds([dated, ...set])).toEqual(['fdc-173468', 'fdc-169640']);
});

test('a staple counts as there in the finder, an unticked one does not', () => {
  const shipped = { classics: CLASSICS, catalogue: byId, lang: 'de' as const };
  const lacksSalt = (staples: readonly string[]): number => {
    const found = find(sourceOf([], staples), TODAY, { lacking: 99 }, { shipped });
    if (!found.ok) throw new Error('finder');
    return found.dishes
      .flatMap((c) => c.lines)
      .filter((l) => l.ref?.id === 'fdc-173468' && (l.status === 'missing' || l.status === 'short'))
      .length;
  };
  const without = ids.filter((id) => id !== 'fdc-173468');
  expect(lacksSalt(without)).toBeGreaterThan(0);
  expect(lacksSalt(ids)).toBe(0);
});
