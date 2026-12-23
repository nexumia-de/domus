// German texts of the batches on the Stock screen; the keys and arguments of
// ../screens/stock/batch-strings.ts.
import type { Texts } from '../lang';
import type { batchStringsEn } from '../screens/stock/batch-strings';
import { dateDe } from '../written';

export const batchStringsDe: Texts<typeof batchStringsEn> = {
  nearTitle: 'Ansätze kurz vor ihrem Datum',
  nearNote:
    'Von dir gemacht, mit der Haltbarkeit, die du eingetragen hast. Prüf sie, bevor du sie verwendest.',
  more: (n) => (n === 1 ? 'und 1 weiterer Ansatz im Vorrat' : `und ${n} weitere Ansätze im Vorrat`),
  count: (n) => `${n} ${n === 1 ? 'Ansatz' : 'Ansätze'}`,
  button: 'Ansätze',
  buttonAria: (name) => `Ansätze von ${name}`,
  title: (name) => `Ansätze von ${name}`,
  close: 'Schließen',
  none: 'Kein Ansatz im Vorrat. Trag den Tag ein, an dem du einen gemacht hast, und du siehst, wie lange er hält.',
  listLabel: 'Ansätze im Vorrat',
  addTitle: 'Ansatz eintragen',
  dateLabel: 'Gemacht am',
  add: 'Ansatz eintragen',
  madeToday: 'Heute gemacht',
  madeTodayAria: (name) => `Heute gemacht: ${name}`,
  usedUp: 'Aufgebraucht',
  usedUpAria: (date) => `Aufgebraucht: der Ansatz vom ${dateDe(date)}`,
  dateMissing: 'Wähle den Tag, an dem du ihn gemacht hast.',
  dateFuture: 'Ein Ansatz kann nicht in der Zukunft gemacht sein.',
  added: (name, date) => `Ansatz von ${name} vom ${dateDe(date)} eingetragen`,
  already: (date) => `Ein Ansatz vom ${dateDe(date)} ist schon eingetragen.`,
  usedUpToast: (name, date) =>
    `${name}: Der Ansatz vom ${dateDe(date)} ist als aufgebraucht eingetragen`,
  readOnly: 'Ansätze lassen sich nicht eintragen, weil die Daten nicht geöffnet werden konnten.',
};
