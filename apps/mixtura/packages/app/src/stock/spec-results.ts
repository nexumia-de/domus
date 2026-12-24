// What the stock says about every line of every drink, from the engine's `makeableSpecs` in the
// mode with substitutes: for the stock panel of a drink's page and for what a drink lacks on the
// shopping list. Nothing is stored; results are kept per browse model and per records object.
import { makeableSpecs, type SpecResult } from '@mixtura/engine';
import type { BrowseModel } from '../screens/browse/model';
import { indexOf } from './derived';
import type { StockRecords } from './marks';

type BySpec = ReadonlyMap<string, SpecResult>;
const models = new WeakMap<BrowseModel, WeakMap<StockRecords, BySpec>>();

/** Results of every spec (retired included) with substitutes allowed, once per records object. */
export function resultsFor(model: BrowseModel, records: StockRecords): BySpec {
  const mine = models.get(model) ?? new WeakMap<StockRecords, BySpec>();
  models.set(model, mine);
  let known = mine.get(records);
  if (!known) {
    const entries = [...records.values()].map((r) => ({
      ingredientId: r.ingredientId,
      present: r.present,
    }));
    const report = makeableSpecs(indexOf(model), entries, {
      mode: 'with-substitutes',
      excludeStatuses: [],
    });
    known = new Map(report.specs.map((s) => [s.specId, s]));
    mine.set(records, known);
  }
  return known;
}
