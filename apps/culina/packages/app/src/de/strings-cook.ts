// German texts of the finder; the keys and signatures of ../strings-cook.ts. Wording never
// judges: a recipe needs something more, it is never wrong.
import type { cookStrings } from '../strings-cook';

const MONTHS = [
  'Jan.',
  'Feb.',
  'März',
  'Apr.',
  'Mai',
  'Juni',
  'Juli',
  'Aug.',
  'Sept.',
  'Okt.',
  'Nov.',
  'Dez.',
] as const;

export const cookStringsDe: typeof cookStrings = {
  title: 'Heute',
  listTitle: 'Gerichte',
  allDishes: 'Alle Gerichte',
  haveLabel: 'Nur mit dem, was da ist',
  orderLabel: 'Reihenfolge',
  orderName: 'Nach Name',
  tabUseUp: 'Zuerst verbrauchen',
  orderNotCooked: 'Lange nicht gekocht',
  rowCooked: (date: string): string => `gekocht am ${date}`,
  notCookedNone: 'Noch keines deiner Gerichte ist als gekocht vermerkt, die Liste steht nach Name.',
  orderFavourites: 'Favoriten zuerst',
  rowFavourite: 'Favorit',
  favouritesNone: 'Noch kein Gericht ist als Favorit markiert, die Liste steht nach Name.',
  ideasHeading: 'Ideen für heute',
  ideasListLabel: 'Ideen für heute',
  ideaProven: 'Bewährt',
  ideaClose: 'Neu, aber nah dran',
  ideaSeason: 'Hat Saison',
  ideasOther: 'Andere Ideen',
  ideasOtherLabel: 'Andere Ideen für heute zeigen',
  ideasFilter: (choices: string): string => `Nur Gerichte, die zu deiner Lust passen: ${choices}`,
  ago: (days: number): string =>
    days < 60 ? `vor ${Math.floor(days / 7)} Wochen` : `vor ${Math.floor(days / 30)} Monaten`,
  becomeHeading: 'Was daraus werden kann',
  becomeUses: (names: string): string => `nutzt: ${names}`,
  becomeLacks: (names: string): string => `braucht noch: ${names}`,
  becomeLacksMore: (n: number): string => `noch ${n} nötig`,
  becomeNone: 'Noch nichts in der App verwendet diese Zutaten.',
  ideaAgainKind: 'Schon gekocht',
  ideaNew: 'Noch nicht gekocht',
  agoRecent: (days: number): string =>
    days < 7 ? 'diese Woche' : days < 14 ? 'letzte Woche' : `vor ${Math.floor(days / 7)} Wochen`,
  ideaAgain: (ago: string): string => `Gekocht ${ago}`,
  ideaCook: 'Das kochen',
  ideaElse: 'Etwas anderes',
  ideaElseLabel: 'Eine andere Idee statt dieser zeigen',
  cravingsLabel: 'Wonach ist dir?',
  timeShort: { quick: 'Schnell', medium: 'Mittel', long: 'Aufwendig' },
  timeFull: {
    quick: 'Schnell · unter 30 Min.',
    medium: 'Mittel · 30 bis 60 Min.',
    long: 'Aufwendig · über 60 Min.',
  },
  timedSteps: (minutes: number): string => `${minutes} Min. in Schritten mit Zeit`,
  cravingNames: {
    quick: 'Schnell',
    cosy: 'Gemütlich',
    fresh: 'Frisch',
    crisp: 'Knusprig',
    spicy: 'Scharf',
    oven: 'Aus dem Ofen',
    soup: 'Suppe',
    sweet: 'Süß',
    meatFree: 'Ohne Fleisch',
  } as Record<string, string>,
  cravingsNearest: 'Nichts passt zu allem. Das kommt am nächsten.',
  iHaveEntry: 'Ich habe … was wird daraus?',
  iHaveHint: 'Hake an, was da ist, und sieh, was passt.',
  ideaProvenFavourite: (ago: string): string => `Ein Favorit, zuletzt gekocht ${ago}`,
  ideaProvenGood: (ago: string): string => `Es ist gut gelaufen, zuletzt gekocht ${ago}`,
  ideaProvenOwn: (ago: string): string => `Eines deiner Gerichte, zuletzt gekocht ${ago}`,
  ideaCloseOption: (name: string, option: string): string =>
    `„${name}“ ist gelungen. Diesmal mit: ${option}`,
  ideaCloseLike: (name: string, shared: string): string => `Ähnlich wie „${name}“: ${shared}`,
  ideaSeasonNames: (names: string): string => `Hat Saison: ${names}`,
  tabStock: 'Vorrat',
  backToCook: 'Zurück zu Heute',
  asOf: (date: string): string => {
    const [y, m, d] = date.split('-').map(Number);
    return `Stand ${d}. ${MONTHS[(m ?? 1) - 1]} ${y}`;
  },
  // Filters
  filtersLabel: 'Filter',
  roleLabel: 'Deckt die Rolle ab',
  roleAny: 'Jede Rolle',
  lackingLabel: 'Anzeigen',
  lackingOptions: {
    0: 'Nur vollständige',
    1: 'Bis zu 1 Zutat dazu',
    2: 'Bis zu 2 Zutaten dazu',
    3: 'Bis zu 3 Zutaten dazu',
  },
  // Entries
  listLabel: 'Was der Vorrat hergibt',
  dishesHeading: 'Gerichte',
  partsHeading: 'Komponenten und Verhältnisse',
  partsListLabel: 'Komponenten und Verhältnisse, die der Vorrat hergibt',
  originWord: { own: 'eigenes', shipped: 'mitgeliefert' },
  complete: 'vollständig',
  lacks: (n: number): string => `noch ${n} nötig`,
  kind: { component: 'Komponente', dish: 'Gericht', template: 'Verhältnis', classic: 'Klassiker' },
  daysLeft: (days: number): string => (days === 1 ? 'noch 1 Tag' : `noch ${days} Tage`),
  useByToday: 'heute verbrauchen',
  pastUseBy: 'Datum überschritten',
  reasonUses: (item: string, daysLeft: number): string =>
    daysLeft < 0
      ? `nutzt ${item}, Datum überschritten`
      : daysLeft === 0
        ? `nutzt ${item}, heute verbrauchen`
        : `nutzt ${item}, noch ${daysLeft === 1 ? '1 Tag' : `${daysLeft} Tage`}`,
  reasonNoDate: 'ohne Verbrauchsdatum',
  reasonRoles: (roles: string): string => `Rollen: ${roles}`,
  reasonNoRoles: 'keine Rollen erfasst',
  // Ein Substantiv behält im Satz seinen großen Anfangsbuchstaben ("deckt Fett, Mehl ab").
  roleInSentence: (label: string): string => `${label}`,
  lacksHeading: 'Noch nötig',
  lacksShort: (name: string, have: string, need: string): string =>
    `${name} (${have} im Vorrat, ${need} nötig)`,
  lacksOtherState: (name: string): string => `${name} (im Vorrat, in anderem Zustand)`,
  substitution: (substitute: string, asked: string): string => `mit ${substitute} statt ${asked}`,
  throughGroup: (inStock: string, asked: string): string =>
    `${inStock} im Vorrat zählt für ${asked}`,
  throughPart: (whole: string, part: string): string => `${part} aus ${whole} im Vorrat`,
  amountUnknown: (name: string): string => `${name} ist im Vorrat; wie viel, ist nicht bekannt.`,
  offer: (invite: string, names: string): string => `Du könntest ${invite} ergänzen: ${names}`,
  openLabel: (name: string): string => `${name} öffnen`,
  // "Needs" (the native Linux app)
  needsHeading: 'Braucht',
  notInCatalogue: (names: string): string =>
    `Noch nicht im Katalog, deshalb nicht gezählt: ${names}`,
  // Start from one ingredient
  startSummary: 'Von einer Zutat ausgehen',
  startHint:
    'Eigene Komponenten und Gerichte, die sie verwenden, oder etwas, wofür sie einspringen kann.',
  startStock: 'Aus dem Vorrat',
  startSearchLabel: 'In deinen Zutaten suchen',
  startFound: 'Gefundene Zutaten',
  startNone: 'Keine deiner Zutaten hat diesen Namen.',
  startNoStock: 'Noch nichts angehakt, such also nach dem Namen.',
  startFoundThrough: (name: string): string => `auch ${name} genannt`,
  withHeading: (name: string): string => `Was ${name} verwendet`,
  withNote:
    'Nur eigene Komponenten und Gerichte, die sie oder einen Ersatz dafür verwenden, unabhängig vom Filter für Gerichte.',
  withClear: 'Alles zeigen',
  withUnknown: 'Diese Zutat ist nicht mehr in deinem Notizbuch.',
  // Empty states
  emptyNothingTicked: 'Noch nichts angehakt, daher gibt es nichts zum Kochen.',
  tickLink: 'Vorrat anhaken',
  emptyNoNotebook: 'Dein Notizbuch hat noch keine Komponenten oder Gerichte.',
  addComponent: 'Komponente anlegen',
  importLink: 'Rezept importieren',
  emptyNoMatch: 'Nichts passt zu dieser Auswahl.',
  emptyNothingRelated: 'Nichts in deinem Notizbuch verwendet bisher, was angehakt ist.',
  nearestHeading: 'Die nächsten',
  nearest: (name: string, lacks: string): string => `${name} braucht noch ${lacks}`,
  // Zuerst verbrauchen, als Reihenfolge der einen Liste
  useUpNoDates:
    'Noch kein Eintrag hat ein Verbrauchsdatum. Das Datum lässt sich am Eintrag ergänzen.',
  problem:
    'Die Suche konnte das Notizbuch nicht lesen: Eine Zutat hat eine übergeordnete Zutat, die nicht da ist oder eine Schleife bildet.',
  storeProblem: 'Das Notizbuch ließ sich nicht öffnen, deshalb kann nichts gefunden werden.',
};
