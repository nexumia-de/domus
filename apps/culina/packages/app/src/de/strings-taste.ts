// German texts of "What it may still need"; the keys and signatures of ../strings-taste.ts.
import type { tasteStrings } from '../strings-taste';

export const tasteStringsDe: typeof tasteStrings = {
  heading: 'Was noch guttun kann',
  empty: 'Füge eine Zutat hinzu, dann steht hier, was ihrem Geschmack noch guttun kann.',
  loading: 'Aromadaten werden geladen …',
  notLoaded: 'Die Aromadaten konnten nicht geladen werden, darum gibt es keinen Vorschlag.',
  covered: 'Etwas Saures, Salziges, Herzhaftes und Frisches ist schon drin.',
  words: {
    sour: { none: 'Noch nichts Saures.', when: 'Wenn es flach oder schwer schmeckt' },
    salty: { none: 'Noch nichts Salziges.', when: 'Wenn es lasch schmeckt' },
    umami: { none: 'Noch nichts Herzhaftes (Umami).', when: 'Wenn es dünn schmeckt' },
    fresh: { none: 'Noch nichts Frisches.', when: 'Wenn es schwer oder dumpf schmeckt' },
  },
  short: {
    sour: 'sauer',
    salty: 'salzig',
    umami: 'herzhaft',
    fresh: 'frisch',
    covered: 'sauer, salzig, herzhaft und frisch sind drin',
    loading: 'wird geladen …',
    notLoaded: 'nicht geladen',
  },
  hint: (none, when, list) => `${none} ${when}, probiere ${list}.`,
  hintBare: (none) => `${none} Nichts in der Tabelle passt zu dem, was in der Pfanne ist.`,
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
