// Finds the amounts a step's text or the note beside an ingredient fixes: "the 450 ml of water",
// "4 portions", "the ten egg yolks", "about 600 g" beside 5 tomatoes. The ingredient list follows
// the portions and the text does not, so such a number is right at the recipe's own number of
// persons only (docs/classic-format.md, "No amount in a step or a note"). What stays right at every
// number of persons is let through: times, temperatures, lengths, shares ("half of the butter") and
// what is said per person, per piece or per litre. Pure; the test of every shipped step and note
// and `npm run validate:content` both use it.

const NUMBER =
  '(?:(?<![\\p{L}\\d])(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|sixteen|dozen|' +
  'zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|sechzehn|dutzend)(?!\\p{L})|' +
  '\\d+(?:[.,/]\\d+)?(?:\\s\\d+/\\d+)?(?:\\s?[½¼¾⅓⅔])?|[½¼¾⅓⅔])';
const RANGE = `${NUMBER}(?:\\s*(?:to|or|and|bis|oder|und|–|-)\\s*${NUMBER})?`;
const SHARE =
  '(?<!\\p{L})(?:half|halves|thirds?|quarters?|fifths?|sixths?|eighths?|halbe[nrsm]?|hälften?|' +
  'dritteln?|vierteln?|fünfteln?|sechsteln?|achteln?)(?!\\p{L})';
const ONE = '(?<!\\p{L})(?:an?|one|eine?[nmrs]?)(?!\\p{L})';

/** Mass, volume and the spoons and cups a cook measures with; a bare "spoon" is a tool. */
const MEASURE =
  '(?:kg|g|mg|ml|cl|dl|l|oz|lb|(?:kilo|milli)?gram(?:me)?s?|(?:deci|centi|milli)?lit(?:re|er)s?|' +
  'pounds?|ounces?|pints?|quarts?|(?:table|tea|dessert)spoons?|(?:table|tea|dessert)?spoonfuls?|' +
  'coffee spoons?|spoons? of|cups?|cupfuls?|(?:kilo)?gramm|(?:dezi|zenti|milli)?litern?|pfund|' +
  '(?:ess|tee|kaffee)löffeln?|tl|el|tassen?|löffeln?(?= (?:wasser|milch|kalte)))(?!\\p{L})';

/** What a number may count or measure without being an amount of an ingredient. */
const NOT_AN_AMOUNT =
  '(?:(?:seconds?|minutes?|hours?|days?|weeks?|times|sekunden?|minuten?|(?:viertel)?stunden?|tagen?|wochen?|' +
  'cm|mm|(?:centi|milli)met(?:re|er)s?|(?:zenti|milli)metern?|fingers?|fingern?|degrees|grad)(?!\\p{L})|°\\s?[cf])';

/** Said per something, in the same part of the sentence: right at every number of persons. */
const PER =
  `(?<!\\p{L})(?:(?:per|for each|for every|pro|für jede[nrs]?)\\s+(?:${NUMBER}\\s+)?|` +
  `für je\\s+${NUMBER}\\s+)\\p{L}+`;

const re = (source) => new RegExp(source, 'giu');
/** Half of one piece: "half a lemon", "the half onion", "einer halben Zitrone". */
const HALF =
  '(?<!\\p{L})(?:half\\s+an?\\s+(?!hour|centimetre|litre)|the\\s+half\\s+|' +
  '(?:der|die|das|eine[rnms]?)\\s+halbe[nrsm]?\\s+(?!stunde|zentimeter|liter))\\p{L}+';
/** Said per something, whatever is measured; taken out before a half piece is looked for. */
const SAID_PER = [
  // "For every 4 persons a handful of each": a part of a sentence that begins with it.
  re(`(?<=^\\s*|[.,;:(]\\s+)${PER}[^.,;:()]*`),
  // "one spoonful per egg", "half a tablespoonful per egg yolk", "a piece the size of an egg per ...".
  re(`(?:${HALF}|${ONE}|${SHARE})[^.,;:()\\d]*?${PER}`),
];
const LET_THROUGH = [
  // "about 50 ml per person", "one of 150 g per person", "for each pancake about 60 ml".
  re(`${RANGE}[^.,;:()\\d]*?${PER}`),
  re(`${PER}[^.,;:()\\d]*?${RANGE}\\s*${MEASURE}`),
  // The size of one piece: "about 120 g each", "je etwa 120 g".
  re(`${RANGE}\\s*${MEASURE}\\s+each(?!\\p{L})`),
  re(`(?<!\\p{L})je\\s+(?:etwa\\s+)?${RANGE}\\s*${MEASURE}`),
  // "zwei oder dreimal", "three times".
  re(`(?:${NUMBER}-?\\s*(?:bis|oder)\\s*)?(?<!\\p{L})(?:zwei|drei|vier)mal(?!\\p{L})`),
  // "10 to 12 minutes", "half an hour", "three quarters of an hour", "about 16 cm".
  re(
    `(?:(?:${NUMBER}\\s*)?${SHARE}(?:\\s+(?:of\\s+)?${ONE})?|${RANGE})` +
      `[\\s-]*(?:(?:more|full|weitere[nr]?|volle)\\s+)?${NOT_AN_AMOUNT}`,
  ),
  // "a third of the butter", "two thirds"; not "a quarter teaspoon", "half a litre".
  re(`(?:${NUMBER}\\s+)?${SHARE}(?!\\s+(?:${ONE}\\s+)?${MEASURE})`),
];
const FIXED = re(
  `(?:${RANGE}|${ONE}|${SHARE}(?:\\s+${ONE})?)\\s*(?:(?:more|weitere[nr]?)\\s+)?${MEASURE}|` +
    `${RANGE}(?:\\s+\\p{L}+)?`,
);
const HALF_PIECE = re(HALF);
/**
 * What only a note says as an amount: one piece, vessel or handful ("one clove", "a deep plate
 * full") and a piece named by its size ("a piece the size of an egg", "ein eigroßes Stück").
 */
const ONE_PIECE = re(
  `${ONE}\\s+(?:(?!of\\s|at\\s|little\\s)\\p{L}+\\s+){0,2}?(?:(?:clove|sachet|handful|glass|cup|loaf|head|stick|ladle|plate|` +
    'bouquet|bunch|lemon|lime|onion|zehe|päckchen|handvoll|glas|tasse|brot|kopf|kelle|teller|bund|zitrone|' +
    'limette|zwiebel)(?!\\p{L}|\\s+at a time)|\\p{L}*(?:großes|langes)\\s+stück|' +
    '(?:piece|crumb|stück|brotkrume)(?=[^.,;:()]*(?<!\\p{L})(?:size|as long|long|größe|groß|lang)(?!\\p{L})))',
);

const matches = (pattern, text) => [...text.matchAll(pattern)].map((m) => m[0].trim());
const without = (patterns, text) => patterns.reduce((t, p) => t.replace(p, ' … '), text);

/**
 * The amounts a step's text fixes, as they stand in it.
 *
 * @param {string} text - The step in one language.
 * @returns {string[]} The amounts in the order of the text; empty when it holds at every number of persons.
 */
export function fixedAmounts(text) {
  const rest = without(SAID_PER, text);
  return [...matches(HALF_PIECE, rest), ...matches(FIXED, without(LET_THROUGH, rest))];
}

/**
 * The amounts the note beside an ingredient fixes: those of a step, and one piece, vessel or handful.
 *
 * @param {string} text - The note in one language.
 * @returns {string[]} The amounts; empty when the note holds at every number of persons.
 */
export function fixedNoteAmounts(text) {
  const rest = without(LET_THROUGH, without(SAID_PER, text));
  return [...fixedAmounts(text), ...matches(ONE_PIECE, rest)];
}

/**
 * The numbers that stay, by `<component>/<step from 0>`: exactly what `fixedAmounts` finds in each
 * language, and why it holds at every number of persons.
 */
export const MARKED_AMOUNTS = {
  'griessnockerl-main/4': {
    en: ['two tablespoons'],
    de: ['zwei in'],
    reason: 'two tablespoons are the tool that shapes the dumplings',
  },
  'torta-mantovana-cake/6': {
    en: ['four or five pieces'],
    de: ['vier oder fünf Stücke'],
    reason: 'how small each half almond is cut',
  },
  'pollo-deshebrado-en-jitomate-main/3': {
    en: ['two forks'],
    de: ['zwei Gabeln'],
    reason: 'two forks are the tool that shreds the meat',
  },
};

/**
 * What is wrong with the numbers in the steps of a dish file.
 *
 * @param {{ components?: readonly { id: string, steps?: readonly { text: Record<string, string> }[] }[] }} dish
 * @returns {string[]} One line per step and language whose fixed amounts are not the marked ones.
 */
export function stepAmountProblems(dish) {
  return (dish.components ?? []).flatMap((component) =>
    (component.steps ?? []).flatMap((step, i) => {
      const at = `${component.id}/${i}`;
      return ['en', 'de'].flatMap((lang) => {
        const found = fixedAmounts(step.text?.[lang] ?? '');
        const marked = MARKED_AMOUNTS[at]?.[lang] ?? [];
        return found.join('|') === marked.join('|')
          ? []
          : [
              `${at} (${lang}): fixed ${found.map((f) => `"${f}"`).join(', ') || 'nothing'}` +
                (marked.length === 0 ? '' : `, marked ${marked.map((m) => `"${m}"`).join(', ')}`),
            ];
      });
    }),
  );
}

/**
 * What is wrong with the numbers in the notes beside the ingredients of a dish file.
 *
 * @param {{ components?: readonly { id: string, lines?: readonly { key?: string, note?: Record<string, string> }[] }[] }} dish
 * @returns {string[]} One line per note and language that fixes an amount.
 */
export function noteAmountProblems(dish) {
  return (dish.components ?? []).flatMap((component) =>
    (component.lines ?? []).flatMap((line, i) =>
      ['en', 'de'].flatMap((lang) => {
        const found = fixedNoteAmounts(line.note?.[lang] ?? '');
        return found.length === 0
          ? []
          : [
              `${component.id}/${line.key ?? i} (${lang}): fixed ${found.map((f) => `"${f}"`).join(', ')}`,
            ];
      }),
    ),
  );
}
