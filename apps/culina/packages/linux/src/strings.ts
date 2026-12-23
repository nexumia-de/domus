// The texts only the native app has, English and German; everything about a dish, a step and
// the finder is the web app's own (`strings` of `@culina/app/core`), and the style, the spaces,
// joining and the sync status words are shared with the other native apps (packages/gjs).
import { sharedDe, sharedEn, type SharedTexts } from '@nexumia-de/gjs/texts';

export interface Texts extends SharedTexts {
  appName: string;
  menu: { preferences: string; about: string };
  dishes: (n: number) => string;
  dish: { portions: string; ingredients: string; method: string; source: string; cook: string };
  cook: {
    done: string;
    stepOf: (n: number, total: number) => string;
    open: string;
  };
  stock: {
    title: string;
    search: string;
    atHand: (n: number) => string;
    hint: string;
    none: string;
    more: (n: number) => string;
    ticked: (name: string) => string;
    unticked: (name: string) => string;
    undo: string;
  };
  preferencesText: { spacesIntro: string };
  /** "Your staples": the row on Stock and what "It's gone" does (the rest is the web app's text). */
  staples: {
    count: (n: number, gone: number) => string;
    gone: string;
    goneOnDevice: string;
  };
  failure: SharedTexts['failure'] & { store: string; content: string };
  about: { comments: string; data: string; dataNotice: string };
}

export const textsEn: Texts = {
  ...sharedEn,
  appName: "Cook's Workbench",
  menu: { preferences: 'Preferences', about: "About Cook's Workbench" },
  dishes: (n) => (n === 1 ? '1 dish' : `${n} dishes`),
  dish: {
    portions: 'Portions',
    ingredients: 'Ingredients',
    method: 'Method',
    source: 'Source',
    cook: 'Cook step by step',
  },
  cook: {
    done: 'Done cooking',
    stepOf: (n, total) => `Step ${n} of ${total}`,
    open: 'Cooking',
  },
  stock: {
    title: 'Stock',
    search: 'Search ingredients',
    atHand: (n) => `${n} in stock`,
    hint: 'Search by name and switch on what is in the kitchen. A switch is saved at once.',
    none: 'No ingredient has that name',
    more: (n) => `${n} more match. Narrow the search.`,
    ticked: (name) => `${name} is in stock`,
    unticked: (name) => `${name} is no longer in stock`,
    undo: 'Undo',
  },
  preferencesText: {
    spacesIntro:
      'A space is a household, or this device alone. Each space has its own stock. A space can be created here; it is shared from the Household app in a browser, and this app joins one by its invitation link.',
  },
  staples: {
    count: (n, gone) => (gone === 0 ? `${n} set up` : `${n} set up, ${gone} gone`),
    gone: '“It’s gone” puts a staple on the shopping list; once it is bought there it counts as there again',
    goneOnDevice:
      '“It’s gone” takes a staple out until you say it is there again. In a shared space it also goes on the shopping list.',
  },
  failure: {
    ...sharedEn.failure,
    store: 'The data on this device could not be read',
    content: 'The built-in dish data is damaged',
  },
  about: {
    comments: 'Classic dishes step by step, and what you can cook. Kept on this device.',
    data: 'Dish and ingredient data',
    dataNotice:
      'Ingredients: USDA FoodData Central (SR Legacy), CC0 1.0 Universal; German names from Wikidata (CC0 1.0) and the project (AGPL-3.0-or-later).\n\nClassic dishes follow the sources they name (author, title, year, link and licence are shown on each dish under "Source"); the method is written in our own words.\n\nTechnique notes are written in our own words from the textbooks they name.',
  },
};

export const textsDe: Texts = {
  ...sharedDe,
  appName: "Cook's Workbench",
  menu: { preferences: 'Einstellungen', about: "Info zu Cook's Workbench" },
  dishes: (n) => (n === 1 ? '1 Gericht' : `${n} Gerichte`),
  dish: {
    portions: 'Portionen',
    ingredients: 'Zutaten',
    method: 'Zubereitung',
    source: 'Quelle',
    cook: 'Schritt für Schritt kochen',
  },
  cook: {
    done: 'Fertig gekocht',
    stepOf: (n, total) => `Schritt ${n} von ${total}`,
    open: 'Kochen',
  },
  stock: {
    title: 'Vorrat',
    search: 'Zutaten suchen',
    atHand: (n) => `${n} im Vorrat`,
    hint: 'Nach dem Namen suchen und anschalten, was in der Küche ist. Ein Schalter wird sofort gespeichert.',
    none: 'Keine Zutat hat diesen Namen',
    more: (n) => `${n} weitere passen. Die Suche eingrenzen.`,
    ticked: (name) => `${name} ist im Vorrat`,
    unticked: (name) => `${name} ist nicht mehr im Vorrat`,
    undo: 'Rückgängig',
  },
  preferencesText: {
    spacesIntro:
      'Ein Raum ist ein Haushalt oder dieses Gerät allein. Jeder Raum hat seinen eigenen Vorrat. Ein Raum kann hier angelegt werden; geteilt wird er in der App Haushalt im Browser, und diese App tritt einem über seinen Einladungslink bei.',
  },
  staples: {
    count: (n, gone) => (gone === 0 ? `${n} eingerichtet` : `${n} eingerichtet, ${gone} alle`),
    gone: '„Ist alle“ setzt etwas auf die Einkaufsliste; ist es dort gekauft, gilt es wieder als da',
    goneOnDevice:
      '„Ist alle“ nimmt etwas heraus, bis du sagst, dass es wieder da ist. In einem geteilten Raum kommt es auch auf die Einkaufsliste.',
  },
  failure: {
    ...sharedDe.failure,
    store: 'Die Daten auf diesem Gerät konnten nicht gelesen werden',
    content: 'Die eingebauten Gerichtedaten sind beschädigt',
  },
  about: {
    comments:
      'Klassische Gerichte Schritt für Schritt, und was du kochen kannst. Auf diesem Gerät gespeichert.',
    data: 'Gerichte- und Zutatendaten',
    dataNotice:
      'Zutaten: USDA FoodData Central (SR Legacy), CC0 1.0 Universal; deutsche Namen aus Wikidata (CC0 1.0) und vom Projekt (AGPL-3.0-or-later).\n\nDie klassischen Gerichte folgen den Quellen, die sie nennen (Autor, Titel, Jahr, Link und Lizenz stehen bei jedem Gericht unter „Quelle“); die Zubereitung ist in eigenen Worten geschrieben.\n\nDie Technikhinweise sind in eigenen Worten nach den Lehrbüchern geschrieben, die sie nennen.',
  },
};
