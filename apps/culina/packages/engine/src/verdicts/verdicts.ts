// The verdict after cooking: how it was, one stored personal record per dish, own or shipped
// (docs/data-model.md, Verdict). The latest verdict and note only: no history, no count, no date
// (AGENTS.md, no food diary). The engine has no store; the host writes the records.
import type { FavouriteOrigin as DishOrigin } from '../favourites/favourites';

export const VERDICTS = ['good', 'okay', 'not-for-me'] as const;
export type Verdict = (typeof VERDICTS)[number];

/** The longest note: one line. */
export const VERDICT_NOTE_MAX = 120;

/** The stored record: `id` is `verdict-`, the origin and the id of the dish. */
export interface VerdictRecord {
  id: string;
  origin: DishOrigin;
  /** A shipped dish's id, or the family id of an own dish (the id of its first version). */
  dish: string;
  verdict: Verdict;
  /** An optional line, at most `VERDICT_NOTE_MAX` characters. */
  note?: string;
}

/**
 * The record id of a dish's verdict: `verdict-<origin>-<dish>`, so a new verdict writes the same
 * row (and replaces the old one), and two devices merge by `updatedAt`.
 */
export const verdictId = (origin: DishOrigin, dish: string): string => `verdict-${origin}-${dish}`;

/**
 * The record to write for a verdict.
 *
 * @param note - The line; trimmed, and left out when empty.
 */
export const verdictRecord = (
  origin: DishOrigin,
  dish: string,
  verdict: Verdict,
  note?: string,
): VerdictRecord => {
  const line = note?.trim().slice(0, VERDICT_NOTE_MAX) ?? '';
  return {
    id: verdictId(origin, dish),
    origin,
    dish,
    verdict,
    ...(line === '' ? {} : { note: line }),
  };
};

/**
 * The verdict on a dish, or undefined when none was given. A record whose id is not the id of its
 * origin and dish is ignored.
 *
 * @param records - The live records.
 * @param origin - `own` or `shipped`.
 * @param dish - The id of a shipped dish, or the family id of an own dish.
 */
export const verdictOf = (
  records: readonly VerdictRecord[],
  origin: DishOrigin,
  dish: string,
): { verdict: Verdict; note?: string } | undefined => {
  const r = records.find(
    (v) => v.id === verdictId(origin, dish) && v.origin === origin && v.dish === dish,
  );
  return r === undefined
    ? undefined
    : { verdict: r.verdict, ...(r.note === undefined ? {} : { note: r.note }) };
};
