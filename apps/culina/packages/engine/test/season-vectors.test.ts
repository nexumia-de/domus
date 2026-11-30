// Runs every vector in vectors/season against the engine (docs/vectors.md): the season of an
// ingredient in a month, which of some ingredients are in season, and the dishes ranked by it.
// The tables are invented: the shipped table is checked in the app (test/season-table.test.ts).
import { describe, expect, test } from 'vitest';
import { inSeason, seasonalDishes, seasonOf } from '../src/index';
import type { SeasonDish, SeasonEntry } from '../src/index';
import { loadVectors } from './vector-files';

describe('season vectors', () => {
  for (const vector of loadVectors('season')) {
    test(vector.id, () => {
      const i = vector.inputs;
      const table = new Map(Object.entries(i.table as Record<string, SeasonEntry>));
      const parents = i.parents as Record<string, string>;
      const parentOf = (id: string): string | undefined => parents[id];
      switch (i.kind) {
        case 'season_of':
          return expect({
            states: Object.fromEntries(
              (i.ids as string[]).map((id) => [
                id,
                (i.months as number[]).map((m) => seasonOf(id, m, table, parentOf) ?? null),
              ]),
            ),
          }).toEqual(vector.expected);
        case 'season_in':
          return expect({
            in_season: inSeason(i.ids as string[], i.month as number, table, parentOf),
          }).toEqual(vector.expected);
        case 'season_dishes':
          return expect({
            dishes: seasonalDishes(i.dishes as SeasonDish[], i.month as number, table, parentOf),
          }).toEqual(vector.expected);
        default:
          throw new Error(`${vector.id}: unknown kind ${String(i.kind)}`);
      }
    });
  }
});
