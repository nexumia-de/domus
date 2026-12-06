// The pan of "Cooking now": the ingredients ticked so far, kept on the device as a draft (the
// drafts store, docs/data-model.md), not as a dish and never as stock. Pure: no DOM, no store.

/** The key of the draft in the drafts store. */
export const PAN_KEY = 'cooking-now';
export const PAN_FORMAT = 'culina-cooking-now';

/** What the draft holds. */
export interface PanDraft {
  format: typeof PAN_FORMAT;
  ids: string[];
}

export const panDraft = (ids: readonly string[]): PanDraft => ({
  format: PAN_FORMAT,
  ids: [...ids],
});

/** The ingredient ids of a stored draft, each once; anything that is not a draft is an empty pan. */
export const readPan = (value: unknown): string[] => {
  if (typeof value !== 'object' || value === null) return [];
  const { format, ids } = value as Record<string, unknown>;
  if (format !== PAN_FORMAT || !Array.isArray(ids)) return [];
  return [...new Set(ids.filter((id): id is string => typeof id === 'string' && id !== ''))];
};

/** The pan with the ingredient last; the same pan when it is there already. */
export const withAdded = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? [...ids] : [...ids, id];

/** The pan without the ingredient. */
export const withoutId = (ids: readonly string[], id: string): string[] =>
  ids.filter((at) => at !== id);

/** Undo of "Start over": the pan from before, then what was ticked since, each once. */
export const withUndone = (before: readonly string[], now: readonly string[]): string[] => [
  ...before,
  ...now.filter((id) => !before.includes(id)),
];

/** The pan with the ingredient back at its place (Undo), or last when the place is gone. */
export const withRestored = (ids: readonly string[], id: string, index: number): string[] => {
  if (ids.includes(id)) return [...ids];
  const out = [...ids];
  out.splice(Math.min(index, out.length), 0, id);
  return out;
};
