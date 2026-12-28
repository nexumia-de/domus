// German texts of the hand-over on a dish's page; the keys and signatures of
// ../strings-handover.ts. The sister app is "Einkaufsliste" in German.
import { handOverTexts } from '@nexumia-de/list';
import type { handOverStrings } from '../strings-handover';

export const handOverStringsDe: typeof handOverStrings = {
  ...handOverTexts.de,
  lacking: {
    none: (n: number): string =>
      n === 1
        ? 'Laut Vorrat ist dafür noch 1 Zutat nötig.'
        : `Laut Vorrat sind dafür noch ${n} Zutaten nötig.`,
    some: (n: number, listed: number): string =>
      `Laut Vorrat ${n === 1 ? 'ist' : 'sind'} dafür noch ${n} ${n === 1 ? 'Zutat' : 'Zutaten'} nötig, ${listed} davon wie jetzt gebraucht auf der Einkaufsliste.`,
    done: (n: number): string =>
      n === 1
        ? 'Die 1 Zutat, die laut Vorrat dafür nötig ist, steht auf der Einkaufsliste.'
        : `Die ${n} Zutaten, die laut Vorrat dafür nötig sind, stehen auf der Einkaufsliste.`,
  },
  needed: {
    none: (n: number): string => `Dafür braucht es ${n} ${n === 1 ? 'Zutat' : 'Zutaten'}.`,
    some: (n: number, listed: number): string =>
      `Dafür braucht es ${n} ${n === 1 ? 'Zutat' : 'Zutaten'}, ${listed} davon wie jetzt gebraucht auf der Einkaufsliste.`,
    done: (n: number): string =>
      n === 1
        ? 'Die 1 Zutat dafür steht auf der Einkaufsliste.'
        : `Die ${n} Zutaten dafür stehen auf der Einkaufsliste.`,
  },
  loadProblem: 'Das ließ sich nicht öffnen. Bitte noch einmal versuchen.',
  updated: 'Cook’s Workbench wurde aktualisiert. Lade die App neu, um die Einkaufsliste zu nutzen.',
  heading: 'Für die Einkaufsliste',
  linesLabel: 'Was auf die Einkaufsliste kommt',
  untick: 'Nimm den Haken weg, wo du etwas schon hast.',
  usualHeading: 'Meist schon in der Küche: hake an, was du brauchst',
  freeHeading: 'Nicht im Katalog, ohne Menge',
  notSynced:
    'Die Einkaufsliste ließ sich zuletzt nicht abgleichen. Was daraufkommt, bleibt auf diesem Gerät, bis es wieder geht.',
  confirm: (n: number): string => `${n} auf die Liste setzen`,
  cancel: 'Abbrechen',
  differ: (n: number): string =>
    n === 1
      ? 'Bei 1 davon hat die Liste eine andere Menge, als das Gericht jetzt braucht; die Liste blieb unverändert.'
      : `Bei ${n} davon hat die Liste eine andere Menge, als das Gericht jetzt braucht; die Liste blieb unverändert.`,
  differLabel: 'Mengen auf der Liste und jetzt gebraucht',
  difference: (name: string, listed: string | undefined, asked: string, own?: string): string =>
    `${name}: auf der Liste ${listed ?? 'ohne Menge'}${own === undefined ? '' : `, davon ${own} für dieses Gericht`}, jetzt gebraucht ${asked}`,
  open: 'Einkaufsliste öffnen',
  undo: 'Rückgängig',
};
