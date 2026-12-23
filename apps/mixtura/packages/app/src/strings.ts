// Fixed texts of the shell, from docs/ui-strings.md. Screens add their
// own strings next to their code. English is the canonical set, German is in
// de/ with the same keys and arguments (test/strings-de.test.ts); which one the
// app shows is chosen when it starts (lang.ts).

import { stringsDe } from './de/strings-app';
import { inLang } from './lang';

/** A number without trailing zeros, for parts and ranges. */
const trim = (n: number): string => String(Math.round(n * 100) / 100);

/** Parts as `trim` writes them, but a share below 0.01 keeps its first digit (0.001, not 0). */
const trimParts = (n: number): string =>
  n > 0 && n < 0.01 ? String(Number(n.toPrecision(1))) : trim(n);

/** "Lime juice has no acid value", "Rum and Cointreau have no acid value". */
const lacks = (names: string, property: string): string =>
  `${names} ${/ and |, /.test(names) ? 'have' : 'has'} no ${property} value`;

const templateBasisSubject = {
  both: 'The slot bands and the usual ranges',
  bands: 'The slot bands',
  ranges: 'The usual ranges',
};

const templateBasisEvidence: Record<string, string> = {
  verified: 'are checked against a source',
  secondary: 'come from a secondary source, not yet checked against the original',
  derived: 'are derived from other numbers, not yet checked against a source',
  assumption: 'are the app\u2019s assumption, not yet checked against a source',
  unstated: 'have no stated basis',
};

const changes = (n: number): string => `${n} ${n === 1 ? 'change' : 'changes'}`;

export const stringsEn = {
  appName: 'Drink Builder',
  navLabel: 'Main',
  /** Names in a sentence: "Gin, Lemon Juice and Syrup", "Gin, Lime and 2 more". */
  list: {
    and: (names: string, last: string) => `${names} and ${last}`,
    more: (names: string, n: number) => `${names} and ${n} more`,
  },
  /** Why an amount was not read, by the engine's error code; `message` is the engine's own words. */
  amountReason: (_code: string, message: string) => message,
  sync: { failedShort: 'Sync failed.', retry: 'Retry' },
  back: 'Back',
  titles: {
    drinks: 'Drinks',
    templates: 'Templates',
    stock: 'Stock',
    buyNext: 'Buy Next',
    settings: 'Settings',
    about: 'About',
    data: 'Data',
    newDrink: 'New Drink',
    notFound: 'Not Found',
  },
  buttons: {
    newDrink: 'New Drink',
    newDrinkIcon: 'New drink',
    openDrinks: 'Open Drinks',
    update: 'Update',
  },
  empty: {
    drinks: 'No drinks yet.',
    templates: 'No template matches.',
    stock: 'Nothing in stock yet. Add what you have to see what you can make.',
    buyNext:
      'Based on an empty stock: only drinks made from one ingredient can be unlocked. Mark what you have for a closer answer.',
    buyNextNothing:
      'Every drink is one you can make now or one that needs more than one ingredient.',
    buyNextAll: 'You can make every drink.',
    makeableEmpty: 'Nothing in stock yet. Mark what you have to see what you can make.',
  },
  notFound: {
    title: 'This page is not here',
    text: 'The link points to something that was deleted or never existed.',
  },
  update: {
    available: 'Update available',
    action: 'Update',
  },
  settings: {
    units: 'Amounts shown in',
    unitsHint: 'Entry accepts any unit; this changes only what is shown.',
    unitValues: { metric: 'Metric', us: 'US', imperial: 'Imperial' },
    alcoholWithout: 'Without alcohol (calculated) means',
    alcoholLow: 'Low ABV means',
    alcoholHint:
      'Lines for the alcohol filters on the drinks list, applied to the calculated ABV after dilution. They are not legal terms.',
    /** The text of a preset: `none` is exactly 0, `below` is under the line. */
    presetWithout: (pct: number, bound: string) =>
      bound === 'upTo' && pct === 0 ? '0 %' : `${bound === 'below' ? 'Below' : 'Up to'} ${pct} %`,
    presetLow: (pct: number) => `Up to ${pct} %`,
    alcoholBasis: (without: string, low: string) =>
      `Basis of the chosen lines: ${without}; ${low}.`,
    buyNext: 'Buy Next',
    buyNextDrafts: 'Rank drafts',
    buyNextRetired: 'Rank retired drinks',
    yesNo: { yes: 'Yes', no: 'No' },
    buyNextHint:
      'Which drinks Buy Next counts when it ranks what to buy. Drinks you stopped making are left out unless you ask for them.',
    shortcuts: 'Keyboard shortcuts',
    shortcutsHint:
      'Single keys on the Drinks list: / searches, n starts a new drink, arrow keys move between drinks. Turn them off if they get in the way of assistive technology.',
    about: 'About',
    aboutHint: 'Version, sources, notes',
    household: 'Household',
    householdHint: 'Spaces, sync and sharing, for all apps',
    dataHint: (n: number) => `${changes(n)} since the last export.`,
    storage: 'Storage',
    storageUnavailable: 'Not available while your data cannot be saved.',
    storageValues: {
      unknown: 'Checking',
      'not-requested': 'Not requested yet. Asked after you first save something.',
      granted: 'Kept: the browser will not clear your data on its own.',
      denied: 'Not guaranteed: the browser may clear your data when space is short.',
      unsupported: 'This browser cannot promise to keep your data.',
    },
  },
  storage: {
    title: 'Your data cannot be saved here',
    text: (reason: string) => `${reason}. You can browse the drinks, but changes are not kept.`,
    retry: 'Try Again',
    reload: 'Reload',
    reasons: {
      unavailable: 'This browser blocks local storage here',
      blocked: 'Another window still uses an older version; close it',
      stale: 'Another window updated the app or its data',
      tooNew: 'Your data was saved by a newer version of the app',
      migration: 'Your data could not be upgraded and was left as it was',
      quota: 'The device storage is full',
    },
    /**
     * Why a write failed, by the kind of the store's error; `message` is the store's own words,
     * `names` what still uses the thing.
     */
    failure: ((_kind, message) => message) as (
      kind: string,
      message: string,
      names: string,
    ) => string,
    seedTitle: 'Data could not be loaded',
    seedText: 'The built-in data did not load. Nothing you entered is affected.',
    notSaved: 'Not saved',
    notSavedText: (reason: string) => `${reason}. The setting was not changed.`,
  },
  data: {
    exportButton: 'Export Everything',
    importButton: 'Import File',
    merge: 'Merge',
    replace: 'Replace Everything',
    cancel: 'Cancel',
    undo: 'Undo',
    dismiss: 'Dismiss',
    deleteBackup: 'Delete Import Backup',
    backupHint: 'A copy of your data from before the last import, kept so it can be undone.',
    lastExport: (date: string) => `Last export: ${date}`,
    neverExported: 'Not exported yet.',
    changesSince: (n: number) => `${changes(n)} since the last export.`,
    nothing: 'Nothing to export yet. Seed data is not part of the file.',
    intro: 'Everything you entered goes into one file. Built-in data is not part of it.',
    summary: (counts: string) => `The file has ${counts}.`,
    mergeCounts: (added: number, replaced: number, skipped: number) =>
      `add ${added}, replace ${replaced}, skip ${skipped}`,
    replaceCounts: (added: number, replaced: number, removed: number, kept: number) =>
      `add ${added}, replace ${replaced}, remove ${removed}, keep ${kept}`,
    mergeHint: (counts: string) =>
      `Merge: ${counts}. Your records stay unless the file has a newer version of a drink.`,
    replaceHint: (counts: string) => `Replace Everything: ${counts}.`,
    migrated: (n: number) =>
      `The file was made by an older version (format ${n}) and is converted. Stock in it is not imported: stock is kept with the space now.`,
    seedMismatch: (found: string, own: string) =>
      `The file was made with other built-in data (${found}; this app has ${own}). Some references may not be found.`,
    exported: (counts: string) => `Exported ${counts}`,
    imported: (counts: string) => `Imported ${counts}`,
    undone: 'Import undone',
    reminder: (n: number) => `You have ${changes(n)} since your last export.`,
    notSaved: 'Not saved',
    errors: {
      notMixtura: { title: 'The file is not a Mixtura export.', text: 'Nothing was imported.' },
      newer: {
        title: 'The file is from a newer version',
        text: (found: number, supported: number) =>
          `It is format ${found}; this app reads up to ${supported}. Nothing was imported.`,
      },
      unreadable: {
        title: 'The file cannot be read',
        text: (reason: string) => `${reason}. Nothing was imported.`,
      },
      invalid: {
        title: 'The file does not match the format',
        text: (first: string, more: number) =>
          `${first}${more > 0 ? ` (and ${more} more)` : ''}. Nothing was imported.`,
      },
      tooLarge: {
        title: 'The file is too large',
        text: (mb: number) => `Files up to ${mb} MB are read. Nothing was imported.`,
      },
    },
    kinds: {
      ingredients: ['ingredient', 'ingredients'],
      templates: ['template', 'templates'],
      specs: ['spec', 'specs'],
      affinities: ['pairing', 'pairings'],
    },
    nothingChanged: 'nothing',
  },
  ratings: {
    title: 'Your rating',
    words: { favourite: 'Favourite', good: 'Good', 'not-for-me': 'Not for me' },
    /** The person made in a space on this device only, with the first rating. */
    me: 'Me',
    choosePerson: 'Ratings are personal. Choose who uses this device first.',
    openHousehold: 'Open Household',
    failed: 'The rating could not be saved.',
    together: 'All of us like it',
    unrated: 'Not rated',
    chip: (word: string) => `Rating: ${word}`,
  },
  tasting: {
    preferredTitle: 'Our version',
    preferredTag: 'Preferred',
    isPreferred: 'This is the version we make.',
    notPreferred: 'Mark the version the household makes. The drink opens with it.',
    makePreferred: 'Make this the preferred version',
    clearPreferred: 'Remove the mark',
    preferredFailed: 'The mark could not be saved.',
    newerExists: (n: number) => `Version ${n} is newer.`,
    openNewest: 'Open the newest version',
    title: 'Tasting notes',
    none: 'No tasting notes yet.',
    someone: 'Someone',
    you: 'You',
    label: 'Your note',
    placeholder: 'e.g. too sour, less lime',
    save: 'Save note',
    clear: 'Remove note',
    failed: 'The note could not be saved.',
    choosePerson: 'Tasting notes have an author. Choose who uses this device first.',
    openHousehold: 'Open Household',
    /** Before the text of a note, so author and note do not read as one sentence. */
    author: (name: string) => `${name}:`,
    forVersion: (n: number) => `Version ${n}`,
  },
  spaces: {
    /** Name of the space made on a device that has none; it is on this device only. */
    home: 'Home',
    /** What a space without a name is called. */
    unnamed: 'Space',
    button: 'Spaces',
    title: 'Spaces',
    close: 'Close',
    intro:
      'Stock is kept in a space: your household, or this device alone. The spaces that count decide what you can make.',
    listLabel: 'Spaces',
    countsName: (name: string) => `${name} counts`,
    entry: 'New entries go here',
    lastCounting: 'At least one space has to count.',
    entryCounting: (name: string) =>
      `New entries go to ${name}, so it has to count. Choose another space for new entries first.`,
    forAria: (name: string) => `Spaces for ${name}`,
    sheetTitle: (name: string) => `Spaces for ${name}`,
    addedAt: (space: string) => `Added at ${space}`,
    opened: (date: string) => `Opened ${date}`,
    bestBefore: (date: string) => `Best before ${date}`,
    stillAt: (names: string) => `Still in stock at ${names}`,
    stillMany: (n: number) => `${n} still in stock in other spaces`,
    stateIn: (name: string) => `${name}: in stock`,
    readOnly: 'Spaces cannot be changed while your data cannot be saved.',
    householdLink: 'Open Household',
    householdHint:
      'Spaces are made, named, shared and removed in the Household app, where sync is set up too.',
    status: {
      deviceOnly: 'On this device only',
      never: 'Not synced yet',
      syncing: 'Syncing',
      offline: 'Offline',
      inStep: (when: string) => `In step · ${when}`,
      failed: (why: string) => `Last sync failed: ${why}`,
      justNow: 'just now',
      minutes: (n: number) => `${n} min ago`,
      hours: (n: number) => `${n} h ago`,
      locale: 'en-GB',
      /** Why a cycle failed, in a few words; the Household app says what to do about it. */
      failures: {
        unauthorised: 'the storage refused the access',
        'not-found': 'the storage was not found',
        unreachable: 'the storage could not be reached',
        blocked: 'the browser was not allowed to reach the storage',
        server: 'the storage had a problem',
        conflict: 'another device was writing at the same time',
        'wrong-key': 'the file could not be opened with this space\u2019s secret',
        'newer-version': 'the file was written by a newer version of the app',
        storage: 'this app does not know the kind of storage',
        other: 'the file in the storage could not be read',
      },
    },
  },
  about: {
    version: 'Version',
    licence: 'Licence: AGPL-3.0-or-later',
    updates: 'Updates are checked when you are online.',
    sourceCode: 'Source Code',
    support: 'Support Development',
    /** The accessible name of a link that leaves the app. */
    externalLink: (label: string) => `${label}, needs a connection`,
    dataSources: 'Data sources',
    dataWebsite: (source: string) => `Website: ${source}`,
    licenceText: (licence: string, holder: string) => `Licence text: ${licence}, ${holder}`,
    numbers: 'Notes on the numbers',
    // How well they are known follows the data; test/about-notes.test.ts pins it.
    numbersNotes: [
      'ABV, sugar and acid of a drink are calculated from the amounts and the values of each ingredient, after the water from the ice.',
      'The water from the ice is an estimate for each method. For stirring and shaking it follows published figures at second hand, for building and blending it is an assumption.',
      'The usual ranges are calculated from one typical recipe for each template. They are a model, not yet checked against a source.',
    ],
  },
  browse: {
    // The hint must fit the field at 360 px; the label says what is searched.
    searchLabel: 'Search drinks by name, ingredient or tag',
    searchHint: 'Search drinks',
    clearSearch: 'Clear Search',
    filters: 'Filters',
    filtersActive: (n: number) => `Filters, ${n} active`,
    closeFilters: 'Close filters',
    clearFilters: 'Clear Filters',
    showDrinks: (n: number) => `Show ${n} ${n === 1 ? 'Drink' : 'Drinks'}`,
    removeFilter: (label: string) => `Remove filter ${label}`,
    sort: {
      button: (word: string) => `Sort, ${word}`,
      menu: 'Sort drinks by',
      words: { name: 'Name', changed: 'Recently changed', template: 'Template' },
      sortedBy: (word: string) => `Sorted by ${word}`,
    },
    groups: {
      makeable: 'Availability',
      template: 'Template',
      method: 'Method',
      base: 'Base',
      strength: 'Strength',
      alcohol: 'Alcohol',
      status: 'Status',
      rating: 'Rating',
    },
    statusChip: (word: string) => `Status: ${word}`,
    statusHint: 'Retired drinks are hidden unless you choose Retired.',
    availability: {
      yes: 'Can make now',
      substitute: 'With a substitute',
      one: 'Missing one',
      markStockFirst: 'Mark stock first',
      chip: (label: string) => label,
      tagMakeable: 'Can make',
      tagSubstitute: 'With substitute',
      tagMissing: (name: string) => `Missing ${name}`,
      tagMissingMany: (n: number) => `Missing ${n}`,
      openStock: 'Open Stock',
    },
    strengthBands: {
      lt14: 'Under 14 % ABV',
      '14-22': '14 to 22 % ABV',
      '22-30': '22 to 30 % ABV',
      ge30: '30 % ABV and over',
    },
    strengthHint:
      'Alcohol by volume after dilution; ranges chosen between the usual ranges of the templates, an assumption.',
    strengthUnknown: (n: number) =>
      `${n} ${n === 1 ? 'drink has' : 'drinks have'} no ABV figure and ${n === 1 ? 'is' : 'are'} left out of strength ranges.`,
    alcohol: {
      none: 'Without alcohol (calculated)',
      low: 'Low ABV',
      /** The class in words on a row; also the chip. */
      classWords: { none: 'Without alcohol (calculated)', low: 'Low ABV' } as Record<
        string,
        string
      >,
      /** The lines of Settings in the hint below. */
      exactlyNone: 'exactly 0 %',
      below: (pct: number) => `below ${pct} %`,
      upTo: (pct: number) => `up to ${pct} %`,
      hint: (without: string, low: string) =>
        `Calculated ABV after dilution, never a legal label. Without alcohol: ${without}. Low ABV: above that and ${low}. Change the lines in Settings.`,
      tally: (none: number, low: number, unknown: number) =>
        `With the lines in Settings: ${none} without alcohol, ${low} low ABV, ${unknown} not classified.`,
      unknownCount: (n: number) => `${n} could not be classified`,
      unknownTitle: 'Why they are not in the result',
      unknownIntro:
        'These drinks match the search and the other filters, but their alcohol class cannot be calculated, so they are in neither alcohol filter.',
      reasons: {
        'no-dilution': 'The method gives no dilution figure (muddled, layered or no method)',
        'unknown-abv': 'An ingredient has no ABV figure',
        'excluded-line': 'A line is left out of the figures and may hold alcohol',
        'invalid-thresholds': 'The lines in Settings are not valid',
        balance: 'The figures could not be computed',
      } as Record<string, string>,
      unknownDrink: (name: string, ingredients: string[]) =>
        ingredients.length > 0 ? `${name}: ${ingredients.join(', ')}` : name,
    },
    templateChip: (name: string) => `${name} template`,
    baseChip: (name: string) => `Base: ${name}`,
    abvRow: (pct: number) => `${Math.round(pct)} % ABV`,
    abvNone: 'No ABV figure',
    count: (shown: number, total: number) =>
      shown === total ? `${total} drinks` : `${shown} of ${total} drinks`,
    showMore: 'Show more drinks',
    noHit: 'No drink matches the search and filters.',
    selectDrink: 'Select a drink to read its spec.',
    selectTemplate: 'Select a template to read its slots and ranges.',
    loading: 'Loading drinks',
    noData: 'No drinks yet.',
    loadFailedTitle: 'Data could not be loaded',
    loadFailedText: 'The built-in data did not load. Nothing you entered is affected.',
    /** The technical reason under a failed load, from the store or the engine. */
    loadDetail: (reason: string) => reason,
    dataInvalid: (reason: string) => `The ingredient data is not usable: ${reason}.`,
    tryAgain: 'Try Again',
  },
  stock: {
    viewsLabel: 'Stock views',
    summary: (n: number) => `${n} in stock`,
    makeableLine: (makeable: number, one: number) =>
      `${makeable} ${makeable === 1 ? 'drink' : 'drinks'} you can make now, ${one} missing one ingredient`,
    showMakeable: 'Show drinks you can make',
    searchLabel: 'Search stock',
    searchHint: 'Search or add by name, for example Campari',
    clearSearch: 'Clear Search',
    show: { all: 'All', in: 'In stock', out: 'Not in stock' },
    showGroup: 'Show',
    markVisible: 'Mark All Visible',
    clearVisible: 'Clear Visible',
    typeNote:
      'Marking a type, such as Gin, means you have some of it. A drink that names a product needs that product marked.',
    noHit: 'No ingredient matches.',
    create: (text: string) => `Create “${text}”`,
    created: (name: string) => `Created ${name} and marked it in stock`,
    cannotCreate: 'Your data cannot be saved here, so the ingredient cannot be created.',
    other: 'Other ingredients',
    inStock: 'In stock',
    out: 'Out',
    notTracked: 'Not tracked',
    inDrinks: (n: number) => `In ${n} ${n === 1 ? 'drink' : 'drinks'}`,
    checkName: (name: string) => `${name}, in stock`,
    expand: (name: string) => `Show ${name} contents`,
    collapse: (name: string) => `Hide ${name} contents`,
    markCommon: (n: number) => `Mark the ${n} Most Used`,
    commonHint: 'The ingredients that most drinks in the built-in data name.',
    readOnly: 'Stock cannot be changed while your data cannot be saved.',
    marked: (name: string) => `Marked ${name} in stock`,
    markedType: (name: string) =>
      `Marked ${name} in stock. Drinks that name a specific product need that product marked.`,
    markedOut: (name: string) => `Marked ${name} out of stock`,
    markedMany: (n: number) => `Marked ${n} ${n === 1 ? 'ingredient' : 'ingredients'} in stock`,
    clearedMany: (n: number) =>
      `Marked ${n} ${n === 1 ? 'ingredient' : 'ingredients'} out of stock`,
  },
  buyNext: {
    substitutes: 'Count drinks that need only a substitute from the same class',
    explain: 'Ingredients ranked by how many more drinks you could make by adding just that one.',
    unlocks: (n: number) => `Unlocks ${n} ${n === 1 ? 'drink' : 'drinks'}`,
    more: (n: number) => `and ${n} more`,
    haveIt: 'Have It',
    haveItName: (name: string) => `Have it: ${name}`,
    added: (name: string) => `Added ${name} to stock`,
    kindType: 'Type: any product of it works',
    kindProduct: 'Product',
    alsoBy: (type: string, names: string, more: number) =>
      `Products that count as ${type}: ${names}${more > 0 ? ` and ${more} more` : ''}`,
    substituteOnly: (n: number) => `${n} of them with a substitute`,
    showDrinks: (name: string) => `Show the drinks ${name} unlocks`,
    hideDrinks: (name: string) => `Hide the drinks ${name} unlocks`,
    rank: (n: number) => `${n}`,
    showMore: 'Show more ingredients',
  },
  templates: {
    searchLabel: 'Search templates',
    clearSearch: 'Clear Search',
    drinksCount: (n: number) => `${n} ${n === 1 ? 'drink' : 'drinks'}`,
    user: 'User',
    variantOf: (name: string) => `Variant of ${name}`,
    noHit: 'No template matches.',
    noDrinks: 'No drinks follow this template yet.',
    slots: 'Slots',
    optional: 'optional',
    optionalRoles: (roles: string) => `Optional: ${roles}`,
    method: 'Method',
    glass: 'Glass',
    ratioSource: 'Ratios from',
    usualRanges: 'Usual ranges after dilution',
    noRanges: 'No usual range for this template',
    /** How well the numbers are known, as one sentence for people (no field names). */
    basis: (subject: 'both' | 'bands' | 'ranges', evidence: string) =>
      `${templateBasisSubject[subject]} ${templateBasisEvidence[evidence] ?? templateBasisEvidence.unstated}.`,
    drinks: 'Drinks that follow it',
    showInDrinks: 'Show in Drinks',
    notFoundTitle: 'This template is not here',
    notFoundText: 'The link points to a template that was deleted or never existed.',
    openTemplates: 'Open Templates',
    partsRange: (min: number, max: number) =>
      min === max
        ? `${trimParts(min)} ${min === 1 ? 'part' : 'parts'}`
        : `${trimParts(min)}\u2013${trimParts(max)} parts`,
  },
  spec: {
    ingredients: 'Ingredients',
    notes: 'Notes',
    method: 'Method',
    glass: 'Glass',
    garnish: 'Garnish',
    optional: 'optional',
    orLine: (text: string) => `or ${text}`,
    servings: 'Servings',
    servingsValue: (n: number) => (n === 1 ? '1 drink' : `${n} drinks`),
    fewerServings: 'One fewer drink',
    moreServings: 'One more drink',
    servingsFigures: 'The figures are for one drink.',
    batch: 'Batch',
    batchOpen: 'Open the batch',
    top: 'Top',
    topWith: (volume: string) => `Top, ${volume}`,
    addVolume: 'Add Volume',
    changeVolume: 'Change',
    changeVolumeAria: 'Change the what-if volume',
    clearVolume: 'Clear',
    clearVolumeAria: 'Clear the what-if volume',
    volumeField: 'Volume of the top',
    volumeHint: 'For example 90 or 3 oz. Used for the figures only, not saved.',
    volumeInvalid: 'Enter a volume above 0 and up to 2000 ml, for example 90 or 3 oz.',
    whatIf: 'What-if, not saved',
    setVolume: 'Set',
    cancel: 'Cancel',
    unknownIngredient: 'Unknown ingredient',
    notInData: 'Not in the current data',
    openPrepared: (name: string) => `Open the spec of ${name}`,
    prepared: 'Prepared',
    builtIn: 'Built-in',
    version: (n: number) => `Version ${n}`,
    status: { draft: 'Draft', 'on-menu': 'On menu', retired: 'Retired' },
    templateTag: (name: string) => `${name} template`,
    suggestedTag: (name: string) => `${name} template (suggested)`,
    noTemplate: 'No template',
    noTemplateNote: 'This drink fits none of the templates. That is a normal state.',
    unknownTemplate: 'The template of this drink is not in the current data.',
    source: (name: string, licence: string) => `From ${name}, ${licence}`,
    sourceLink: 'About',
    notFoundTitle: 'This drink is not here',
    notFoundText: 'The link points to a drink that was deleted or never existed.',
    trySwap: 'Try a Swap',
    editAria: (name: string) => `Edit ${name}`,
    riff: 'Riff',
    edit: 'Edit',
    soon: 'Not built yet',
    roles: {
      base: 'Base',
      modifier: 'Modifier',
      sweet: 'Sweet',
      sour: 'Sour',
      bitter: 'Bitter',
      accent: 'Accent',
      texture: 'Texture',
      lengthener: 'Lengthener',
    },
    noRole: 'No role',
    methods: {
      shake: 'Shake, strain',
      stir: 'Stir, strain',
      build: 'Build over ice',
      blend: 'Blend',
      layer: 'Layer',
      muddle: 'Muddle',
    },
  },
  balance: {
    title: (gerund: string | undefined) => (gerund ? `Balance After ${gerund}` : 'Balance'),
    gerunds: {
      shake: 'Shaking',
      stir: 'Stirring',
      build: 'Building',
      blend: 'Blending',
      layer: 'Layering',
      muddle: 'Muddling',
    },
    figures: { abv: 'ABV', sugar: 'Sugar', acid: 'Acid' },
    position: { within: 'Within', below: 'Below', above: 'Above' },
    positionFull: {
      within: 'Within the usual range',
      below: 'Below the usual range',
      above: 'Above the usual range',
    },
    footer: (lo: string, hi: string, unit: string) => `Usual range ${lo}\u2013${hi} ${unit}`,
    footerFull: (lo: string, hi: string, unit: string) => `Usual range ${lo} to ${hi} ${unit}`,
    footerAssumed: (lo: string, hi: string, unit: string) =>
      `Assumed range ${lo}\u2013${hi} ${unit}`,
    noRangeDrink: 'No usual range for this drink',
    noRangeTemplate: 'No usual range for this template',
    noFigure: 'No figure',
    noFigureNamed: (names: string, property: string) => `No figure: ${lacks(names, property)}`,
    /** Why there is no figure, when no ingredient can be named: the engine's own words. */
    noFigureReason: (reason: string) => reason,
    /** The balance could not be computed at all. */
    failure: (reason: string) => `No figure: ${reason}`.trim(),
    lacks,
    acidNotKnown: 'Acid is not known for these ingredients.',
    empty: 'Add ingredients and a method to see the balance.',
    noFigureDilution: 'No figure after dilution: the drink has no method the model knows',
    unknown: 'unknown',
    volume: (ml: number) => `Volume after dilution ${Math.round(ml)} ml`,
    unverified: 'Ranges come from a model and are not yet checked against a source.',
    detailsLabel: 'Details',
    detailsAria: 'Details: how the balance is computed',
    moreFigures: 'More figures',
    abvBefore: 'ABV before dilution',
    sugarAcidRatio: 'Sugar to acid',
    ratioUnit: 'g per g',
    ratioUndefined: 'no acid in the drink',
    ukUnits: 'Units of alcohol',
    ukUnitsUnit: 'UK units',
    estimatedNote: (names: string) => `Counted with a table volume (an estimate): ${names}.`,
    notCounted: 'Not counted in the figures',
    notCountedLead: 'The figures above leave out these lines:',
    notCountedReason: {
      'top-without-volume': 'no volume given',
      'counted-without-volume': 'no volume known per unit',
    },
    howTitle: 'How the figures are computed',
    how: [
      'Amounts are converted to millilitres; volumes are added.',
      'ABV, sugar and acid are sums over the lines divided by the volume after dilution.',
      'Dilution adds water as a fraction of the volume, chosen by method.',
      'A figure whose ingredient lacks the value is shown as unknown, never as 0.',
      'Optional lines are counted; a range line uses its lower amount.',
    ],
    dilution: (method: string, pct: number, basis: string) =>
      `Dilution for ${method}: ${pct} % water added (${basis}).`,
    basisHeading: 'Basis of the ranges',
    basisLine: (evidence: string, source: string | undefined) =>
      `Ranges: ${evidence}${source ? `; ${source}` : ''}.`,
    evidence: {
      verified: 'verified against a source',
      secondary: 'from a secondary source',
      derived: 'derived from other numbers',
      assumption: 'assumption, unverified',
      unstated: 'basis not stated',
    },
    dilutionBasis: {
      sourced: 'from a source',
      assumption: 'assumption, unverified',
      override: 'set for this drink',
    },
    trackLabel: (
      name: string,
      value: string,
      unit: string,
      lo: string,
      hi: string,
      position: string,
    ) => `${name} ${value} ${unit}, usual range ${lo} to ${hi} ${unit}: ${position}`,
    trackAssumed: (name: string, value: string, unit: string, lo: string, hi: string) =>
      `${name} ${value} ${unit}, assumed range ${lo} to ${hi} ${unit}, not checked against a source`,
    trackNoValue: (name: string, lo: string, hi: string, unit: string, assumed: boolean) =>
      `${name}: no figure, ${assumed ? 'assumed' : 'usual'} range ${lo} to ${hi} ${unit}`,
  },
  batch: {
    title: (n: number) => `Batch of ${n === 1 ? '1 drink' : `${n} drinks`}`,
    titleVolume: (volume: string) => `Batch of ${volume}`,
    close: 'Close the batch',
    mode: 'Make a batch for',
    byDrinks: 'Drinks',
    byVolume: 'Volume',
    drinksField: 'Number of drinks',
    drinksHint: (max: number) => `A whole number from 1 to ${max}.`,
    drinksInvalid: (max: number) => `Enter a whole number of drinks from 1 to ${max}.`,
    volumeField: 'Target volume',
    volumeHint: 'Milliliters, or add a unit: 1 l, 32 oz. The batch is as many servings as fit.',
    volumeInvalid: 'Enter a volume above 0 and up to 100 l, for example 1 l, 750 or 32 oz.',
    set: 'Set',
    servingsFor: 'Servings',
    servingsOf: (n: number, pour: string) => `${n} of ${pour}`,
    tooSmall: (pour: string) =>
      `That is less than one serving. One drink is ${pour}; enter at least that.`,
    lines: 'Mix',
    water: 'Water to add',
    total: 'Total volume',
    pour: 'Pour per serving',
    yield: 'Yield',
    yieldValue: (n: number) => `${n} ${n === 1 ? 'serving' : 'servings'}`,
    shelfLife: 'Shelf life',
    unknown: 'Unknown',
    shelfDays: (days: number, name: string) =>
      `${days} ${days === 1 ? 'day' : 'days'}, set by ${name}`,
    shelfMissing: (names: string) => `No shelf life stored for ${names}`,
    dilutionBasis: (method: string, pct: number, basis: string) =>
      `Water is the dilution of ${method.toLowerCase()}: ${pct} % of the mix (${basis}). One drink is poured from the batch as it is.`,
    atTheGlass: (names: string) => `Poured at the glass, not in the batch: ${names}.`,
    notCounted: (names: string) => `Not in the totals (no volume known): ${names}.`,
    noVolumeLine: 'not in the totals',
    rounded: (ml: string) => `rounded by ${ml}`,
    noDilution: 'A batch needs a method the model knows. This drink has none.',
    failed: (reason: string) => `No batch: ${reason}`,
  },
  placeholder: 'This screen is built in a later step.',
} as const;

export const strings = inLang(stringsEn, stringsDe);
