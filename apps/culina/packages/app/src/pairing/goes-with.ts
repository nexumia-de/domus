// What "Goes with" of a dish offers, ranked by the same rule as "Cooking now" (`fitView`, one
// engine rule, no second ranking): the partners the project's own kitchen table names for the
// dish's ingredients and what the flavour data finds, each with its band. Strong and some fit are
// "Proven together"; maybe is "Might work"; little and none are not offered. Pure but for the
// names it is given.
import { affinityRows, type AffinityTable } from './affinity';
import type { LoadedPairings } from './load';
import { fitView, pairingView, type PairingLine, type PairingNames, type PairingRow } from './view';

export interface GoesWith {
  /** Strong or some fit by the kitchen table, the strongest first. */
  proven: PairingRow[];
  /** Maybe: shared flavour compounds only. */
  might: PairingRow[];
}

/** How many rows a section offers. */
export const GOES_WITH_ROWS = 8;

/** The lines of a dish that "Goes with" reads: those with a catalogue ingredient, in the order shown. */
export const pairingLinesOf = (
  lines: readonly { ingredient?: string; name: string }[],
): PairingLine[] =>
  lines.flatMap((line) =>
    line.ingredient === undefined ? [] : [{ ingredient: line.ingredient, name: line.name }],
  );

export function goesWith(
  lines: readonly PairingLine[],
  table: AffinityTable,
  loaded: LoadedPairings | undefined,
  names: PairingNames,
): GoesWith {
  const candidates: string[] = affinityRows(lines, table, names, Infinity).map(
    (row) => row.ingredient,
  );
  if (loaded !== undefined) {
    const view = pairingView(lines, loaded, names);
    if (view.kind === 'rows')
      for (const row of view.rows)
        if (!candidates.includes(row.ingredient)) candidates.push(row.ingredient);
  }
  const fits = fitView(lines, candidates, loaded, names, table).rows;
  const row = (fit: (typeof fits)[number], withNames: string[]): PairingRow => ({
    ingredient: fit.ingredient,
    name: fit.name,
    with: withNames,
  });
  return {
    proven: fits
      .filter((fit) => fit.band === 'strong' || fit.band === 'some')
      .slice(0, GOES_WITH_ROWS)
      .map((fit) => row(fit, fit.proven)),
    might: fits
      .filter((fit) => fit.band === 'maybe')
      .slice(0, GOES_WITH_ROWS)
      .map((fit) => row(fit, fit.with)),
  };
}
