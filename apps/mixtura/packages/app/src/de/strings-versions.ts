// German texts of the versions, diff and family screens; the keys and arguments of
// ../screens/versions/strings.ts.
import type { Texts } from '../lang';
import type { versionStringsEn } from '../screens/versions/strings';

const changes = (n: number): string => `${n} ${n === 1 ? 'Änderung' : 'Änderungen'}`;
const riffs = (n: number): string => `${n} ${n === 1 ? 'Abwandlung' : 'Abwandlungen'}`;

export const versionStringsDe: Texts<typeof versionStringsEn> = {
  riffOf: (name) => `Abwandlung von ${name}`,
  parentGone: 'Vorgänger nicht vorhanden',
  versionsLink: (n) => `Versionen (${n})`,
  familyLink: (n) => (n === 0 ? 'Familie' : `Familie (${riffs(n)})`),
  riff: 'Abwandeln',
  riffAria: (name) => `Abwandeln: ein neuer Drink, der als Kopie von ${name} beginnt`,
  saveAsRiff: 'Als Abwandlung speichern',
  saveAsRiffAria: 'Als Abwandlung speichern: aus den getauschten Zeilen einen neuen Drink machen',

  title: 'Versionen',
  titleOf: (name) => `${name}: Versionen`,
  versionLine: (n) => `Version ${n}`,
  newest: 'Neueste',
  noNote: 'Keine Notiz',
  choose: (n) => `Version ${n} zum Vergleichen wählen`,
  compare: 'Vergleichen',
  compareHint: 'Wähle zwei Versionen, um sie zu vergleichen.',
  compareOne: 'Wähle noch eine Version.',
  onlyOne: 'Das ist die erste Version.',
  onlyOneEdit: 'Bearbeiten',
  statusHistory: 'Verlauf des Status',
  statusChanged: (status, date) => `Status „${status}“ seit ${date}`,
  summaryNone: 'Erste Version',
  noChangesCap: 'Keine Änderungen',
  summary: changes,
  notFound: 'Diese Version gibt es nicht',
  notFoundText: 'Der Drink hat keine solche Version.',
  openList: 'Alle Versionen',

  readOnly: (n, newest) =>
    n === newest
      ? `Version ${n} ist die neueste. Hier lässt sie sich nicht ändern; „Bearbeiten“ speichert eine neue Version.`
      : `Version ${n} von ${newest}. Frühere Versionen lassen sich nur lesen.`,
  restore: 'Als neue Version zurückholen',
  restoreShort: 'Zurückholen',
  restoreAria: (n) => `Version ${n} als neue Version zurückholen`,
  restoredNote: (n) => `Zurückgeholt aus v${n}`,
  restored: (name, n, version) => `v${n} von ${name} als Version ${version} zurückgeholt`,
  restoreFailed: (reason) => `Nicht zurückgeholt: ${reason}`,
  notePrefix: 'Notiz',

  diffTitle: (a, b) => `Version ${a} bis ${b}`,
  identical: 'Keine Unterschiede.',
  added: 'Neu',
  removed: 'Entfernt',
  changed: 'Geändert',
  changedIngredient: (from, to) => `${from} zu ${to}`,
  changedAmount: (from, to) => `${from} zu ${to}`,
  field: {
    name: 'Name',
    template: 'Vorlage',
    method: 'Methode',
    glass: 'Glas',
    garnish: 'Garnitur',
    notes: 'Notizen',
  },
  fieldNone: 'keine Angabe',
  fieldChange: (label, from, to) => `${label}: ${from} zu ${to}`,
  lineFlag: { optional: 'optional', required: 'nicht optional' },
  lineChange: {
    optional: (now) => (now ? 'jetzt optional' : 'nicht mehr optional'),
    role: 'Rolle geändert',
    note: 'Notiz geändert',
    substitutes: 'Ersatz geändert',
  },
  figures: 'Werte',
  figureRow: (name, before, after, delta) =>
    delta ? `${name}: ${before} zu ${after} (${delta})` : `${name}: ${before} zu ${after}`,
  figureUnknown: 'keine Angabe',
  versionOf: (n) => `v${n}`,

  familyTitle: 'Familie',
  familyOf: (name) => `${name}: Familie`,
  parents: 'Entstanden aus',
  thisDrink: 'Dieser Drink',
  riffs: 'Abwandlungen',
  siblings: 'Weitere Abwandlungen desselben Drinks',
  noRelatives: 'Noch keine verwandten Drinks.',
  noRiffs: 'Noch keine Abwandlungen.',
  missingParent:
    'Der Drink, aus dem dieser entstand, ist nicht mehr da. Die Abwandlung behält ihren Inhalt und ihre Notiz.',
  cycle: (ids) => `Die Familie enthält einen Kreis (${ids}), deshalb endet die Kette dort.`,
  noChanges: 'keine Änderungen',
  adds: (text) => `neu: ${text}`,
  removes: (text) => `ohne ${text}`,
  oneChange: 'eine Änderung',
  nChanges: changes,
  riffCount: riffs,
  openDrink: (name) => `${name} öffnen`,
  compareWithParent: 'Mit dem Vorgänger vergleichen',
};
