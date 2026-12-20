// "Something off?": short fixes for a dish that went wrong while cooking, in English and German.
// origin: written by the project itself (an agent, claude-code/2.1) as its own judgement of
//   standard kitchen practice, not copied from a book or a site; nobody has verified it with a
//   professional kitchen. Nothing unsafe is advised (no scraping a burnt pot, no undercooking).
// written: 2026-12-20
// licence: the project's own (see docs/rescue.md)
import type { Lang } from '@culina/engine';

export interface RescueCase {
  id: string;
  title: Record<Lang, string>;
  lines: Record<Lang, readonly string[]>;
}

export const RESCUE_ORIGIN = 'project-own-judgement';
export const RESCUE_WRITTEN = '2026-12-20';

export const RESCUE: readonly RescueCase[] = [
  {
    id: 'too-salty',
    title: { en: 'Too salty', de: 'Zu salzig' },
    lines: {
      en: [
        'Add more of the unsalted base: water, unsalted stock, cream, coconut milk, plain rice or potato.',
        'A little lemon juice or vinegar and a pinch of sugar make salt less noticeable. They do not remove it.',
        'Serve with something plain: bread, rice, potatoes, yoghurt.',
      ],
      de: [
        'Mehr von der ungesalzenen Basis dazugeben: Wasser, ungesalzene Brühe, Sahne, Kokosmilch, Reis oder Kartoffeln.',
        'Etwas Zitronensaft oder Essig und eine Prise Zucker lassen das Salz weniger auffallen. Sie nehmen es nicht weg.',
        'Mit etwas Mildem servieren: Brot, Reis, Kartoffeln, Joghurt.',
      ],
    },
  },
  {
    id: 'too-sour',
    title: { en: 'Too sour', de: 'Zu sauer' },
    lines: {
      en: [
        'Add a pinch of sugar or a little honey, then taste.',
        'Stir in some fat: butter, olive oil or cream round the edge off.',
        'Dilute with more of the base (stock, water, unsalted tomatoes) and season again.',
      ],
      de: [
        'Eine Prise Zucker oder etwas Honig dazu, dann abschmecken.',
        'Etwas Fett einrühren: Butter, Olivenöl oder Sahne runden die Säure ab.',
        'Mit mehr Basis verdünnen (Brühe, Wasser, Tomaten) und neu würzen.',
      ],
    },
  },
  {
    id: 'too-sweet',
    title: { en: 'Too sweet', de: 'Zu süß' },
    lines: {
      en: [
        'A few drops of lemon juice or vinegar, one at a time, tasting between.',
        'A pinch of salt brings the sweetness back in balance.',
        'More of the unsweetened base, or something bitter or fresh on top: herbs, zest, mustard.',
      ],
      de: [
        'Ein paar Tropfen Zitronensaft oder Essig, einzeln dazu und zwischendurch probieren.',
        'Eine Prise Salz bringt die Süße wieder ins Gleichgewicht.',
        'Mehr ungesüßte Basis, oder etwas Herbes oder Frisches darüber: Kräuter, Zitronenschale, Senf.',
      ],
    },
  },
  {
    id: 'too-bitter',
    title: { en: 'Too bitter', de: 'Zu bitter' },
    lines: {
      en: [
        'A pinch of salt first: it softens bitterness more than sugar does.',
        'Then a little fat (butter, oil, cream) or a touch of sweetness (honey, sugar).',
        'If it is a burnt taste, see "Burnt bottom": that cannot be covered.',
      ],
      de: [
        'Zuerst eine Prise Salz: Sie mildert Bitterkeit stärker als Zucker.',
        'Dann etwas Fett (Butter, Öl, Sahne) oder eine Spur Süße (Honig, Zucker).',
        'Ist es ein Brandgeschmack, siehe "Boden angebrannt": Der lässt sich nicht überdecken.',
      ],
    },
  },
  {
    id: 'flat',
    title: { en: 'Flat or dull', de: 'Flach oder fade' },
    lines: {
      en: [
        'Salt first, a pinch at a time. Most flat dishes only need salt.',
        'Then a few drops of lemon juice or vinegar to brighten it.',
        'At the end fresh herbs, zest, or something savoury: soy sauce, tomato paste, grated hard cheese.',
      ],
      de: [
        'Zuerst Salz, Prise für Prise. Die meisten faden Gerichte brauchen nur Salz.',
        'Dann ein paar Tropfen Zitronensaft oder Essig, damit es frischer wird.',
        'Zum Schluss frische Kräuter, Zitronenschale oder etwas Herzhaftes: Sojasauce, Tomatenmark, geriebener Hartkäse.',
      ],
    },
  },
  {
    id: 'too-hot',
    title: { en: 'Too hot (chili)', de: 'Zu scharf' },
    lines: {
      en: [
        'Add more of the base to dilute it: more sauce, rice, vegetables, beans.',
        'Fat and dairy calm chili: yoghurt, cream, coconut milk, butter. A little sugar and lime or lemon help too.',
        'At the table offer plain rice, bread and yoghurt. Milk helps the mouth, water does not.',
      ],
      de: [
        'Mit mehr Basis verdünnen: mehr Sauce, Reis, Gemüse, Bohnen.',
        'Fett und Milchprodukte dämpfen Chili: Joghurt, Sahne, Kokosmilch, Butter. Etwas Zucker und Limette oder Zitrone helfen auch.',
        'Am Tisch Reis, Brot und Joghurt dazu stellen. Milch hilft dem Mund, Wasser nicht.',
      ],
    },
  },
  {
    id: 'too-thin',
    title: { en: 'Too thin', de: 'Zu dünn' },
    lines: {
      en: [
        'Simmer without a lid until it is as thick as you want. Salt only at the end, it gets stronger.',
        'Or stir 1 teaspoon cornflour into 2 tablespoons cold water, stir it in and simmer 1 to 2 minutes.',
        'Or crush or blend some of the vegetables, beans or potatoes into it.',
      ],
      de: [
        'Ohne Deckel köcheln, bis es dick genug ist. Erst am Ende salzen, es wird kräftiger.',
        'Oder 1 Teelöffel Speisestärke in 2 Esslöffeln kaltem Wasser anrühren, einrühren und 1 bis 2 Minuten köcheln.',
        'Oder einen Teil von Gemüse, Bohnen oder Kartoffeln zerdrücken oder pürieren und unterrühren.',
      ],
    },
  },
  {
    id: 'too-thick',
    title: { en: 'Too thick', de: 'Zu dick' },
    lines: {
      en: [
        'Stir in warm water, stock or milk, a splash at a time, until it flows as you want.',
        'Taste again: more liquid makes it less salty and less strong.',
        'Starchy dishes (rice, pasta, porridge) thicken as they stand. Loosen them just before serving.',
      ],
      de: [
        'Warmes Wasser, Brühe oder Milch einrühren, Schuss für Schuss, bis es so fließt, wie du es willst.',
        'Neu abschmecken: Mehr Flüssigkeit macht es weniger salzig und weniger kräftig.',
        'Stärkehaltiges (Reis, Nudeln, Brei) zieht nach. Erst kurz vor dem Servieren lockern.',
      ],
    },
  },
  {
    id: 'split-sauce',
    title: { en: 'Split sauce', de: 'Sauce getrennt' },
    lines: {
      en: [
        'Take it off the heat at once. Whisk in a spoonful of cold water or cream.',
        'For mayonnaise or hollandaise: put a fresh yolk or a spoonful of water in a clean bowl and whisk the split sauce in drop by drop.',
        'Cream sauces and custards: do not let them boil; a blender for a few seconds can bring them back.',
      ],
      de: [
        'Sofort vom Herd nehmen. Einen Löffel kaltes Wasser oder Sahne einrühren.',
        'Bei Mayonnaise oder Hollandaise: ein frisches Eigelb oder einen Löffel Wasser in eine saubere Schüssel geben und die getrennte Sauce tropfenweise einschlagen.',
        'Sahnesaucen und Creme: nicht kochen lassen; einige Sekunden mit dem Mixer holen sie oft zurück.',
      ],
    },
  },
  {
    id: 'burnt-bottom',
    title: { en: 'Burnt bottom', de: 'Boden angebrannt' },
    lines: {
      en: [
        'Turn off the heat. Do not stir and do not scrape the bottom.',
        'Pour or spoon the part that is not burnt into a clean pot and leave the burnt layer behind.',
        'Taste. A smoky or burnt taste stays in the food; if it does, serve less of it or start again.',
      ],
      de: [
        'Herd ausschalten. Nicht rühren und den Boden nicht abkratzen.',
        'Den nicht angebrannten Teil in einen sauberen Topf umfüllen und die angebrannte Schicht zurücklassen.',
        'Probieren. Ein Brandgeschmack bleibt im Essen; ist er da, weniger davon servieren oder neu anfangen.',
      ],
    },
  },
  {
    id: 'overcooked',
    title: { en: 'Overcooked or dry', de: 'Zu weich oder trocken' },
    lines: {
      en: [
        'Dry meat or fish: slice thin and serve in sauce, stock or with butter. Do not cook it further.',
        'Soft vegetables: mash, blend into a soup or a sauce, or fold into an omelette or a bake.',
        'Mushy rice or pasta: fry it in a pan with oil, or use it in a bake or a soup.',
      ],
      de: [
        'Trockenes Fleisch oder Fisch: dünn schneiden und in Sauce, Brühe oder mit Butter servieren. Nicht weitergaren.',
        'Zu weiches Gemüse: stampfen, zu Suppe oder Sauce pürieren oder in Omelett oder Auflauf geben.',
        'Matschiger Reis oder weiche Nudeln: in der Pfanne mit Öl braten oder im Auflauf oder in der Suppe verwenden.',
      ],
    },
  },
];
