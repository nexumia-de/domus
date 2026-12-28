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

  it('a shared entry says which amount is whose: each recipe’s origin keeps its own', () => {
    const fizz = (amount?: string): AddInput => from('Lemons', 'Gin Fizz', 'drink:fizz', amount);
    const sour = from('Lemons', 'Whiskey Sour', 'drink:sour', ' 3 pcs ');
    const first = after([], handOverEdit([], [fizz('2 pcs')], deps()).edit);
    const joined = handOverEdit(first, [sour], deps());
    const list = after(first, joined.edit);
    expect(joined.edit.put?.[0]?.value).toMatchObject({
      amount: '2 pcs + 3 pcs',
      origins: [
        { dish: 'drink:fizz', amount: '2 pcs' },
        { dish: 'drink:sour', amount: '3 pcs' },
      ],
    });
    const again = handOverEdit(list, [fizz('4 pcs'), sour], deps());
    expect(again.edit).toEqual({});
    expect(again.outcome.lines).toMatchObject([
      { outcome: 'already', listed: '2 pcs + 3 pcs', asked: '4 pcs', handed: '2 pcs' },
      { outcome: 'already', listed: '2 pcs + 3 pcs', asked: '3 pcs', handed: '3 pcs' },
    ]);
  });

  it('two lines of one recipe on one entry: its amount is both', () => {
    const lines = [from('Gin', 'A', 'drink:a', '40 ml'), from('gin', 'A', 'drink:a', '1 dash')];
    const value = handOverEdit([], lines, deps()).edit.put?.[0]?.value;
    expect(value).toMatchObject({
      amount: '40 ml + 1 dash',
      origins: [{ amount: '40 ml + 1 dash' }],
    });
  });

  it('an entry written before the origin kept an amount, or with a wrong one, is still found', () => {
    const stored = handOverEdit([], [from('Gin', 'A', 'drink:a', '40 ml')], deps()).edit.put?.[0];
    for (const amount of [undefined, 7, '']) {
      const origins = [{ kind: 'recipe', app: 'mixtura', title: 'A', dish: 'drink:a', amount }];
      const old = [{ key: 'n1', updatedAt: 'x', value: { ...stored?.value, origins } }];
      const again = handOverEdit(old, [from('Gin', 'A', 'drink:a', '40 ml')], deps());
      expect(again.edit).toEqual({});
      expect(again.outcome.lines).toEqual([
        { name: 'Gin', outcome: 'already', id: 'n1', listed: '40 ml', asked: '40 ml' },
      ]);
    }
  });

  it('a line without an amount leaves none in its origin', () => {
    const value = handOverEdit([], [negroni('Gin')], deps()).edit.put?.[0]?.value;
    expect((value?.['origins'] as object[])[0]).not.toHaveProperty('amount');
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
