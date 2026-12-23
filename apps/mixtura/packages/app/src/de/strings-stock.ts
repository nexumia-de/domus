// German texts of the stock panel; the keys and arguments of ../screens/spec/stock-strings.ts.
import type { Texts } from '../lang';
import type { stockStringsEn } from '../screens/spec/stock-strings';

export const stockStringsDe: Texts<typeof stockStringsEn> = {
  title: 'Vorrat',
  tagMakeable: 'Machbar',
  tagSubstitute: 'Mit Ersatz',
  tagMissing: (names) => `Fehlt: ${names}`,
  tagMissingMany: (n) => `${n} Zutaten fehlen`,
  tagUnknown: 'Enthält eine Zutat, die nicht in deinen Daten ist',
  none: 'Noch ist nichts als im Vorrat markiert. Markiere, was du hast, und du siehst, was dieser Drink braucht.',
  openStock: 'Vorrat öffnen',
  have: (by, asked) => (asked ? `Da: ${by} (${asked})` : `Da: ${by}`),
  prepared: (name) => `Aus deinem Vorrat gemacht: ${name}`,
  substitute: (by, forName) => `Ersatz: ${by} für ${forName}`,
  missing: (name) => `Fehlt: ${name}`,
  missingParts: (names) => `Fehlende Teile: ${names}`,
  optionalMissing: (name) => `Nicht im Vorrat: ${name} (optional)`,
  unknown: (id) => `Nicht in deinen Daten: ${id}`,
  mark: (name) => `Als im Vorrat markieren: ${name}`,
  markShort: 'Ist im Vorrat',
  marked: (name) => `${name} ist im Vorrat`,
  buyNext: 'Nächster Kauf',
  buyNextAria: (name) => `Nächster Kauf: ${name} öffnen`,
  readOnly: 'Der Vorrat lässt sich nicht ändern, weil die Daten nicht geöffnet werden konnten.',
};
