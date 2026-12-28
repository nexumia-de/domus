// A choice of a fixed list kept as text in the preferences, and the list of styles. Pure: no
// `gi://`, so Node tests import it. The rows that show a choice are in choice-row.ts.

export type Style = 'system' | 'light' | 'dark';

/** The styles in the order the preferences list them; the first is the default. */
export const STYLES: readonly Style[] = ['system', 'light', 'dark'];

/** The stored choice, or the first when it is none of the known ones. */
export function choiceOf<T extends string>(list: readonly T[], value: string | null): T {
  return list.find((item) => item === value) ?? (list[0] as T);
}
