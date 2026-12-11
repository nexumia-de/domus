// What a framework says, as the dish screen and the cook screen show it (docs/classic-format.md,
// What a frame says; issue 71): per slot why it is there and its technique, the last step "Taste
// and adjust" with the lines of the dish that bring its levers (by the taste-effect table, issue
// 21), the named combinations and whether one is chosen, the questions with their marks. Pure: the
// classic, the language, the techniques, the table and the lookup of parents come in.
import { pickText, tasteOf } from '@culina/engine';
import type { Classic, Lang, TasteParentOf, TasteTable, Technique } from '@culina/engine';
import type { StepView } from './cook-view';
import type { ComponentView, LineView } from './dish-view';

/** One slot and what it brings. */
export interface WhyView {
  slot: number;
  role: string;
  text: string;
  /** The technique its work uses, where the app knows it. */
  technique?: Technique;
}

/** Why each slot is there, in the order of the slots. */
export const whyViews = (
  classic: Classic,
  lang: Lang,
  techniques: readonly Technique[],
): WhyView[] =>
  (classic.framework?.why ?? []).flatMap((why) => {
    const slot = classic.slots[why.slot];
    if (slot === undefined) return [];
    const technique = techniques.find((x) => x.id === why.technique);
    return [
      {
        slot: why.slot,
        role: slot.role,
        text: pickText(why.text, lang),
        ...(technique === undefined ? {} : { technique }),
      },
    ];
  });

/**
 * The last step "Taste and adjust", after the steps of the dish: the frame's text, with the lines
 * of the dish as shown that bring one of its levers (an ingredient the table does not name is left
 * out, never guessed), each once.
 *
 * @param classic - The frame as it is cooked (its choices made).
 * @param components - The ingredient lines of the dish as shown, for the portions.
 * @param steps - The dish's steps; the new one follows them.
 * @param label - The heading of the step, "Taste and adjust".
 * @returns undefined when the frame has no such step.
 */
export const tasteStep = (
  classic: Classic,
  components: readonly ComponentView[],
  steps: readonly StepView[],
  lang: Lang,
  table: TasteTable,
  parentOf: TasteParentOf,
  label: string,
): StepView | undefined => {
  const taste = classic.framework?.taste;
  if (taste === undefined) return undefined;
  const levers = new Set(taste.levers);
  const seen = new Set<string>();
  const lines: LineView[] = [];
  for (const line of components.flatMap((c) => c.lines)) {
    if (line.ingredient === undefined || seen.has(line.ingredient)) continue;
    const effects = tasteOf(line.ingredient, table, parentOf)?.effects ?? {};
    if (!Object.keys(effects).some((effect) => levers.has(effect))) continue;
    seen.add(line.ingredient);
    lines.push(line);
  }
  return {
    number: steps.length + 1,
    component: label,
    text: pickText(taste.text, lang),
    lines,
    note: false,
  };
};

/** One named combination: per slot index the component it puts in. */
export interface CombinationView {
  name: string;
  choose: ReadonlyMap<number, string>;
}

/** The frame's combinations, named in the language. */
export const combinationViews = (classic: Classic, lang: Lang): CombinationView[] =>
  (classic.framework?.combinations ?? []).map((c) => ({
    name: pickText(c.name, lang),
    choose: new Map(c.choose.map((pick) => [pick.slot, pick.component])),
  }));

/**
 * What a combination puts into a slot that offers a choice: its own pick, else the shipped filling.
 *
 * @param shipped - The component the shipped frame has in the slot.
 */
export const combinationFilling = (
  combination: CombinationView,
  slot: number,
  shipped: string,
): string => combination.choose.get(slot) ?? shipped;

/** One question, its answer and where the answer comes from. */
export interface QuestionView {
  question: string;
  answer: string;
  /** The source's title and place, or undefined for the app's judgement. */
  source?: string;
}

/** The frame's questions, in order. */
export const questionViews = (classic: Classic, lang: Lang): QuestionView[] =>
  (classic.framework?.questions ?? []).map((q) => ({
    question: pickText(q.question, lang),
    answer: pickText(q.answer, lang),
    ...(q.source === undefined ? {} : { source: `${q.source.title}, ${q.source.place}` }),
  }));
