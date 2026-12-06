/** What a frame reads of a catalogue record: the names the app shows. */
export interface CatalogueRecord {
  name: string;
  names?: { de?: { name: string } };
  'x-kitchen'?: { en: string; de: string };
}
/** A frame file of data/frames/<id>.json (docs/classic-format.md, A frame). */
export interface FrameFile {
  id: string;
  name: { en: string; de: string };
  originalName: string;
  country: string;
  course: string;
  persons: number;
  year: number;
  /** The mass of the slots with `parts` together, for one person, in grams. */
  gramsPerPerson?: number;
  vegetarian?: boolean;
  slots: {
    role: string;
    /** The ids of shipped recipes; or, in a slot with `options`, its share of `gramsPerPerson`. */
    parts?: string[] | number;
    /** Catalogue ingredient or group ids; the first is the default. */
    options?: string[];
    /** A starting amount per person, for a seasoning slot with `options`. */
    perPerson?: { value: number; unit: string };
    /** Steps (as a component's) shared by every option of the slot; they use the line by the role as its key. */
    steps?: unknown[];
    ingredient?: string;
    amount?: { value: number; unit: string };
    optional?: boolean;
  }[];
  note?: { en: string; de: string };
}
/** One frame as a base, or the reasons it cannot be composed. */
export function composeFrame(
  frame: FrameFile,
  recipes: ReadonlyMap<string, unknown>,
  catalogue?: ReadonlyMap<string, CatalogueRecord>,
): { ok: true; classic: unknown } | { ok: false; problems: string[] };
/** Every frame as a base; throws with every problem when one cannot be composed. */
export function composeFrames(
  frames: readonly FrameFile[],
  classics: readonly unknown[],
  catalogue?: ReadonlyMap<string, CatalogueRecord>,
): unknown[];
/** The grams of a slot with `parts`: its share of the frame's mass for all the persons. */
export function slotGrams(
  parts: number,
  totalParts: number,
  gramsPerPerson: number,
  persons: number,
): number;
