// The second line of a drink's row: what the drink is, never what it lacks.
// A drink without a template leaves the template out (issue 60).

import { strings } from '../../strings';

export function drinkLine(
  templateName: string | undefined,
  abv: number | undefined,
  ...more: readonly (string | undefined)[]
): string {
  return [
    templateName,
    abv === undefined ? strings.browse.abvNone : strings.browse.abvRow(abv),
    ...more,
  ]
    .filter(Boolean)
    .join(' · ');
}
