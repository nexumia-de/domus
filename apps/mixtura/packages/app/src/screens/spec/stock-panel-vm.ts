// The stock panel of the spec screen as data (#82): per line whether the
// stock has it, a substitute stands in, or it is missing
// (stock/spec-results.ts). Nothing is stored.

import type { LineResult } from '@mixtura/engine';
import type { BrowseModel } from '../browse/model';
import type { SpecData } from '../browse/types';
import { hasStock } from '../../stock/derived';
import { drinkLacks, type Wanted } from '../../shopping/lines';
import type { StockRecords } from '../../stock/marks';
import { resultsFor } from '../../stock/spec-results';
import { stockStrings as t } from './stock-strings';

export type LineState = 'have' | 'prepared' | 'substitute' | 'missing' | 'optional' | 'unknown';

export interface StockRowVM {
  /** Position of the line in the spec. */
  index: number;
  state: LineState;
  text: string;
  /** For a line with exactly one missing ingredient: what Mark in stock and Buy Next act on. */
  missingId?: string;
  missingName?: string;
}

export interface StockPanelVM {
  /** `none`: nothing is in stock, so no row says anything. */
  kind: 'none' | 'makeable' | 'substitute' | 'missing' | 'unknown';
  tag: string;
  rows: StockRowVM[];
  /** What the shopping list is asked for: every required ingredient that is missing. */
  toBuy: Wanted[];
}

const nameOf = (model: BrowseModel, id: string): string => model.ingredientName(id) ?? id;

function rowOf(model: BrowseModel, line: LineResult, index: number): StockRowVM {
  const asked = nameOf(model, line.ingredientId);
  if (line.reason === 'unknown-ingredient') {
    return { index, state: 'unknown', text: t.unknown(line.ingredientId) };
  }
  if (line.satisfied) {
    const by = nameOf(model, line.by ?? line.ingredientId);
    if (line.rule === 'listed-substitute' || line.rule === 'class-substitute') {
      return { index, state: 'substitute', text: t.substitute(by, asked) };
    }
    if (line.rule === 'prepared') {
      return {
        index,
        state: line.substituted ? 'substitute' : 'prepared',
        text: t.prepared(by),
      };
    }
    return { index, state: 'have', text: t.have(by, by === asked ? undefined : asked) };
  }
  const one = line.missing.length === 1 ? line.missing[0] : undefined;
  const missingName = one === undefined ? undefined : nameOf(model, one);
  const text = line.optional
    ? t.optionalMissing(asked)
    : one !== undefined && one === line.ingredientId
      ? t.missing(asked)
      : t.missingParts(line.missing.map((id) => nameOf(model, id)).join(', '));
  return {
    index,
    state: line.optional ? 'optional' : 'missing',
    text,
    ...(one !== undefined && !line.optional && { missingId: one, missingName }),
  };
}

/**
 * The panel of one drink, or undefined when the drink is not among the specs
 * the engine knows (a draft, a swap).
 */
export function stockPanelVM(
  model: BrowseModel,
  spec: SpecData,
  records: StockRecords,
): StockPanelVM | undefined {
  const result = resultsFor(model, records).get(spec.id);
  if (!result) return undefined;
  if (!hasStock(model, records)) return { kind: 'none', tag: '', rows: [], toBuy: [] };
  const rows = result.lines.map((line, i) => rowOf(model, line, i));
  const missing = result.missing;
  const kind: StockPanelVM['kind'] =
    result.status === 'makeable'
      ? 'makeable'
      : result.status === 'makeable-with-substitution'
        ? 'substitute'
        : result.status === 'unknown-ingredient'
          ? 'unknown'
          : 'missing';
  const tag =
    kind === 'makeable'
      ? t.tagMakeable
      : kind === 'substitute'
        ? t.tagSubstitute
        : kind === 'unknown'
          ? t.tagUnknown
          : missing.length === 1
            ? t.tagMissing(nameOf(model, missing[0] as string))
            : t.tagMissingMany(missing.length);
  return { kind, tag, rows, toBuy: drinkLacks(model, spec.id, records) };
}
