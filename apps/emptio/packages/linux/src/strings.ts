// The texts only the native app has; everything else is the web app's, and the style, the spaces,
// joining, the sync status words and the support link are shared with the other native apps
// (`@nexumia-de/gjs/texts`).
import { sharedDe, sharedEn, type SharedTexts } from '@nexumia-de/gjs/texts';

export interface NativeStrings extends SharedTexts {
  menu: { categories: string; preferences: string; about: string };
  /** The categories page: a row says a starting category is hidden; the row that adds one. */
  categories: { hidden: string; add: string };
  /**
   * The pages of the recognised words: header capitalisation for titles and buttons, no trailing
   * period on a single sentence; the rest is the web app's (`words`).
   */
  words: {
    title: string;
    subtitle: string;
    own: string;
    none: string;
    builtIn: string;
    builtInIntro: string;
    add: string;
    newWord: string;
    word: string;
    needed: string;
    added: (word: string, category: string) => string;
    removed: (word: string) => string;
  };
  spacesIntro: string;
  comments: string;
}

export const nativeEn: NativeStrings = {
  ...sharedEn,
  menu: { categories: 'Categories', preferences: 'Preferences', about: 'About Shopping List' },
  categories: { hidden: 'Hidden', add: 'Add Category' },
  words: {
    title: 'Recognised Words',
    subtitle: 'Which category a new entry gets',
    own: 'Your Words',
    none: 'No words of your own yet',
    builtIn: 'Built-in Words',
    builtInIntro: 'To move one, add it as your word with another category',
    add: 'Add Word',
    newWord: 'New Word',
    word: 'Word',
    needed: 'Type a word first',
    added: (word, category) => `${word} added to ${category}`,
    removed: (word) => `${word} removed`,
  },
  spacesIntro:
    'A space is a household, or this device alone. Each space has its own list. A space can be created here; it is shared from the Household app in a browser, and this app joins one by its invitation link.',
  comments: 'The household’s shopping list with priorities, kept on this device',
};

export const nativeDe: NativeStrings = {
  ...sharedDe,
  menu: { categories: 'Kategorien', preferences: 'Einstellungen', about: 'Info zu Einkaufsliste' },
  categories: { hidden: 'Ausgeblendet', add: 'Kategorie hinzufügen' },
  words: {
    title: 'Erkannte Wörter',
    subtitle: 'Welche Kategorie ein neuer Eintrag bekommt',
    own: 'Eigene Wörter',
    none: 'Noch keine eigenen Wörter',
    builtIn: 'Eingebaute Wörter',
    builtInIntro:
      'Um eines zu verschieben, lässt es sich als eigenes Wort mit einer anderen Kategorie hinzufügen',
    add: 'Wort hinzufügen',
    newWord: 'Neues Wort',
    word: 'Wort',
    needed: 'Bitte zuerst ein Wort eingeben',
    added: (word, category) => `${word} kommt zu ${category}`,
    removed: (word) => `${word} entfernt`,
  },
  spacesIntro:
    'Ein Raum ist ein Haushalt oder dieses Gerät allein. Jeder Raum hat seine eigene Liste. Ein Raum kann hier angelegt werden; geteilt wird er in der App Haushalt im Browser, und diese App tritt einem über seinen Einladungslink bei.',
  comments: 'Die Einkaufsliste des Haushalts mit Dringlichkeit, auf diesem Gerät gespeichert',
};
