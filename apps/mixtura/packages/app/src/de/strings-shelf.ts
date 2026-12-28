// German texts of the batch card; the keys and arguments of ../screens/spec/shelf-strings.ts.
import type { Texts } from '../lang';
import type { shelfStringsEn } from '../screens/spec/shelf-strings';
import { dateDe } from '../written';

const days = (n: number): string => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;

export const shelfStringsDe: Texts<typeof shelfStringsEn> = {
  title: 'Dein Ansatz',
  shelfLife: (n) => `Haltbarkeit: ${days(n)}`,
  limitedBy: (name) => `begrenzt durch ${name}`,
  noShelfLife: 'Keine Haltbarkeit eingetragen. Unter „Bearbeiten“ kannst du eine angeben.',
  storage: (text) => `Aufbewahrung: ${text}`,
  noBatch:
    'Kein Ansatz eingetragen. Trag ein, wann du ihn gemacht hast, und du siehst, wie lange er hält.',
  madeOn: (made, useBy) =>
    useBy === undefined
      ? `Gemacht am ${dateDe(made)}`
      : `Gemacht am ${dateDe(made)} · haltbar bis ${dateDe(useBy)}`,
  fresh: (left) => `Noch haltbar, ${days(left)} übrig`,
  useSoon: (left) =>
    left === 0
      ? 'Bald verbrauchen: Heute ist der letzte Tag der Haltbarkeit'
      : `Bald verbrauchen: noch ${days(left)}`,
  past: (n) =>
    `${days(n)} über dem Datum, das du angegeben hast. Prüf den Ansatz, bevor du ihn verwendest.`,
  unknown: 'Keine Haltbarkeit eingetragen, also kein Datum zum Vergleichen.',
  invalid: 'Das Herstellungsdatum ist kein Datum.',
  alreadyRecorded: 'Ein Ansatz von diesem Tag ist schon eingetragen.',
  otherBatches: (n) =>
    n === 1
      ? 'Noch 1 weiterer Ansatz im Vorrat, siehe Vorrat. Diese Karte zeigt den neuesten.'
      : `Noch ${n} weitere Ansätze im Vorrat, siehe Vorrat. Diese Karte zeigt den neuesten.`,
  madeThis: 'Hab ich gemacht',
  madeThisAria: (name) => `Hab ich gemacht: ${name}, heute`,
  otherDay: 'An einem anderen Tag gemacht',
  dateLabel: 'Gemacht am',
  setDate: 'Datum übernehmen',
  usedUp: 'Aufgebraucht',
  usedUpAria: (name) => `Aufgebraucht: ${name}`,
  recorded: (name, date) => `${name}: als am ${dateDe(date)} gemacht eingetragen`,
  usedUpToast: (name) => `${name} als aufgebraucht eingetragen`,
  readOnly: 'Ansätze lassen sich nicht eintragen, weil die Daten nicht geöffnet werden konnten.',
};
