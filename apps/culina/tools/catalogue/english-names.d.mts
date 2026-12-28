export interface EnglishNamesOverlay {
  dataset: { name: string; file: string; date: string; licence: string };
  notes?: Record<string, string>;
  names: Record<string, { aliases: string[] }>;
}

export const englishSource: (date: string) => string;
export const mergeEnglishNames: <
  T extends { id: string; name: string; names?: Record<string, unknown> },
>(
  ingredients: readonly T[],
  overlay: Pick<EnglishNamesOverlay, 'names'> & { dataset: { date: string } },
) => { ingredients: T[]; merged: number; unknown: string[] };
