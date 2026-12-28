// A dish as the dish screen and the cook screen show it, whatever its origin: a shipped classic
// (through the engine's `deriveClassic`) or a dish of the notebook (through `slotRows`,
// `dishParts` and `dishRaw`). The same fields mean the same thing for both; a block that only one
// origin has data for is absent on the other. Pure: no DOM; the notebook, the classic, the
// ingredient lookup, the techniques and what is learned come in.
import type { Classic, Lang, Technique } from '@culina/engine';
import { entryOfClassic, entryOfDish, type DishEntry, type Origin } from '../browse/entry';
import type { Lookup } from '../characters/classes';
import type { NounOf } from '../classics/amounts';
import { cookView, type StepView } from '../classics/cook-view';
import { componentsNamed, withoutRepeats } from '../classics/dish-slots';
import { dishView } from '../classics/dish-view';
import { tasteStep } from '../classics/framework-view';
import type { ComponentView, DishView, LineView, NameOf } from '../classics/dish-view';
import { nutritionView, ownNutritionView } from '../classics/nutrition-view';
import type { NutritionViewResult } from '../classics/nutrition-view';
import { dishParts, partSteps, type DishCookOptions } from '../components/steps-view';
import type { DishRecord, Notebook } from '../records';
import { strings } from '../strings';
import { TASTE_EFFECTS_TABLE } from '../taste/table';
import { dishRaw, expandSlot, type DishRaw } from './raw';
import { activeMinutes, type TimeBand } from './time';
import { slotRows, type SlotRow } from './slots';

export interface ShownDish {
  origin: Origin;
  id: string;
  /** The name in the content language. */
  name: string;
  /** The name in the dish's own language; only a shipped dish has one. */
  originalName?: string;
  /** The course and the cuisine where the dish states them (a word the app does not know stays as it is). */
  course?: string;
  cuisine?: string;
  /** The time band, as on the dish's entry. */
  time?: TimeBand;
  /** The minutes of the steps that carry a time, summed; absent when none does. */
  timedMinutes?: number;
  /** As on the dish's entry in the lists: set by hand for a shipped dish, derived for an own one; absent when not known. */
  meatFree?: boolean;
  /** The user's note on an own dish. */
  note?: string;
  /** The ids of its characters, without "with meat" and "with fish": the quiet line says that. */
  characters: string[];
  portions: number;
  /** The ingredient lines per component, with their amounts for the portions. */
  components: ComponentView[];
  /** The lines of the dish itself: what goes with the components, and a component's total where it has one. */
  slots: LineView[];
  /** Every step for cooking, in order: the components', then the dish's own. */
  steps: StepView[];
  /** The nutrition per portion and what it rests on. */
  nutrition: NutritionViewResult;
  /** Shipped only: the source, what was settled and the remarks on the source. */
  source?: DishView;
  /**
   * The dish as an entry of the lists, of the dish as shown (a swap, a chosen filling): what
   * "Dishes like this" compares, with the course only where the lists know it.
   */
  entry: DishEntry;
  /** Own only: the role slots (for the slot table and Swap) and the raw ingredients all the way down. */
  fillings?: { rows: SlotRow[]; raw: DishRaw };
}

export type ShownResult = { ok: true; dish: ShownDish } | { ok: false; code: string };

export interface ShownContext {
  lang: Lang;
  /** The name of a catalogue ingredient in the content language. */
  nameOf: NameOf;
  /** Finds an ingredient by id: the notebook's own first, else the catalogue's. */
  lookup: Lookup;
  /** The techniques the app knows, and those the user marked as learned. */
  known: readonly Technique[];
  learned: ReadonlySet<string>;
  /** What a counted ingredient is called ("Onion"); without it a counted line keeps "pcs". */
  nounOf?: NounOf;
}

const MEAT_FLAGS: readonly string[] = ['with-meat', 'with-fish'];

const withoutMeatFlags = (ids: readonly string[]): string[] =>
  ids.filter((id) => !MEAT_FLAGS.includes(id));

/**
 * A shipped classic as shown for some portions.
 *
 * @param classic - A shipped classic.
 * @param portions - Portions wanted, above zero.
 * @param ctx - Language, names, lookup, techniques and what is learned.
 * @returns The dish, or the engine's error code (for example `invalid-portions`).
 */
export function shownOfClassic(classic: Classic, portions: number, ctx: ShownContext): ShownResult {
  const shown = dishView(classic, portions, ctx.lang, ctx.nameOf, ctx.nounOf);
  if (!shown.ok) return shown;
  const steps = cookView(
    classic,
    portions,
    ctx.lang,
    ctx.nameOf,
    ctx.known,
    ctx.learned,
    ctx.nounOf,
  );
  const entry = entryOfClassic(classic, ctx.lookup, ctx.lang);
  const { view } = shown;
  const cooked = steps.ok ? steps.steps : [];
  // A frame ends with "Taste and adjust", after the steps of its parts (classics/framework-view.ts).
  const taste = tasteStep(
    classic,
    view.components,
    cooked,
    ctx.lang,
    TASTE_EFFECTS_TABLE,
    (id) => ctx.lookup(id)?.parentId,
    strings.classics.framework.tasteStep,
  );
  return {
    ok: true,
    dish: {
      origin: 'shipped',
      id: classic.id,
      name: view.name,
      originalName: view.originalName,
      ...(entry.course === undefined ? {} : { course: entry.course }),
      ...(entry.cuisine === undefined ? {} : { cuisine: entry.cuisine }),
      ...(entry.meatFree === undefined ? {} : { meatFree: entry.meatFree }),
      ...timeOf(entry.time, cooked),
      characters: withoutMeatFlags(entry.characters),
      portions: view.portions,
      components: view.components,
      slots: view.slots,
      steps: taste === undefined ? cooked : [...cooked, taste],
      nutrition: nutritionView(classic, portions, ctx.lang, ctx.nameOf, ctx.lookup),
      source: view,
      entry,
    },
  };
}

/** A text field a dish may have from a newer editor (course, cuisine); anything else is absent. */
const textField = (dish: DishRecord, field: string): string | undefined => {
  const value = (dish as unknown as Record<string, unknown>)[field];
  return typeof value === 'string' && value !== '' ? value : undefined;
};

/**
 * A dish of the notebook as shown for some portions. A component that fills a slot is a group of
 * lines with the amounts the dish needs of it; the slots are the dish's own lines with their
 * totals (a component without a total is named by its group alone); the steps are those
 * `dishCookView` cooks.
 *
 * @param nb - The notebook.
 * @param dish - The dish as shown (with any filling swapped for now already applied).
 * @param portions - Portions wanted, above zero.
 * @param ctx - Language, names, lookup, techniques and what is learned.
 * @param options - What is ready in stock, and the wording for it.
 * @returns The dish; an amount that cannot be worked out is left out of its line, never fatal.
 */
export function shownOfDish(
  nb: Notebook,
  dish: DishRecord,
  portions: number,
  ctx: ShownContext,
  options: DishCookOptions,
): ShownDish {
  const rows = slotRows(nb, dish, portions);
  const parts = dishParts(nb, dish, portions, options);
  const entry = entryOfDish(nb, dish, ctx.lookup);
  const course = entry.course ?? textField(dish, 'course');
  const cuisine = entry.cuisine ?? textField(dish, 'cuisine');
  // Optional slots are not counted in the nutrition, as on a shipped dish.
  const counted = dishRaw(
    nb,
    rows.filter((r) => !r.optional),
  );
  const nutrition = ownNutritionView(
    {
      raw: counted.rows,
      unmeasured: counted.unmeasured.map((u) => u.name),
      // A slot that could not be added up, or a line in a unit that has no weight here, has an
      // amount whose weight is unknown: it hides the figures.
      unweighed: [...counted.unconverted.map((u) => u.name), ...counted.skipped.map((s) => s.name)],
      optional: rows
        .filter((r) => r.optional)
        .map((r) => {
          // A component slot without an amount weighs its runs (`expandSlot`), as it is added up.
          const run = r.totalG === undefined ? expandSlot(nb, r) : undefined;
          const g = r.totalG ?? (run?.ok === true ? run.rawG : undefined);
          return { name: r.name, ...(g === undefined ? {} : { g }) };
        }),
    },
    portions,
    ctx.lookup,
    ctx.nameOf,
  );
  const own = parts[parts.length - 1];
  const ownSteps = partSteps(parts, ctx.lang, ctx.known, ctx.learned);
  const shown = withoutRepeats(
    parts.flatMap((p): ComponentView[] =>
      p.componentId === undefined
        ? []
        : [
            {
              id: p.componentId,
              name: p.name,
              lines: [...p.lines],
              ...(p.note === undefined ? {} : { note: p.note }),
            },
          ],
    ),
    // The dish's own lines are its slots, one each and in their order (`dishParts`).
    (own?.lines ?? []).map((line, i) => {
      const ref = dish.slots[i]?.ref;
      return { line, component: ref?.kind === 'component' ? ref.id : undefined };
    }),
    componentsNamed(nb.components.filter((c) => parts.some((p) => p.componentId === c.id))),
  );
  return {
    origin: 'own',
    id: dish.id,
    name: dish.name,
    ...(course === undefined ? {} : { course }),
    ...(cuisine === undefined ? {} : { cuisine }),
    ...(entry.meatFree === undefined ? {} : { meatFree: entry.meatFree }),
    ...timeOf(entry.time, ownSteps),
    ...(dish.note === undefined ? {} : { note: dish.note }),
    characters: withoutMeatFlags(entry.characters),
    portions,
    components: shown.components,
    slots: shown.slots,
    steps: ownSteps,
    nutrition,
    entry,
    fillings: { rows, raw: dishRaw(nb, rows) },
  };
}

/** The time band and the summed timed steps of a dish, each only where known. */
const timeOf = (
  time: TimeBand | undefined,
  steps: readonly { seconds?: number }[],
): { time?: TimeBand; timedMinutes?: number } => {
  const minutes = activeMinutes(steps);
  return {
    ...(time === undefined ? {} : { time }),
    ...(minutes === 0 ? {} : { timedMinutes: minutes }),
  };
};
