// Finds the second names of a food in a step's text: "aubergine" in a step under a list that says
// "Eggplant" (docs/classic-format.md, "One food, one name"). The ingredient list shows the
// catalogue's name; a step may shorten it ("the oil") and may say the kind the note names
// ("spaghetti" for "Dried pasta"), but not call the food by another name. Pure; the test of every
// shipped step and `npm run validate:content` both use it.

const word = (source) => new RegExp(`(?<!\\p{L})(?:${source})(?!\\p{L})`, 'giu');
const inside = (source) => new RegExp(`\\p{L}*(?:${source})\\p{L}*`, 'giu');

/**
 * The second names, per language: `second` finds the word in a step, `list` finds the name
 * in the ingredient list it stands for. It counts only in a step that uses a food of that name, so that "the
 * broth" of the pot stays right where no stock goes in.
 */
export const SECOND_NAMES = {
  en: [
    { second: word('aubergines?'), list: /eggplant/i },
    { second: word('courgettes?'), list: /zucchini/i },
    { second: word('prawns?'), list: /shrimp/i },
    { second: word('scallions?|green onions?'), list: /spring onions/i },
    { second: word('chill(?:i|ies|is)'), list: /chili/i },
    { second: word('capsicums?'), list: /bell pepper/i },
    { second: word('cilantro'), list: /coriander/i },
    { second: word('beetroots?'), list: /beets/i },
    { second: word('rocket'), list: /arugula/i },
    { second: word('yoghurts?'), list: /yogurt/i },
    { second: word('rusks?'), list: /breadcrumbs/i },
    { second: word('carnesecca'), list: /salt pork/i },
    { second: word('ghee'), list: /clarified butter/i },
    { second: word('ground rice'), list: /rice flour/i },
    { second: word('cornflour'), list: /cornstarch/i },
    { second: word("icing sugar|confectioners?[’']? sugar"), list: /powdered sugar/i },
    { second: word('broths?'), list: /stock/i },
  ],
  de: [
    { second: inside('möhre|mohrrübe'), list: /karotte/i },
    { second: inside('lauchzwiebel'), list: /frühlingszwiebel/i },
    { second: inside('porree'), list: /(?<!\p{L})lauch/iu },
    { second: inside('dotter'), list: /eigelb/i },
    { second: inside('zwieback'), list: /semmelbrösel/i },
    { second: inside('paniermehl'), list: /semmelbrösel/i },
    { second: inside('muskatblüte'), list: /macis/i },
    { second: inside('nelkenpfeffer'), list: /piment/i },
    { second: word('gemahlene[mnrs]? reis'), list: /reismehl/i },
    { second: inside('maisstärke'), list: /speisestärke/i },
    { second: inside('staubzucker'), list: /puderzucker/i },
    { second: word('\\p{L}*fonds?'), list: /brühe/i },
    { second: inside('worcestershire'), list: /worcestersauce/i },
    { second: inside('schweinefett'), list: /schweineschmalz/i },
    { second: inside('carnesecca'), list: /salzspeck/i },
    { second: inside('ghee|butterfett'), list: /butterschmalz/i },
  ],
};

/**
 * The second names in the steps of a dish file.
 *
 * @param {{ components?: readonly { id: string, lines?: readonly { key?: string, ref?: { kind: string, id?: string } }[], steps?: readonly { text: Record<string, string>, uses?: readonly string[] }[] }[] }} dish
 * @param {(id: string, lang: 'en' | 'de') => string | undefined} nameOf - The name the list shows for a catalogue id.
 * @returns {string[]} One line per word; empty when every food has the list's name.
 */
export function stepNameProblems(dish, nameOf) {
  return (dish.components ?? []).flatMap((component) =>
    (component.steps ?? []).flatMap((step, i) =>
      ['en', 'de'].flatMap((lang) => {
        const names = (component.lines ?? [])
          .filter((line) => line.key !== undefined && (step.uses ?? []).includes(line.key))
          .flatMap((line) => {
            const name = line.ref?.kind === 'ingredient' ? nameOf(line.ref.id, lang) : undefined;
            return name === undefined ? [] : [name];
          });
        return SECOND_NAMES[lang].flatMap(({ second, list }) => {
          const name = names.find((n) => list.test(n));
          if (name === undefined) return [];
          return [...(step.text?.[lang] ?? '').matchAll(second)]
            .filter(([found]) => !name.toLowerCase().includes(found.toLowerCase()))
            .map(
              ([found]) => `${component.id}/${i} (${lang}): "${found}", the list says "${name}"`,
            );
        });
      }),
    ),
  );
}
