// Whether a total is unknown on every line with a volume: then the panel says
// once that the value is not known instead of showing the figure as "No figure"
// (issue 101). Pure; the native app uses it too (core.ts).
import type { BalanceFigures, Figure } from '@mixtura/engine';

export function noLineHas(figures: BalanceFigures, total: Figure): boolean {
  if (total.known || figures.measuredIds.length === 0) return false;
  return figures.measuredIds.every((id) => total.missingIds.includes(id));
}
