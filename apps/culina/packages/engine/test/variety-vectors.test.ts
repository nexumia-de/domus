// Runs every vector in vectors/variety against the engine (docs/vectors.md): the same day some
// months earlier, and what the cooked days say about variety on a fixed `today`.
import { describe, expect, test } from 'vitest';
import { monthsBefore, varietyOf } from '../src/index';
import type { VarietyDish } from '../src/index';
import { loadVectors } from './vector-files';

describe('variety vectors', () => {
  for (const vector of loadVectors('variety')) {
    test(vector.id, () => {
      const i = vector.inputs;
      switch (i.kind) {
        case 'variety_months_before':
          return expect(
            (i.cases as [string, number][]).map(([day, months]) => monthsBefore(day, months)),
          ).toEqual((vector.expected as { days: string[] }).days);
        case 'variety_of':
          return expect(varietyOf(i.dishes as VarietyDish[], i.today as string)).toEqual(
            vector.expected,
          );
        default:
          throw new Error(`unknown kind ${i.kind}`);
      }
    });
  }
});
