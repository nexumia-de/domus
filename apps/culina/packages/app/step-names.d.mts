/** The words that are a second name of a food, per language, and the name in the list each stands for. */
export const SECOND_NAMES: Readonly<
  Record<'en' | 'de', readonly { second: RegExp; list: RegExp }[]>
>;
/** One line per second name of a food in the steps of a dish; `nameOf` gives the name the list shows. */
export function stepNameProblems(
  dish: {
    components?: readonly {
      id: string;
      lines?: readonly { key?: string; ref?: { kind: string; id?: string } }[];
      steps?: readonly { text: { en: string; de: string }; uses?: readonly string[] }[];
    }[];
  },
  nameOf: (id: string, lang: 'en' | 'de') => string | undefined,
): string[];
