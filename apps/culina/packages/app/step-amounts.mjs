// Finds the amounts a step's text fixes: "the 450 ml of water", "4 portions", "the ten egg yolks".
// The ingredient list follows the portions and the text does not, so such a number is right at the
// recipe's own number of persons only (docs/classic-format.md, "No amount in a step"). What stays
// right at every number of persons is let through: times, temperatures, lengths, shares ("half of
// the butter") and what is said per person, per piece or per litre. Pure; the test of every shipped
// step and `npm run validate:content` both use it.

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
const PER = '(?<!\\p{L})(?:per|for each|pro|für jede[nrs]?)\\s+\\p{L}+';

const re = (source) => new RegExp(source, 'giu');
const LET_THROUGH = [
  // "about 50 ml per person", "one of 150 g per person", "for each pancake about 60 ml".
  re(`${RANGE}[^.,;:()\\d]*?${PER}`),
  re(`${PER}[^.,;:()\\d]*?${RANGE}\\s*${MEASURE}`),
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
/** Half of one piece: "half a lemon", "the half onion", "einer halben Zitrone". */
const HALF_PIECE = re(
  '(?<!\\p{L})(?:half\\s+an?\\s+(?!hour|centimetre|litre)|the\\s+half\\s+|' +
    '(?:der|die|das|eine[rnms]?)\\s+halbe[nrsm]?\\s+(?!stunde|zentimeter|liter))\\p{L}+',
);

/**
 * The amounts a step's text fixes, as they stand in it.
 *
 * @param {string} text - The step in one language.
 * @returns {string[]} The amounts in the order of the text; empty when it holds at every number of persons.
 */
export function fixedAmounts(text) {
  const halves = [...text.matchAll(HALF_PIECE)].map((m) => m[0]);
  let rest = text;
  for (const pattern of LET_THROUGH) rest = rest.replace(pattern, ' … ');
  return [...halves, ...[...rest.matchAll(FIXED)].map((m) => m[0].trim())];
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
