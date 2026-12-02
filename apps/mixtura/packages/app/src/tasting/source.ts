// Where the household's mark and the tasting notes of versions are kept: two collections of a
// space. `preferred`: key = lineage id, value `{ specId }`, one per drink, shared by the household.
// `tasting`: key `<person id>/<spec id>`, value `{ text }`, one note per person and version.
// Versions are never written again after saving, so neither lives in the spec records
// (docs/tasting.md). Pure: no store, no clock. Person ids are base64url, so the first `/` ends them.
import type { SyncRecord } from '@mixtura/engine';

export const PREFERRED_COLLECTION = 'preferred';
export const TASTING_COLLECTION = 'tasting';
export const TASTING_MAX = 300;

export interface TastingNote {
  personId: string;
  text: string;
  /** When the note was last written. */
  at: string;
}

export const tastingKey = (personId: string, specId: string): string => `${personId}/${specId}`;

/** A note as stored: trimmed, 1 to `TASTING_MAX` characters; undefined for an empty one. */
export function cleanTasting(text: string): string | undefined {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean === '' ? undefined : clean.slice(0, TASTING_MAX);
}

/** The preferred version of each drink: lineage id to spec id. Foreign values are skipped. */
export function preferredOf(records: readonly SyncRecord[]): Map<string, string> {
  const marks = new Map<string, string>();
  for (const { key, deleted, value } of records) {
    const specId = (value as { specId?: unknown } | null)?.specId;
    if (!deleted && key !== '' && typeof specId === 'string' && specId !== '') {
      marks.set(key, specId);
    }
  }
  return marks;
}

/** Every tasting note by version (spec id), oldest first. Foreign and malformed records are skipped. */
export function tastingOf(records: readonly SyncRecord[]): Map<string, TastingNote[]> {
  const bySpec = new Map<string, TastingNote[]>();
  for (const { key, deleted, value, updatedAt } of records) {
    const cut = key.indexOf('/');
    const raw = (value as { text?: unknown } | null)?.text;
    const text = typeof raw === 'string' ? cleanTasting(raw) : undefined;
    if (deleted || cut < 1 || cut === key.length - 1 || text === undefined) continue;
    const specId = key.slice(cut + 1);
    const notes = bySpec.get(specId) ?? [];
    notes.push({ personId: key.slice(0, cut), text, at: updatedAt });
    bySpec.set(specId, notes);
  }
  for (const notes of bySpec.values()) {
    notes.sort((a, b) => a.at.localeCompare(b.at) || a.personId.localeCompare(b.personId));
  }
  return bySpec;
}

/**
 * The version a drink opens with: the preferred one when it is among the versions, else the
 * newest. `versions` is oldest first.
 */
export function shownVersion<T extends { id: string }>(
  versions: readonly T[],
  preferredSpecId: string | undefined,
): T | undefined {
  return versions.find((v) => v.id === preferredSpecId) ?? versions.at(-1);
}
