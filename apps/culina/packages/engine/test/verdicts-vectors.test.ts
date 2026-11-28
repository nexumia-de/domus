// Runs every vector in vectors/verdicts against the engine (docs/vectors.md): the record of a
// verdict and the verdict on a dish.
import { describe, expect, test } from 'vitest';
import { verdictOf, verdictRecord } from '../src/index';
import type { Verdict, VerdictRecord } from '../src/index';
import { loadVectors } from './vector-files';

type Origin = 'own' | 'shipped';

describe('verdict vectors', () => {
  for (const vector of loadVectors('verdicts')) {
    test(vector.id, () => {
      const i = vector.inputs;
      switch (i.kind) {
        case 'verdict_record':
          return expect(
            (i.cases as { origin: Origin; dish: string; verdict: Verdict; note?: string }[]).map(
              (c) => verdictRecord(c.origin, c.dish, c.verdict, c.note),
            ),
          ).toEqual((vector.expected as { records: unknown[] }).records);
        case 'verdict_of':
          return expect(
            (i.asks as { origin: Origin; dish: string }[]).map(
              (a) => verdictOf(i.records as VerdictRecord[], a.origin, a.dish) ?? null,
            ),
          ).toEqual((vector.expected as { verdicts: unknown[] }).verdicts);
        default:
          throw new Error(`${vector.id}: unknown kind ${String(i.kind)}`);
      }
    });
  }

  test('a note is cut to one line of the schema length', () => {
    expect(verdictRecord('own', 'a', 'good', 'x'.repeat(300)).note).toHaveLength(120);
  });
});
