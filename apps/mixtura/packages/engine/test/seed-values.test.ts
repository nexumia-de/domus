// Mixtura's own property values for converted ingredients (data/mixtura/values.json):
// each names an existing ingredient that had no such value, carries its evidence and
// source, a read value is the one of the checked classics, and applying them sets the
// value, its source and, for an assumption, `assumed`.
import { describe, expect, test } from 'vitest';
import { applyValues } from '../../app/seed-values.mjs';
import { resolveProperty, type Ingredient } from '../src/index';
import { curated, engineRoot, read, seed, seedTree } from './seed-data';

interface Value {
  id: string;
  property: 'acid';
  value: number;
  evidence: { status: string; source: { name: string; licence: string; note?: string } };
}
const { values } = read<{ values: Value[] }>(`${engineRoot}data/mixtura/values.json`);
const base = seed.ingredients.ingredients;
const applied = applyValues(base, values) as Ingredient[];
const tree = seedTree(applied);

describe('own values', () => {
  test.each(values)('$id $property: a new value with evidence and source', (v) => {
    const before = base.find((i) => i.id === v.id);
    expect(before).toBeDefined();
    expect(before?.[v.property]).toBeUndefined();
    expect(v.evidence.status).toMatch(/^(assumption, unverified|verified|secondary)$/);
    expect(v.evidence.source.name.length).toBeGreaterThan(5);
    expect(v.evidence.source.note?.length).toBeGreaterThan(20);
  });

  test('a read value is the value of the checked classics', () => {
    for (const v of values.filter((x) => !x.evidence.status.startsWith('assumption'))) {
      expect(v.value, v.id).toBe(curated.classics[v.id][v.property]);
    }
  });

  test('applied: the value, its own source and, for an assumption, assumed', () => {
    const lime = applied.find((i) => i.id === 'lime-juice');
    expect(lime?.acid).toBe(4.58);
    expect(lime?.valueSources?.acid?.name).toMatch(/^Penniston/);
    expect(lime?.source?.name).toBe('Bar Assistant public data');
    expect(lime?.assumed ?? []).not.toContain('acid');
    const pineapple = applied.find((i) => i.id === 'pineapple-juice');
    expect(pineapple?.acid).toBe(0.57);
    expect(pineapple?.valueSources?.acid?.name).toMatch(/^Yusufali/);
    expect(pineapple?.assumed ?? []).not.toContain('acid');
    const spirits = applied.find((i) => i.id === 'spirits');
    expect(spirits?.acid).toBe(0);
    expect(spirits?.assumed).toEqual(['acid', 'role']);
    expect(spirits?.valueSources?.acid?.name).toBe('Mixtura');
  });

  test('a value given twice for one ingredient is refused, not overwritten', () => {
    expect(() => applyValues(base, [...values, { ...(values[0] as Value), value: 0 }])).toThrow(
      /twice/,
    );
  });

  test('the inputs are untouched and nothing else changes', () => {
    expect(base.find((i) => i.id === 'lime-juice')?.acid).toBeUndefined();
    const ids = new Set(values.map((v) => v.id));
    for (const i of applied) if (!ids.has(i.id)) expect(i).toBe(base.find((b) => b.id === i.id));
  });

  test('a Daiquiri has an acid value on every line; a liqueur still has none', () => {
    for (const id of ['light-rum', 'lime-juice', 'simple-syrup', 'blood-orange-juice'])
      expect(resolveProperty(tree, id, 'acid').value, id).toBeTypeOf('number');
    expect(resolveProperty(tree, 'cointreau', 'acid').value).toBeUndefined();
  });
});
