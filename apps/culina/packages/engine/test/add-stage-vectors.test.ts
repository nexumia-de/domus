// Runs every vector in vectors/stage against the engine (docs/vectors.md): the stage of an
// ingredient and the pan in stage order. The tables are invented: the shipped table is checked in
// the app (test/add-stages.test.ts).
import { describe, expect, test } from 'vitest';
import { addStageOf, inStageOrder } from '../src/index';
import type { AddStageEntry } from '../src/index';
import { loadVectors } from './vector-files';

describe('add-stage vectors', () => {
  for (const vector of loadVectors('stage')) {
    test(vector.id, () => {
      const i = vector.inputs;
      const table = new Map(Object.entries(i.table as Record<string, AddStageEntry>));
      const parents = i.parents as Record<string, string>;
      const parentOf = (id: string): string | undefined => parents[id];
      switch (i.kind) {
        case 'stage_of':
          return expect({
            stages: Object.fromEntries(
              (i.ids as string[]).map((id) => [id, addStageOf(id, table, parentOf) ?? null]),
            ),
          }).toEqual(vector.expected);
        case 'stage_order':
          return expect({ order: inStageOrder(i.ids as string[], table, parentOf) }).toEqual(
            vector.expected,
          );
        default:
          throw new Error(`${vector.id}: unknown kind ${String(i.kind)}`);
      }
    });
  }
});
