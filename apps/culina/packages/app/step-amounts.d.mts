/** The amounts a step's text fixes ("450 ml", "ten egg"), in the order of the text; empty when it holds at every number of persons. */
export function fixedAmounts(text: string): string[];
/** The numbers that stay, by `<component>/<step from 0>`, each with the reason. */
export const MARKED_AMOUNTS: Readonly<
  Record<string, { en: readonly string[]; de: readonly string[]; reason: string }>
>;
/** One line per step and language of a dish whose fixed amounts are not the marked ones. */
export function stepAmountProblems(dish: {
  components?: readonly {
    id: string;
    steps?: readonly { text: { en: string; de: string } }[];
  }[];
}): string[];
