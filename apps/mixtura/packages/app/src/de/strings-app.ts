// German texts of the shell and the screens; the keys and arguments of ../strings.ts. The words
// are in docs/design.md (German); the shared ones in the root's docs/design.md#words.
import type { Texts } from '../lang';
import type { stringsEn } from '../strings';
import { dateDe, decimal } from '../written';

/** A number as German writes it. */
const num = (n: number): string => decimal(String(n), 'de');

/** Without trailing zeros, for parts; a share below 0.01 keeps its first digit (0,001, not 0). */
const part = (n: number): string =>
  n > 0 && n < 0.01 ? num(Number(n.toPrecision(1))) : num(Math.round(n * 100) / 100);

const drinks = (n: number): string => `${n} ${n === 1 ? 'Drink' : 'Drinks'}`;
const ingredients = (n: number): string => `${n} ${n === 1 ? 'Zutat' : 'Zutaten'}`;
const changes = (n: number): string => `${n} ${n === 1 ? 'Änderung' : 'Änderungen'}`;
const days = (n: number): string => `${n} ${n === 1 ? 'Tag' : 'Tage'}`;

const PROPERTY: Record<string, string> = {
  ABV: 'Alkoholwert',
  sugar: 'Zuckerwert',
  acid: 'Säurewert',
};

/** "kein Säurewert für Limettensaft". */
const lacks = (names: string, property: string): string =>
  `kein ${PROPERTY[property] ?? property} für ${names}`;

/** The method as a noun: "Verdünnung beim Schütteln". */
const NOUN: Record<string, string> = {
  shake: 'Schütteln',
  stir: 'Rühren',
  build: 'Bauen im Glas',
  blend: 'Mixen',
  layer: 'Schichten',
  muddle: 'Zerstoßen',
};

const basisSubject = {
  both: 'Die Bereiche der Plätze und die üblichen Bereiche',
  bands: 'Die Bereiche der Plätze',
  ranges: 'Die üblichen Bereiche',
};

const basisEvidence: Record<string, string> = {
  verified: 'sind an einer Quelle geprüft',
  secondary: 'stammen aus zweiter Hand und sind noch nicht am Original geprüft',
  derived: 'sind aus anderen Zahlen abgeleitet und noch nicht an einer Quelle geprüft',
  assumption: 'sind eine Annahme der App und noch nicht an einer Quelle geprüft',
  unstated: 'haben keine genannte Grundlage',
};

/** How the lines of the alcohol filters are known (data/alcohol-thresholds.json). */
const EVIDENCE: Record<string, string> = {
  read: 'in der Quelle gelesen',
  'assumption, unverified': 'Annahme, ungeprüft',
};

/** By the engine's error codes; the grammar is explained by the text that follows. */
const AMOUNT_REASONS: Record<string, string> = {
  empty: 'Gib eine Menge ein.',
  no_number: 'Am Anfang steht keine Zahl.',
  zero_denominator: 'Der Nenner des Bruchs ist null.',
  negative: 'Eine Menge kann nicht negativ sein.',
  range: 'Hier geht nur eine Menge, kein Bereich.',
  exponent: 'Die Schreibweise mit Exponent wird nicht gelesen.',
  separators: 'Da ist mehr als ein Trennzeichen in der Zahl.',
  ambiguous_separator: 'Das Komma könnte Tausender trennen.',
  no_unit: 'Es fehlt eine Einheit, zum Beispiel ml oder oz.',
  unknown_unit: 'Diese Einheit kennt die App nicht.',
  space_required: 'Vor die Einheit gehört ein Leerzeichen.',
};

/** By the kinds of the store's errors (store/errors.ts). */
const FAILURES: Record<string, string> = {
  unavailable: 'Dieser Browser sperrt hier den lokalen Speicher',
  blocked: 'Ein anderes Fenster benutzt noch eine ältere Version',
  stale: 'Ein anderes Fenster hat die App oder ihre Daten aktualisiert',
  'too-new': 'Deine Daten hat eine neuere Version der App gespeichert',
  quota: 'Der Speicher des Geräts ist voll',
  invalid: 'Die Angaben passen nicht zum Datenformat',
  migration: 'Deine Daten ließen sich nicht umstellen und blieben, wie sie waren',
  seed: 'Die eingebauten Daten wurden nicht geladen',
};

export const stringsDe: Texts<typeof stringsEn> = {
  appName: 'Drink Builder',
  navLabel: 'Hauptnavigation',
  list: {
    and: (names, last) => `${names} und ${last}`,
    more: (names, n) => `${names} und ${n} weitere`,
  },
  amountReason: (code) => AMOUNT_REASONS[code] ?? 'Das ist keine Menge, die sich lesen lässt.',
  sync: { failedShort: 'Nicht abgeglichen.', retry: 'Erneut versuchen' },
  back: 'Zurück',
  titles: {
    drinks: 'Drinks',
    templates: 'Vorlagen',
    stock: 'Vorrat',
    buyNext: 'Nächster Kauf',
    settings: 'Einstellungen',
    about: 'Info',
    data: 'Daten',
    newDrink: 'Neuer Drink',
    notFound: 'Nicht gefunden',
  },
  buttons: {
    newDrink: 'Neuer Drink',
    newDrinkIcon: 'Neuer Drink',
    openDrinks: 'Drinks öffnen',
    update: 'Aktualisieren',
  },
  empty: {
    drinks: 'Noch keine Drinks.',
    templates: 'Keine Vorlage passt.',
    stock: 'Noch nichts im Vorrat. Trag ein, was du hast, und du siehst, was du machen kannst.',
    buyNext:
      'Der Vorrat ist leer: So zählen nur Drinks aus einer einzigen Zutat. Markiere, was du hast, für eine genauere Antwort.',
    buyNextNothing: 'Jeden Drink kannst du schon machen, oder es fehlt dafür mehr als eine Zutat.',
    buyNextAll: 'Du kannst jeden Drink machen.',
    makeableEmpty:
      'Noch nichts im Vorrat. Markiere, was du hast, und du siehst, was du machen kannst.',
  },
  notFound: {
    title: 'Diese Seite gibt es nicht',
    text: 'Der Link zeigt auf etwas, das gelöscht wurde oder nie da war.',
  },
  update: {
    available: 'Neue Version verfügbar',
    action: 'Aktualisieren',
  },
  settings: {
    units: 'Mengen anzeigen in',
    unitsHint: 'Eingeben kannst du jede Einheit; das hier ändert nur die Anzeige.',
    unitValues: { metric: 'Metrisch', us: 'US', imperial: 'Imperial' },
    alcoholWithout: 'Ohne Alkohol (berechnet) heißt',
    alcoholLow: 'Wenig Alkohol heißt',
    alcoholHint:
      'Grenzen für die Alkoholfilter der Drinkliste, bezogen auf den berechneten Alkoholgehalt nach der Verdünnung. Es sind keine rechtlichen Begriffe.',
    presetWithout: (pct, bound) =>
      bound === 'upTo' && pct === 0
        ? '0 %'
        : `${bound === 'below' ? 'Unter' : 'Bis'} ${num(pct)}\u00a0%`,
    presetLow: (pct) => `Bis ${num(pct)}\u00a0%`,
    alcoholBasis: (without, low) =>
      `Grundlage der gewählten Grenzen: ${EVIDENCE[without] ?? without}; ${EVIDENCE[low] ?? low}.`,
    buyNext: 'Nächster Kauf',
    buyNextDrafts: 'Entwürfe mitzählen',
    buyNextRetired: 'Abgelegte Drinks mitzählen',
    yesNo: { yes: 'Ja', no: 'Nein' },
    buyNextHint:
      'Welche Drinks „Nächster Kauf“ für seine Reihenfolge zählt. Drinks, die du nicht mehr machst, zählen nur mit, wenn du es willst.',
    shortcuts: 'Tastenkürzel',
    shortcutsHint:
      'Einzelne Tasten in der Drinkliste: / sucht, n beginnt einen neuen Drink, die Pfeiltasten wechseln zwischen Drinks. Schalte sie aus, wenn sie einer Bedienungshilfe in die Quere kommen.',
    about: 'Info',
    aboutHint: 'Version, Quellen, Hinweise',
    household: 'Haushalt',
    householdHint: 'Räume, Abgleich und Teilen, für alle Apps',
    dataHint: (n) => `${changes(n)} seit dem letzten Export.`,
    storage: 'Speicherung',
    storageUnavailable: 'Nicht möglich, solange deine Daten nicht gespeichert werden können.',
    storageValues: {
      unknown: 'Wird geprüft',
      'not-requested':
        'Noch nicht angefragt. Die Frage kommt, wenn du zum ersten Mal etwas speicherst.',
      granted: 'Dauerhaft: Der Browser löscht deine Daten nicht von sich aus.',
      denied: 'Nicht zugesichert: Der Browser darf deine Daten löschen, wenn der Platz knapp wird.',
      unsupported: 'Dieser Browser kann nicht zusichern, dass deine Daten bleiben.',
    },
  },
  storage: {
    title: 'Deine Daten können hier nicht gespeichert werden',
    text: (reason) => `${reason}. Du kannst die Drinks ansehen, aber Änderungen bleiben nicht.`,
    retry: 'Erneut versuchen',
    reload: 'Neu laden',
    reasons: {
      unavailable: 'Dieser Browser sperrt hier den lokalen Speicher',
      blocked: 'Ein anderes Fenster benutzt noch eine ältere Version; schließ es',
      stale: 'Ein anderes Fenster hat die App oder ihre Daten aktualisiert',
      tooNew: 'Deine Daten hat eine neuere Version der App gespeichert',
      migration: 'Deine Daten ließen sich nicht umstellen und blieben, wie sie waren',
      quota: 'Der Speicher des Geräts ist voll',
    },
    failure: (kind, _message, names) =>
      kind === 'referenced'
        ? `Es wird noch verwendet: ${names}`
        : (FAILURES[kind] ?? 'Der Browser hat das Speichern abgelehnt'),
    seedTitle: 'Daten wurden nicht geladen',
    seedText:
      'Die eingebauten Daten ließen sich nicht laden. Was du eingetragen hast, ist nicht betroffen.',
    notSaved: 'Nicht gespeichert',
    notSavedText: (reason) => `${reason}. Die Einstellung wurde nicht geändert.`,
  },
  data: {
    exportButton: 'Alles exportieren',
    importButton: 'Datei importieren',
    merge: 'Zusammenführen',
    replace: 'Alles ersetzen',
    cancel: 'Abbrechen',
    undo: 'Rückgängig',
    dismiss: 'Ausblenden',
    deleteBackup: 'Kopie von vor dem Import löschen',
    backupHint:
      'Eine Kopie deiner Daten von vor dem letzten Import, damit er sich rückgängig machen lässt.',
    lastExport: (date) => `Letzter Export: ${dateDe(date)}`,
    neverExported: 'Noch nie exportiert.',
    changesSince: (n) => `${changes(n)} seit dem letzten Export.`,
    nothing: 'Es gibt noch nichts zu exportieren. Eingebaute Daten gehören nicht zur Datei.',
    intro:
      'Alles, was du eingetragen hast, kommt in eine Datei. Eingebaute Daten gehören nicht dazu.',
    summary: (counts) => `Die Datei enthält ${counts}.`,
    mergeCounts: (added, replaced, skipped) =>
      `${added} neu, ${replaced} ersetzt, ${skipped} übersprungen`,
    replaceCounts: (added, replaced, removed, kept) =>
      `${added} neu, ${replaced} ersetzt, ${removed} entfernt, ${kept} bleiben`,
    mergeHint: (counts) =>
      `Zusammenführen: ${counts}. Deine Einträge bleiben, außer die Datei hat eine neuere Version eines Drinks.`,
    replaceHint: (counts) => `Alles ersetzen: ${counts}.`,
    migrated: (n) =>
      `Die Datei stammt aus einer älteren Version (Format ${n}) und wird umgestellt. Der Vorrat darin wird nicht importiert: Er gehört jetzt zum Raum.`,
    seedMismatch: (found, own) =>
      `Die Datei entstand mit anderen eingebauten Daten (${found}; diese App hat ${own}). Manche Verweise führen vielleicht ins Leere.`,
    exported: (counts) => `Exportiert: ${counts}`,
    imported: (counts) => `Importiert: ${counts}`,
    undone: 'Import rückgängig gemacht',
    reminder: (n) => `${changes(n)} seit deinem letzten Export.`,
    notSaved: 'Nicht gespeichert',
    errors: {
      notMixtura: {
        title: 'Die Datei ist kein Export dieser App.',
        text: 'Es wurde nichts importiert.',
      },
      newer: {
        title: 'Die Datei stammt aus einer neueren Version',
        text: (found, supported) =>
          `Sie hat Format ${found}; diese App liest bis Format ${supported}. Es wurde nichts importiert.`,
      },
      unreadable: {
        title: 'Die Datei lässt sich nicht lesen',
        text: (reason) => `Technische Angabe: ${reason}. Es wurde nichts importiert.`,
      },
      invalid: {
        title: 'Die Datei passt nicht zum Format',
        text: (first, more) =>
          `Technische Angabe: ${first}${more > 0 ? ` (und ${more} weitere)` : ''}. Es wurde nichts importiert.`,
      },
      tooLarge: {
        title: 'Die Datei ist zu groß',
        text: (mb) => `Gelesen werden Dateien bis ${num(mb)} MB. Es wurde nichts importiert.`,
      },
    },
    kinds: {
      ingredients: ['Zutat', 'Zutaten'],
      templates: ['Vorlage', 'Vorlagen'],
      specs: ['Rezept', 'Rezepte'],
      affinities: ['Paarung', 'Paarungen'],
    },
    nothingChanged: 'nichts',
  },
  ratings: {
    title: 'Deine Bewertung',
    words: { favourite: 'Favorit', good: 'Gut', 'not-for-me': 'Nichts für mich' },
    me: 'Ich',
    choosePerson: 'Bewertungen sind persönlich. Wähle zuerst, wer dieses Gerät benutzt.',
    openHousehold: 'Haushalt öffnen',
    failed: 'Die Bewertung konnte nicht gespeichert werden.',
    together: 'Allen schmeckt es',
    unrated: 'Nicht bewertet',
    chip: (word) => `Bewertung: ${word}`,
  },
  tasting: {
    preferredTitle: 'Unsere Version',
    preferredTag: 'Bevorzugt',
    isPreferred: 'Diese Version machen wir.',
    notPreferred:
      'Markiere die Version, die der Haushalt macht. Der Drink öffnet sich dann mit ihr.',
    makePreferred: 'Diese Version bevorzugen',
    clearPreferred: 'Markierung entfernen',
    preferredFailed: 'Die Markierung konnte nicht gespeichert werden.',
    newerExists: (n) => `Version ${n} ist neuer.`,
    openNewest: 'Neueste Version öffnen',
    title: 'Notizen vom Probieren',
    none: 'Noch keine Notizen.',
    someone: 'Jemand',
    you: 'Du',
    label: 'Deine Notiz',
    placeholder: 'z. B. zu sauer, weniger Limette',
    save: 'Notiz speichern',
    clear: 'Notiz entfernen',
    failed: 'Die Notiz konnte nicht gespeichert werden.',
    choosePerson: 'Notizen gehören zu einer Person. Wähle zuerst, wer dieses Gerät benutzt.',
    openHousehold: 'Haushalt öffnen',
    author: (name) => `${name}:`,
    forVersion: (n) => `Version ${n}`,
  },
  spaces: {
    home: 'Zuhause',
    unnamed: 'Raum ohne Namen',
    button: 'Räume',
    title: 'Räume',
    close: 'Schließen',
    intro:
      'Der Vorrat gehört zu einem Raum: deinem Haushalt oder diesem Gerät allein. Die Räume, die zählen, bestimmen, was du machen kannst.',
    listLabel: 'Räume',
    countsName: (name) => `${name} zählt`,
    entry: 'Neue Einträge kommen hierher',
    lastCounting: 'Mindestens ein Raum muss zählen.',
    entryCounting: (name) =>
      `Neue Einträge kommen in ${name}, also muss er zählen. Wähle zuerst einen anderen Raum für neue Einträge.`,
    forAria: (name) => `Räume für ${name}`,
    sheetTitle: (name) => `Räume für ${name}`,
    addedAt: (space) => `Eingetragen in ${space}`,
    opened: (date) => `Geöffnet am ${dateDe(date)}`,
    bestBefore: (date) => `Haltbar bis ${dateDe(date)}`,
    stillAt: (names) => `Noch im Vorrat in ${names}`,
    stillMany: (n) => `${n} noch im Vorrat anderer Räume`,
    stateIn: (name) => `${name}: im Vorrat`,
    readOnly:
      'Räume lassen sich nicht ändern, solange deine Daten nicht gespeichert werden können.',
    householdLink: 'Haushalt öffnen',
    householdHint:
      'Räume werden in der App Haushalt angelegt, benannt, geteilt und entfernt; dort wird auch der Abgleich eingerichtet.',
    status: {
      deviceOnly: 'Nur auf diesem Gerät',
      never: 'Noch nicht abgeglichen',
      syncing: 'Wird abgeglichen …',
      offline: 'Offline',
      inStep: (when) => `Abgeglichen · ${when}`,
      failed: (why) => `Letzter Abgleich fehlgeschlagen: ${why}`,
      justNow: 'gerade eben',
      minutes: (n) => `vor ${n} Min.`,
      hours: (n) => `vor ${n} Std.`,
      locale: 'de-DE',
      failures: {
        unauthorised: 'der Speicher hat den Zugang abgelehnt',
        'not-found': 'der Speicher wurde nicht gefunden',
        unreachable: 'der Speicher war nicht erreichbar',
        blocked: 'der Browser durfte den Speicher nicht erreichen',
        server: 'der Speicher hatte ein Problem',
        conflict: 'ein anderes Gerät hat gerade geschrieben',
        'wrong-key': 'die Datei ließ sich mit dem Schlüssel dieses Raums nicht öffnen',
        'newer-version': 'die Datei im Speicher braucht eine neuere Version der App',
        storage: 'diese App kennt die Art des Speichers nicht',
        other: 'die Datei im Speicher ließ sich nicht lesen',
      },
    },
  },
  about: {
    version: 'Version',
    licence: 'Lizenz: AGPL-3.0-or-later',
    updates: 'Neue Versionen werden gesucht, wenn du online bist.',
    sourceCode: 'Quellcode',
    support: 'Entwicklung unterstützen',
    externalLink: (label) => `${label}, braucht eine Verbindung`,
    dataSources: 'Datenquellen',
    dataWebsite: (source) => `Webseite: ${source}`,
    licenceText: (licence, holder) => `Lizenztext: ${licence}, ${holder}`,
    numbers: 'Hinweise zu den Zahlen',
    numbersNotes: [
      'Alkohol, Zucker und Säure eines Drinks werden aus den Mengen und den Werten jeder Zutat berechnet, mit dem Wasser aus dem Eis.',
      'Das Wasser aus dem Eis ist für jede Methode geschätzt. Beim Rühren und Schütteln folgt es veröffentlichten Zahlen aus zweiter Hand, beim Bauen und Mixen ist es eine Annahme.',
      'Die üblichen Bereiche sind aus einem typischen Rezept je Vorlage berechnet. Sie sind ein Modell und noch nicht an einer Quelle geprüft.',
    ],
  },
  browse: {
    searchLabel: 'Drinks nach Name, Zutat oder Schlagwort suchen',
    searchHint: 'Suchen',
    clearSearch: 'Suche leeren',
    filters: 'Filter',
    filtersActive: (n) => `Filter, ${n} aktiv`,
    closeFilters: 'Filter schließen',
    clearFilters: 'Filter löschen',
    showDrinks: (n) => `${drinks(n)} zeigen`,
    removeFilter: (label) => `Filter ${label} entfernen`,
    sort: {
      button: (word) => `Sortieren, ${word}`,
      menu: 'Drinks sortieren nach',
      words: { name: 'Name', changed: 'Zuletzt geändert', template: 'Vorlage' },
      sortedBy: (word) => `Sortiert nach: ${word}`,
    },
    groups: {
      makeable: 'Machbar',
      template: 'Vorlage',
      method: 'Methode',
      base: 'Basis',
      strength: 'Stärke',
      alcohol: 'Alkohol',
      status: 'Status',
      rating: 'Bewertung',
    },
    statusChip: (word) => `Status: ${word}`,
    statusHint: 'Abgelegte Drinks sind ausgeblendet, außer du wählst „Abgelegt“.',
    availability: {
      yes: 'Jetzt machbar',
      substitute: 'Mit Ersatz',
      one: 'Eine Zutat fehlt',
      markStockFirst: 'Erst Vorrat markieren',
      chip: (label) => label,
      tagMakeable: 'Machbar',
      tagSubstitute: 'Mit Ersatz',
      tagMissing: (name) => `Es fehlt ${name}`,
      tagMissingMany: (n) => `${n} fehlen`,
      openStock: 'Vorrat öffnen',
    },
    strengthBands: {
      lt14: 'Unter 14 % vol',
      '14-22': '14 bis 22 % vol',
      '22-30': '22 bis 30 % vol',
      ge30: 'Ab 30 % vol',
    },
    strengthHint:
      'Alkoholgehalt nach der Verdünnung; die Grenzen liegen zwischen den üblichen Bereichen der Vorlagen und sind eine Annahme.',
    strengthUnknown: (n) =>
      `${drinks(n)} ohne Angabe zum Alkohol ${n === 1 ? 'fehlt' : 'fehlen'} in diesen Bereichen.`,
    alcohol: {
      none: 'Ohne Alkohol (berechnet)',
      low: 'Wenig Alkohol',
      classWords: { none: 'Ohne Alkohol (berechnet)', low: 'Wenig Alkohol' },
      exactlyNone: 'genau 0 %',
      below: (pct) => `unter ${num(pct)} %`,
      upTo: (pct) => `bis ${num(pct)} %`,
      hint: (without, low) =>
        `Berechneter Alkoholgehalt nach der Verdünnung, nie eine rechtliche Angabe. Ohne Alkohol: ${without}. Wenig Alkohol: darüber und ${low}. Die Grenzen änderst du in den Einstellungen.`,
      tally: (none, low, unknown) =>
        `Mit den Grenzen der Einstellungen: ${none} ohne Alkohol, ${low} mit wenig Alkohol, ${unknown} nicht eingeordnet.`,
      unknownCount: (n) => `${n} nicht einzuordnen`,
      unknownTitle: 'Warum sie nicht im Ergebnis sind',
      unknownIntro:
        'Diese Drinks passen zur Suche und zu den anderen Filtern, aber ihr Alkoholgehalt lässt sich nicht berechnen. Deshalb stehen sie in keinem der Alkoholfilter.',
      reasons: {
        'no-dilution':
          'Für die Methode gibt es keine Verdünnung (zerstoßen, geschichtet oder keine Methode)',
        'unknown-abv': 'Einer Zutat fehlt der Alkoholwert',
        'excluded-line': 'Eine Zeile zählt nicht mit und könnte Alkohol enthalten',
        'invalid-thresholds': 'Die Grenzen in den Einstellungen sind ungültig',
        balance: 'Die Werte ließen sich nicht berechnen',
      },
      unknownDrink: (name, names) => (names.length > 0 ? `${name}: ${names.join(', ')}` : name),
    },
    templateChip: (name) => `Vorlage ${name}`,
    baseChip: (name) => `Basis: ${name}`,
    abvRow: (pct) => `${Math.round(pct)} % vol`,
    abvNone: 'Alkoholgehalt unbekannt',
    count: (shown, total) => (shown === total ? drinks(total) : `${shown} von ${drinks(total)}`),
    showMore: 'Weitere Drinks zeigen',
    noHit: 'Kein Drink passt zur Suche und zu den Filtern.',
    selectDrink: 'Wähle einen Drink, um sein Rezept zu lesen.',
    selectTemplate: 'Wähle eine Vorlage, um ihre Plätze und Bereiche zu lesen.',
    loading: 'Drinks werden geladen',
    noData: 'Noch keine Drinks.',
    loadFailedTitle: 'Daten wurden nicht geladen',
    loadFailedText:
      'Die eingebauten Daten ließen sich nicht laden. Was du eingetragen hast, ist nicht betroffen.',
    loadDetail: (reason) => `Technische Angabe: ${reason}`,
    dataInvalid: (reason) => `Die Zutatendaten sind nicht brauchbar. Technische Angabe: ${reason}.`,
    tryAgain: 'Erneut versuchen',
  },
  stock: {
    viewsLabel: 'Ansichten des Vorrats',
    summary: (n) => `${n} im Vorrat`,
    makeableLine: (makeable, one) =>
      `${drinks(makeable)} jetzt machbar, bei ${one} fehlt eine Zutat`,
    showMakeable: 'Machbare Drinks zeigen',
    searchLabel: 'Vorrat durchsuchen',
    searchHint: 'Suchen oder neu anlegen',
    clearSearch: 'Suche leeren',
    show: { all: 'Alle', in: 'Im Vorrat', out: 'Nicht da' },
    showGroup: 'Anzeigen',
    markVisible: 'Alle sichtbaren markieren',
    clearVisible: 'Sichtbare abwählen',
    typeNote:
      'Wer eine Sorte wie Gin markiert, hat irgendeinen davon. Nennt ein Drink ein bestimmtes Produkt, muss dieses Produkt markiert sein.',
    noHit: 'Keine Zutat passt.',
    create: (text) => `„${text}“ anlegen`,
    created: (name) => `${name} angelegt und als im Vorrat markiert`,
    cannotCreate:
      'Deine Daten können hier nicht gespeichert werden, deshalb lässt sich die Zutat nicht anlegen.',
    other: 'Andere Zutaten',
    inStock: 'Im Vorrat',
    out: 'Nicht da',
    notTracked: 'Nicht erfasst',
    inDrinks: (n) => `In ${drinks(n)}`,
    checkName: (name) => `${name}, im Vorrat`,
    expand: (name) => `Inhalt von ${name} zeigen`,
    collapse: (name) => `Inhalt von ${name} ausblenden`,
    markCommon: (n) => `Die ${n} häufigsten markieren`,
    commonHint: 'Die Zutaten, die in den eingebauten Drinks am häufigsten vorkommen.',
    readOnly:
      'Der Vorrat lässt sich nicht ändern, solange deine Daten nicht gespeichert werden können.',
    marked: (name) => `${name} ist im Vorrat`,
    markedType: (name) =>
      `${name} ist im Vorrat. Nennt ein Drink ein bestimmtes Produkt, muss dieses Produkt markiert sein.`,
    markedOut: (name) => `${name} ist nicht mehr im Vorrat`,
    markedMany: (n) => `${ingredients(n)} im Vorrat markiert`,
    clearedMany: (n) => `${ingredients(n)} aus dem Vorrat genommen`,
  },
  buyNext: {
    substitutes: 'Drinks mitzählen, denen nur ein Ersatz derselben Art fehlt',
    explain:
      'Zutaten, geordnet danach, wie viele Drinks du zusätzlich machen könntest, wenn du nur diese eine kaufst.',
    unlocks: (n) => `Ermöglicht ${drinks(n)}`,
    more: (n) => `und ${n} weitere`,
    haveIt: 'Hab ich',
    haveItName: (name) => `Hab ich: ${name}`,
    added: (name) => `${name} ist jetzt im Vorrat`,
    kindType: 'Sorte: jedes Produkt davon passt',
    kindProduct: 'Produkt',
    alsoBy: (type, names, more) =>
      `Produkte, die als ${type} zählen: ${names}${more > 0 ? ` und ${more} weitere` : ''}`,
    substituteOnly: (n) => `${n} davon mit Ersatz`,
    showDrinks: (name) => `Drinks zeigen, die ${name} ermöglicht`,
    hideDrinks: (name) => `Drinks ausblenden, die ${name} ermöglicht`,
    rank: (n) => `${n}`,
    showMore: 'Weitere Zutaten zeigen',
  },
  templates: {
    searchLabel: 'Vorlagen suchen',
    clearSearch: 'Suche leeren',
    drinksCount: (n) => drinks(n),
    user: 'Eigene',
    variantOf: (name) => `Variante von ${name}`,
    noHit: 'Keine Vorlage passt.',
    noDrinks: 'Noch folgt kein Drink dieser Vorlage.',
    slots: 'Plätze',
    optional: 'optional',
    optionalRoles: (roles) => `Optional: ${roles}`,
    method: 'Methode',
    glass: 'Glas',
    ratioSource: 'Verhältnisse aus',
    usualRanges: 'Übliche Bereiche nach der Verdünnung',
    noRanges: 'Für diese Vorlage gibt es keinen üblichen Bereich',
    basis: (subject, evidence) =>
      `${basisSubject[subject]} ${basisEvidence[evidence] ?? basisEvidence.unstated}.`,
    drinks: 'Drinks nach dieser Vorlage',
    showInDrinks: 'In Drinks zeigen',
    notFoundTitle: 'Diese Vorlage gibt es nicht',
    notFoundText: 'Der Link zeigt auf eine Vorlage, die gelöscht wurde oder nie da war.',
    openTemplates: 'Vorlagen öffnen',
    partsRange: (min, max) =>
      min === max
        ? `${part(min)} ${min === 1 ? 'Teil' : 'Teile'}`
        : `${part(min)}\u2013${part(max)} Teile`,
  },
  spec: {
    ingredients: 'Zutaten',
    notes: 'Notizen',
    method: 'Methode',
    glass: 'Glas',
    garnish: 'Garnitur',
    optional: 'optional',
    orLine: (text) => `oder ${text}`,
    servings: 'Portionen',
    servingsValue: (n) => drinks(n),
    fewerServings: 'Ein Drink weniger',
    moreServings: 'Ein Drink mehr',
    servingsFigures: 'Die Werte gelten für einen Drink.',
    batch: 'Ansatz',
    batchOpen: 'Ansatz öffnen',
    top: 'Auffüllen',
    topWith: (volume) => `Auffüllen, ${volume}`,
    addVolume: 'Menge angeben',
    changeVolume: 'Ändern',
    changeVolumeAria: 'Angenommene Menge ändern',
    clearVolume: 'Entfernen',
    clearVolumeAria: 'Angenommene Menge entfernen',
    volumeField: 'Menge zum Auffüllen',
    volumeHint: 'Zum Beispiel 90 oder 3 oz. Nur für die Werte, wird nicht gespeichert.',
    volumeInvalid: 'Gib eine Menge über 0 und bis 2000 ml ein, zum Beispiel 90 oder 3 oz.',
    whatIf: 'Angenommen, nicht gespeichert',
    setVolume: 'Übernehmen',
    cancel: 'Abbrechen',
    unknownIngredient: 'Unbekannte Zutat',
    notInData: 'Nicht in den aktuellen Daten',
    openPrepared: (name) => `Rezept von ${name} öffnen`,
    prepared: 'Selbst gemacht',
    builtIn: 'Eingebaut',
    version: (n) => `Version ${n}`,
    status: { draft: 'Entwurf', 'on-menu': 'Auf der Karte', retired: 'Abgelegt' },
    templateTag: (name) => `Vorlage ${name}`,
    suggestedTag: (name) => `Vorlage ${name} (Vorschlag)`,
    noTemplate: 'Keine Vorlage',
    noTemplateNote: 'Dieser Drink passt zu keiner Vorlage. Das ist ganz normal.',
    unknownTemplate: 'Die Vorlage dieses Drinks ist nicht in den aktuellen Daten.',
    source: (name, licence) => `Aus ${name}, ${licence}`,
    sourceLink: 'Info',
    notFoundTitle: 'Diesen Drink gibt es nicht',
    notFoundText: 'Der Link zeigt auf einen Drink, der gelöscht wurde oder nie da war.',
    trySwap: 'Tauschen',
    editAria: (name) => `${name} bearbeiten`,
    riff: 'Abwandeln',
    edit: 'Bearbeiten',
    soon: 'Noch nicht gebaut',
    roles: {
      base: 'Basis',
      modifier: 'Modifier',
      sweet: 'Süß',
      sour: 'Sauer',
      bitter: 'Bitter',
      accent: 'Akzent',
      texture: 'Textur',
      lengthener: 'Filler',
    },
    noRole: 'Keine Rolle',
    methods: {
      shake: 'Schütteln, abseihen',
      stir: 'Rühren, abseihen',
      build: 'Auf Eis bauen',
      blend: 'Mixen',
      layer: 'Schichten',
      muddle: 'Zerstoßen',
    },
  },
  balance: {
    title: (noun) => (noun ? `Balance nach dem ${noun}` : 'Balance'),
    gerunds: {
      shake: 'Schütteln',
      stir: 'Rühren',
      build: 'Bauen',
      blend: 'Mixen',
      layer: 'Schichten',
      muddle: 'Zerstoßen',
    },
    figures: { abv: 'Alkohol', sugar: 'Zucker', acid: 'Säure' },
    position: { within: 'Im Bereich', below: 'Darunter', above: 'Darüber' },
    positionFull: {
      within: 'Im üblichen Bereich',
      below: 'Unter dem üblichen Bereich',
      above: 'Über dem üblichen Bereich',
    },
    footer: (lo, hi, unit) => `Üblicher Bereich ${lo}\u2013${hi} ${unit}`,
    footerFull: (lo, hi, unit) => `Üblicher Bereich ${lo} bis ${hi} ${unit}`,
    footerAssumed: (lo, hi, unit) => `Angenommener Bereich ${lo}\u2013${hi} ${unit}`,
    noRangeDrink: 'Für diesen Drink gibt es keinen üblichen Bereich',
    noRangeTemplate: 'Für diese Vorlage gibt es keinen üblichen Bereich',
    noFigure: 'Keine Angabe',
    noFigureNamed: (names, property) => `Keine Angabe: ${lacks(names, property)}`,
    noFigureReason: () => 'die Werte der Zutaten reichen dafür nicht',
    failure: () => 'Keine Angabe: Die Zeilen lassen sich nicht verrechnen.',
    lacks,
    acidNotKnown: 'Die Säure dieser Zutaten ist nicht bekannt.',
    empty: 'Trag Zutaten und eine Methode ein, um die Balance zu sehen.',
    noFigureDilution:
      'Keine Angabe nach der Verdünnung: Der Drink hat keine Methode, die das Modell kennt',
    unknown: 'unbekannt',
    volume: (ml) => `Menge nach der Verdünnung ${Math.round(ml)} ml`,
    unverified:
      'Die Bereiche stammen aus einem Modell und sind noch nicht an einer Quelle geprüft.',
    detailsLabel: 'Details',
    detailsAria: 'Details: wie die Balance berechnet wird',
    moreFigures: 'Weitere Werte',
    abvBefore: 'Alkohol vor der Verdünnung',
    sugarAcidRatio: 'Zucker zu Säure',
    ratioUnit: 'g je g',
    ratioUndefined: 'keine Säure im Drink',
    ukUnits: 'Alkoholeinheiten',
    ukUnitsUnit: 'britische Einheiten',
    estimatedNote: (names) =>
      `Mit einer Menge aus der Tabelle gerechnet (eine Schätzung): ${names}.`,
    notCounted: 'In den Werten nicht enthalten',
    notCountedLead: 'Diese Zeilen sind in den Werten oben nicht enthalten:',
    notCountedReason: {
      'top-without-volume': 'keine Menge angegeben',
      'counted-without-volume': 'keine Menge je Stück bekannt',
    },
    howTitle: 'Wie die Werte berechnet werden',
    how: [
      'Mengen werden in Milliliter umgerechnet und addiert.',
      'Alkohol, Zucker und Säure sind die Summen aller Zeilen, geteilt durch die Menge nach der Verdünnung.',
      'Die Verdünnung fügt je nach Methode einen Anteil Wasser hinzu.',
      'Fehlt einer Zutat ein Wert, steht dort „Keine Angabe“, nie 0.',
      'Optionale Zeilen zählen mit; bei einer Spanne zählt die kleinere Menge.',
    ],
    dilution: (method, pct, basis) =>
      `Verdünnung beim ${NOUN[method] ?? method}: ${pct} % Wasser dazu (${basis}).`,
    basisHeading: 'Grundlage der Bereiche',
    basisLine: (evidence, source) => `Bereiche: ${evidence}${source ? `; ${source}` : ''}.`,
    evidence: {
      verified: 'an einer Quelle geprüft',
      secondary: 'aus zweiter Hand',
      derived: 'aus anderen Zahlen abgeleitet',
      assumption: 'Annahme, ungeprüft',
      unstated: 'Grundlage nicht genannt',
    },
    dilutionBasis: {
      sourced: 'aus einer Quelle',
      assumption: 'Annahme, ungeprüft',
      override: 'für diesen Drink festgelegt',
    },
    trackLabel: (name, value, unit, lo, hi, position) =>
      `${name} ${value} ${unit}, üblicher Bereich ${lo} bis ${hi} ${unit}: ${position}`,
    trackAssumed: (name, value, unit, lo, hi) =>
      `${name} ${value} ${unit}, angenommener Bereich ${lo} bis ${hi} ${unit}, nicht an einer Quelle geprüft`,
    trackNoValue: (name, lo, hi, unit, assumed) =>
      `${name}: keine Angabe, ${assumed ? 'angenommener' : 'üblicher'} Bereich ${lo} bis ${hi} ${unit}`,
  },
  batch: {
    title: (n) => `Ansatz für ${drinks(n)}`,
    titleVolume: (volume) => `Ansatz von ${volume}`,
    close: 'Ansatz schließen',
    mode: 'Ansatz bemessen nach',
    byDrinks: 'Drinks',
    byVolume: 'Menge',
    drinksField: 'Anzahl der Drinks',
    drinksHint: (max) => `Eine ganze Zahl von 1 bis ${max}.`,
    drinksInvalid: (max) => `Gib eine ganze Zahl von 1 bis ${max} ein.`,
    volumeField: 'Gewünschte Menge',
    volumeHint:
      'Milliliter oder mit Einheit: 1 l, 32 oz. Der Ansatz ergibt so viele Portionen, wie hineinpassen.',
    volumeInvalid: 'Gib eine Menge über 0 und bis 100 l ein, zum Beispiel 1 l, 750 oder 32 oz.',
    set: 'Übernehmen',
    servingsFor: 'Portionen',
    servingsOf: (n, pour) => `${num(n)} zu je ${pour}`,
    tooSmall: (pour) =>
      `Das ist weniger als eine Portion. Ein Drink hat ${pour}; gib mindestens so viel ein.`,
    lines: 'Mischung',
    water: 'Wasser dazu',
    total: 'Gesamtmenge',
    pour: 'Menge je Portion',
    yield: 'Ergibt',
    yieldValue: (n) => `${num(n)} ${n === 1 ? 'Portion' : 'Portionen'}`,
    shelfLife: 'Haltbarkeit',
    unknown: 'Unbekannt',
    shelfDays: (n, name) => `${days(n)}, begrenzt durch ${name}`,
    shelfMissing: (names) => `Keine Haltbarkeit hinterlegt für ${names}`,
    dilutionBasis: (method, pct, basis) =>
      `Das Wasser entspricht der Verdünnung beim ${method}: ${pct} % der Mischung (${basis}). Ein Drink wird direkt aus dem Ansatz eingeschenkt.`,
    atTheGlass: (names) => `Kommt erst im Glas dazu, nicht in den Ansatz: ${names}.`,
    notCounted: (names) => `Nicht in den Summen (Menge nicht bekannt): ${names}.`,
    noVolumeLine: 'nicht in den Summen',
    rounded: (ml) => `gerundet um ${ml}`,
    noDilution: 'Ein Ansatz braucht eine Methode, die das Modell kennt. Dieser Drink hat keine.',
    failed: () => 'Kein Ansatz: Eine Zeile lässt sich nicht hochrechnen',
  },
  placeholder: 'Diese Ansicht kommt in einem späteren Schritt.',
};
