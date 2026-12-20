// German texts of "What it may still need"; the keys and signatures of ../strings-taste.ts.
import type { tasteStrings } from '../strings-taste';

export const tasteStringsDe: typeof tasteStrings = {
  heading: 'Was noch guttun kann',
  empty: 'Füge eine Zutat hinzu, dann steht hier, was ihrem Geschmack noch guttun kann.',
  loading: 'Aromadaten werden geladen …',
  notLoaded: 'Die Aromadaten konnten nicht geladen werden, darum gibt es keinen Vorschlag.',
  covered:
    'Es hat Saures, Salziges, Herzhaftes, Frisches, Fettiges, Süßes, Scharfes und Knuspriges.',
  words: {
    sour: { ask: 'Flach oder schwer?', add: 'etwas Saures' },
    salty: { ask: 'Lasch?', add: 'etwas Salziges' },
    umami: { ask: 'Dünn?', add: 'etwas Herzhaftes' },
    fresh: { ask: 'Schwer oder dumpf?', add: 'etwas Frisches' },
    fat: { ask: 'Trocken oder scharf?', add: 'etwas Fett' },
    sweet: { ask: 'Herb oder sauer?', add: 'einen Hauch Süße' },
    hot: { ask: 'Zu mild?', add: 'etwas Schärfe' },
    crunchy: { ask: 'Alles weich?', add: 'etwas Knuspriges' },
  },
  short: {
    sour: 'sauer',
    salty: 'salzig',
    umami: 'herzhaft',
    fresh: 'frisch',
    fat: 'reichhaltig',
    sweet: 'süß',
    hot: 'scharf',
    crunchy: 'knusprig',
    covered: 'alles drin',
    loading: 'wird geladen …',
    notLoaded: 'nicht geladen',
  },
  hint: (ask, add, list) => `${ask} Probiere ${add}: ${list}.`,
  hintBare: (ask, add) => `${ask} Probiere ${add}.`,
  offer: (name, goesWith) => (goesWith === '' ? name : `${name} (passt zu ${goesWith})`),
  or: 'oder',
  unknown: (names) => `Nicht in der Tabelle, darum nicht mitgezählt: ${names}.`,
  basis:
    'Eine Einschätzung dieser App, von einem KI-Modell geschrieben. Niemand hat es nachgekocht.',
  measured: (names) =>
    `Süß, sauer, bitter, herzhaft und salzig bei ${names}: von einem geschulten Geschmackspanel gemessen (Wageningen University, Taste, Fat and Texture Database, CC BY-SA 4.0).`,
  basisRest:
    'Alles andere ist eine Einschätzung dieser App, von einem KI-Modell geschrieben. Niemand hat es nachgekocht.',
  presence: 'Sie weiß, was eine Zutat mitbringt, nicht wie viel davon in der Pfanne ist.',
  filter: 'Bei „Ohne Fleisch und Fisch“ werden nur Zutaten ohne Fleisch und Fisch vorgeschlagen.',
  filterLeftOut: 'Eine Zutat, die der Katalog nicht einordnen kann, bleibt weg.',
};
