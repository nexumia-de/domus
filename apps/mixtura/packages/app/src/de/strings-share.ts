// German texts of sharing a drink by link; the keys and arguments of ../share/strings.ts.
import type { Texts } from '../lang';
import type { shareStringsEn } from '../share/strings';

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export const shareStringsDe: Texts<typeof shareStringsEn> = {
  button: 'Teilen',
  buttonAria: (name) => `Teilen: ${name} als Link`,
  sheetTitle: (name) => `${name} teilen`,
  close: 'Schließen',
  intro:
    'Wem du diesen Link schickst, der kann eine Kopie des Drinks übernehmen. Der Drink steckt im Link; nichts wird hochgeladen.',
  preparing: 'Der Link wird vorbereitet',
  linkLabel: 'Link',
  copy: 'Link kopieren',
  copied: 'Link kopiert',
  copyFailed: 'Der Link ließ sich nicht kopieren. Markiere ihn oben und kopiere ihn von Hand.',
  systemShare: 'Senden…',
  systemShareTitle: (name) => `${name} aus Drink Builder`,
  tooLongTitle: 'Dieser Drink ist zu groß für einen Link',
  tooLongText: 'Schick ihn als Datei: mit dem Export unter Daten.',
  openData: 'Daten öffnen',
  failed: 'Der Link ließ sich nicht erstellen. Es wurde nichts geändert.',

  title: 'Geteilter Drink',
  opening: 'Der Link wird geöffnet',
  previewTitle: (name) =>
    name ? `Jemand hat dir ${name} geschickt` : 'Jemand hat dir einen Drink geschickt',
  previewText: 'Er kommt zu deinen eigenen Drinks; nichts von dir wird ersetzt.',
  add: 'Drink übernehmen',
  cancel: 'Jetzt nicht',
  alreadyHave: 'Du hast diesen Drink schon. Es würde sich nichts ändern.',
  dismiss: 'Schließen',
  summary: (c) => {
    const parts = [
      c.specs > 0 && plural(c.specs, 'Version', 'Versionen'),
      c.ingredients > 0 && plural(c.ingredients, 'Zutat', 'Zutaten'),
      c.templates > 0 && plural(c.templates, 'Vorlage', 'Vorlagen'),
    ].filter((p): p is string => p !== false);
    return parts.length > 0 ? `Neu dazu: ${parts.join(', ')}.` : 'Nichts Neues.';
  },
  added: 'Drink übernommen',
  errors: {
    damaged: {
      title: 'Der Link ist beschädigt',
      text: 'Vielleicht wurde er beim Senden abgeschnitten. Lass ihn dir noch einmal schicken. Es wurde nichts übernommen.',
    },
    version: {
      title: 'Der Link stammt aus einer neueren Version',
      text: 'Aktualisiere die App und öffne den Link noch einmal. Es wurde nichts übernommen.',
    },
    tooLarge: {
      title: 'Der Link enthält zu viel',
      text: 'Er ist größer als eine Datei, die diese App liest. Es wurde nichts übernommen.',
    },
    notDrink: {
      title: 'Der Link ist kein Drink aus Drink Builder',
      text: 'Es wurde nichts übernommen.',
    },
    noStorage: {
      title: 'Dieser Browser kann keine Drinks behalten',
      text: 'Es gibt keinen Speicher, deshalb lässt sich der Drink nicht übernehmen. Es wurde nichts übernommen.',
    },
  },
};
