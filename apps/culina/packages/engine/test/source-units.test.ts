import { describe, expect, test } from 'vitest';
import { UNIT_IDS, resolveSourceUnit } from '../src/index';
import table from '../data/source-units.json';

const relClose = (a: number, b: number): void =>
  expect(Math.abs(a - b) / Math.abs(b)).toBeLessThanOrEqual(1e-14);
const entries = table as Record<string, { kind: string; toBase: number; source: string }>;

describe('the source-unit table', () => {
  test('every entry has a kind, a positive size and a source', () => {
    for (const entry of Object.values(entries)) {
      expect(['mass', 'volume', 'count']).toContain(entry.kind);
      expect(entry.toBase).toBeGreaterThan(0);
      expect(entry.source.length).toBeGreaterThan(0);
    }
  });

  test('no id is also an id of the unit table, which would win', () => {
    for (const id of Object.keys(entries)) expect(UNIT_IDS).not.toContain(id);
  });

  test('the sizes equal the definitions of the 1816 ordinance', () => {
    const pfund = 467.71131; // the article's 467.711310 g
    expect(resolveSourceUnit('pr-pfund', {})).toEqual({ kind: 'mass', factor: pfund });
    relClose(resolveSourceUnit('pr-loth', {})?.factor ?? 0, pfund / 32);
    relClose(resolveSourceUnit('pr-quart', {})?.factor ?? 0, 64 * 17.89121); // 64 cubic inches
    expect(resolveSourceUnit('pr-quart', {})?.kind).toBe('volume');
  });
});
