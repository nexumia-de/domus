// German texts of the variety view; the keys and signatures of ../strings-variety.ts.
import type { varietyStrings } from '../strings-variety';

export const varietyStringsDe: typeof varietyStrings = {
  title: 'Vielfalt',
  intro:
    'Was die vermerkten Kochtage über dein Kochen sagen. Ein Gericht zählt einmal, mit dem Tag, an dem du es zuletzt gekocht hast.',
  emptyNone:
    'Noch kein Gericht ist als gekocht vermerkt. Sobald du eines vermerkst, zeigt diese Seite, was dein Kochen abdeckt.',
  emptyFiltered: 'Keines der Gerichte, die deine Wahl zeigt, ist als gekocht vermerkt.',
  yearHeading: 'In den letzten 12 Monaten',
  yearNone: 'In den letzten 12 Monaten ist kein Gericht als gekocht vermerkt.',
  cuisines: 'Küchen',
  frames: 'Zusammengestellt',
  techniques: 'Techniken',
  listLabel: (kind: string, period: string): string => `${kind}, ${period}`,
  longHeading: 'Lange nicht gekocht',
  longIntro:
    'Schon einmal gekocht, aber nicht in den letzten 3 Monaten. Jeder Eintrag öffnet die Gerichte, für die er steht.',
  longNone:
    'Nichts zu zeigen: was du schon gekocht hast, hast du in den letzten 3 Monaten wieder gekocht.',
  lastCooked: (ago: string): string => `zuletzt gekocht ${ago}`,
  openLabel: (name: string, ago: string): string =>
    `${name}, zuletzt gekocht ${ago}: Gerichte zeigen`,
};
