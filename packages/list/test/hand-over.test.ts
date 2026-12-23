// `handOverEdit` and `undoHandOverEdit`: what a hand-over writes and what Undo takes back, on
// records given as the shared database would hand them, with lines as Mixtura writes them (a free
// name, no amount). What this does not prove: no store and no transaction run here; the apps' tests
// run both inside the host package's `localChange` (Culina's test/hand-over.test.ts, Mixtura's
// test/put-on-list.test.ts), with the orderings of docs/orderings.md.
import { describe, expect, it } from 'vitest';
import {
  handOverEdit,
  planAdd,
  undoHandOverEdit,
  type AddInput,
  type ListEdit,
  type StoredRecord,
} from '../src/index';

const deps = () => {
  let id = 0;
  return { newId: () => `n${++id}`, now: () => '2026-12-23T10:00:00.000Z' };
};
const from = (name: string, title: string, dish: string, amount?: string): AddInput => ({
  name,
  ...(amount === undefined ? {} : { amount }),
  origins: [{ kind: 'recipe', app: 'mixtura', title, dish }],
});
const negroni = (name: string): AddInput => from(name, 'Negroni', 'drink:negroni');
const after = (records: readonly StoredRecord[], edit: ListEdit): StoredRecord[] => {
  const byKey = new Map(records.map((r) => [r.key, r]));
  for (const { key, value } of edit.put ?? []) byKey.set(key, { key, updatedAt: 'x', value });
  for (const key of edit.remove ?? []) byKey.set(key, { key, updatedAt: 'x', deleted: true });
  return [...byKey.values()];
};
const outcomes = (r: ReturnType<typeof handOverEdit>) => r.outcome.lines.map((l) => l.outcome);

describe('handOverEdit', () => {
  it('two lines of one thing in one hand-over: the second counts as added with the first', () => {
    const done = handOverEdit([], [negroni('Gin'), negroni('gin')], deps());
    expect(outcomes(done)).toEqual(['added', 'added']);
    expect(done.edit.put).toHaveLength(1);
  });

  it('the same drink again writes nothing; another drink joins the entry with its origin', () => {
    const first = handOverEdit([], [negroni('Campari')], deps());
    const list = after([], first.edit);
    const again = handOverEdit(list, [negroni('Campari')], deps());
    expect(outcomes(again)).toEqual(['already']);
    expect(again.edit).toEqual({});
    const other = handOverEdit(list, [from('campari', 'Americano', 'drink:americano')], deps());
    expect(outcomes(other)).toEqual(['joined']);
    expect(other.edit.put).toHaveLength(1);
    expect(other.edit.put?.[0]?.key).toBe('n1');
    expect(other.edit.put?.[0]?.value['origins']).toHaveLength(2);
  });

  it('raises an entry a person typed as "sometime" and keeps its amount', () => {
    const typed = planAdd([], { name: 'gin', priority: 'sometime', amount: '1 l' }, deps());
    const list = [{ key: 'n1', updatedAt: 'x', value: typed?.put.value }];
    const done = handOverEdit(list, [negroni('Gin')], deps());
    expect(outcomes(done)).toEqual(['joined']);
    expect(done.edit.put?.[0]?.value).toMatchObject({ priority: 'soon', amount: '1 l' });
  });

  it('a category known for a free name is used, but not over the one the household gave it', () => {
    const cassis: AddInput = {
      ...negroni('Crème de cassis'),
      catalogue: { categoryId: 'alcohol' },
    };
    const first = handOverEdit([], [cassis], deps());
    expect(first.edit.put?.[0]?.value).toMatchObject({ categoryId: 'alcohol' });
    expect(first.edit.put?.[0]?.value).not.toHaveProperty('ingredientId');
    const bought = {
      ...first.edit.put?.[0]?.value,
      categoryId: 'pantry',
      bought: { at: '2026-12-22T10:00:00.000Z' },
    };
    const again = handOverEdit([{ key: 'old', updatedAt: 'x', value: bought }], [cassis], deps());
    expect(again.edit.put?.[0]?.value).toMatchObject({ categoryId: 'pantry' });
  });
});

describe('undoHandOverEdit', () => {
  it('removes what was added, puts a joined entry back, leaves one ticked since', () => {
    const typed = planAdd([], { name: 'Gin' }, { ...deps(), newId: () => 'typed' });
    const before = [{ key: 'typed', updatedAt: 'x', value: typed?.put.value }];
    const done = handOverEdit(before, ['Gin', 'Campari', 'Sweet Vermouth'].map(negroni), deps());
    const list = after(before, done.edit);
    const vermouth = list.find((r) => r.key === 'n3');
    const ticked = list.map((r) =>
      r === vermouth
        ? { ...r, value: { ...(r.value as object), bought: { at: '2026-12-23T11:00:00.000Z' } } }
        : r,
    );
    const undo = undoHandOverEdit(ticked, done.outcome.writes);
    expect(undo.outcome).toEqual({
      undone: ['typed', 'n2'],
      restored: ['typed'],
      kept: ['n3'],
      gone: [],
      bought: ['n3'],
    });
    expect(undo.edit.remove).toEqual(['n2']);
    expect(undo.edit.put).toEqual([{ key: 'typed', value: typed?.put.value }]);
  });
});
