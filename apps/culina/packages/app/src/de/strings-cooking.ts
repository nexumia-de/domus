// German texts of "What I have" and "Cooking now"; the keys and signatures of ../strings-cooking.ts. Wording never
// judges: eine Zutat passt weniger, nie falsch, und keine Daten sind kein schlechtes Passen.
import type { cookingStrings } from '../strings-cooking';

export const cookingStringsDe: typeof cookingStrings = {
  title: 'Ich koche gerade',
  have: {
    title: 'Was ich habe',
    intro:
      'Hake an, was du hast, und sieh, was daraus werden kann. Nichts davon wird in deinen Vorrat geschrieben.',
    panHeading: 'Angehakt',
    panListLabel: 'Angehakte Zutaten',
    remove: (name: string): string => `${name} nicht mehr anhaken`,
    removed: (name: string): string => `${name} ist nicht mehr angehakt.`,
    startedOver: 'Es ist nichts mehr angehakt.',
    listLabel: 'Zutaten danach, wie gut sie zu dem passen, was du hast',
    addLead: 'Anhaken:',
    panUnknown: 'Die Aromadaten kennen nichts davon, darum lässt sich kein Passen zeigen.',
  },
  startersHeading: 'Häufige Zutaten',
  added: (name: string): string => `${name} ist angehakt.`,
  cookWith: 'Damit kochen',
  backToHave: 'Zurück zu Was ich habe',
  foundHeading: 'Gefundene Zutaten',
  mineWith: (name: string): string => `Was von mir ${name} verwendet`,
  intro:
    'Hake an, was in der Pfanne ist. Die Liste zeigt, wie gut jede Zutat dazu passt. Nichts davon wird in deinen Vorrat geschrieben.',
  panHeading: 'In der Pfanne',
  panEmpty: 'Noch nichts in der Pfanne. Tippe unten eine Zutat an oder suche eine.',
  panOrder: 'In der Reihenfolge, in der sie in die Pfanne kommen, soweit die App es weiß.',
  panListLabel: 'Zutaten in der Pfanne',
  remove: (name: string): string => `${name} aus der Pfanne nehmen`,
  removed: (name: string): string => `${name} ist nicht mehr in der Pfanne.`,
  undo: 'Rückgängig',
  startOver: 'Neu anfangen',
  startedOver: 'Die Pfanne ist leer.',
  saveAsDish: 'Als Gericht speichern',
  saveProblem: 'Das Gericht konnte nicht angelegt werden: die Zutaten ließen sich nicht speichern.',
  searchLabel: 'Zutat suchen',
  listHeading: 'Was dazu passt',
  listLabel: 'Zutaten danach, wie gut sie zur Pfanne passen',
  panUnknown: 'Die Aromadaten kennen nichts aus der Pfanne, darum lässt sich kein Passen zeigen.',
  bands: {
    strong: 'Passt sehr gut',
    some: 'Passt gut',
    maybe: 'Könnte passen',
    little: 'Passt wenig',
    none: 'Keine Daten',
  },
  sections: {
    strong: 'Passt sehr gut',
    some: 'Passt gut',
    maybe: 'Könnte passen',
    rest: 'Alles andere',
  },
  restHeading: 'Passt wenig oder keine Daten',
  oneList: 'Alles in einer Liste, nach Passung',
  groupCount: (n: number): string => `${n} ${n === 1 ? 'Zutat' : 'Zutaten'}`,
  rowWith: (names: string): string => `teilt Aroma mit ${names}`,
  rowProven: (names: string): string => `passt zu ${names}`,
  addLead: 'In die Pfanne geben:',
  grouped:
    'Lebensmittel, die die Aromadaten nicht unterscheiden, etwa die Sorten Milch, stehen nur einmal da. Die Suche findet jedes davon.',
  noMatch: 'Keine Zutat hat diesen Namen.',
  more: (n: number): string => `${n} weitere zeigen`,
  filterOn: 'Ohne Fleisch und Fisch ist an: Fleisch und Fisch werden nicht angeboten.',
  filterUnknown: (n: number): string =>
    `${n} ${n === 1 ? 'Zutat, bei der' : 'Zutaten, bei denen'} der Katalog es nicht sagen kann, ${n === 1 ? 'wird' : 'werden'} ebenfalls nicht angeboten.`,
  filterWhere: 'Du kannst es im Filter der Gerichte ändern.',
  basis:
    'Passt sehr gut und gut: das kombinieren Köche üblicherweise. „Könnte passen“ kommt aus gemeinsamen Aromastoffen.',
};
