// Runs every vector in vectors/taste against the engine (docs/vectors.md): the effects of an
// ingredient, what a pan covers and misses, what a pan may still need, and measured tastes in place of judged
// ones. The tables are invented: the shipped tables are checked in the app
// (test/taste-effects.test.ts, test/taste-measured.test.ts).
import { describe, expect, test } from 'vitest';
import { needHints, panEffects, tasteOf, withMeasured } from '../src/index';
import type { NeedCandidate, NeedEffect, TasteEntry, TasteMeans } from '../src/index';
import { loadVectors } from './vector-files';

describe('taste vectors', () => {
  for (const vector of loadVectors('taste')) {
    test(vector.id, () => {
      const i = vector.inputs;
      const table = new Map(Object.entries(i.table as Record<string, TasteEntry>));
      const parents = (i.parents ?? {}) as Record<string, string>;
      const parentOf = (id: string): string | undefined => parents[id];
      const ids = (i.ids ?? []) as string[];
      switch (i.kind) {
        case 'taste_of':
          return expect({
            effects: Object.fromEntries(
              ids.map((id) => [id, tasteOf(id, table, parentOf) ?? null]),
            ),
          }).toEqual(vector.expected);
        case 'taste_pan':
          return expect(panEffects(ids, table, parentOf)).toEqual(vector.expected);
        case 'taste_needs':
          return expect({
            needs: needHints(ids, i.lists as Record<NeedEffect, NeedCandidate[]>, table, parentOf),
          }).toEqual(vector.expected);
        case 'taste_measured':
          return expect({
            table: Object.fromEntries(
              withMeasured(
                table,
                new Map(Object.entries(i.measured as Record<string, TasteMeans>)),
                new Map(Object.entries((i.below ?? {}) as Record<string, string>)),
              ),
            ),
          }).toEqual(vector.expected);
        default:
          throw new Error(`${vector.id}: unknown kind ${String(i.kind)}`);
      }
    });
  }
});
