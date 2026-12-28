// Texts of the classics: the native Linux app's start page, the lists by country, the dish,
// cooking step by step, keeping a dish in the notebook, and the settings for skills and content language. Wording never
// judges a dish. The content of a dish or a technique is in the file of that dish, in two languages.
import type { AddStage, Country, Course, TechniqueLevel } from '@culina/engine';

export const classicsStrings = {
  // The title of the native Linux app's start page
  startTitle: 'What do you want to cook?',
  // Lists
  classicsTitle: 'Classics',
  backToCountry: (country: string): string => `Back to ${country}`,
  countries: {
    de: 'Germany',
    it: 'Italy',
    fr: 'France',
    es: 'Spain',
    gb: 'Britain',
    gr: 'Greece',
    tr: 'Turkey',
    us: 'the United States',
    mx: 'Mexico',
    in: 'India',
    th: 'Thailand',
    cn: 'China',
    jp: 'Japan',
  } satisfies Record<Country, string>,
  listLabel: (country: string): string => `Classics from ${country}`,
  emptyCountry: 'No dishes from here yet. More are added over time.',
  unknownCountry: 'This country is not in the list.',
  withoutMeat: 'Without meat and fish',
  withMeat: 'With meat or fish',
  course: {
    starter: 'Starter',
    soup: 'Soup',
    main: 'Main course',
    side: 'Side dish',
    dessert: 'Dessert',
    baking: 'Baking',
    sauce: 'Sauce',
    breakfast: 'Breakfast',
    snack: 'Snack',
  } satisfies Record<Course, string>,
  // Dish
  unknownDish: 'This dish is not in the list.',
  originalName: (name: string): string => `Original name: ${name}`,
  // The season table (data/seasons.json): what of the dish is harvested this month.
  seasonNow: (names: string): string => `In season now: ${names}`,
  seasonBasis: 'The app’s judgement, for Germany.',
  sourceHeading: 'Source',
  /** The one closed disclosure at the end of a dish page: where it comes from and who made it. */
  aboutHeading: 'About this recipe',
  // The year only once: some titles end with the imprint and its year already.
  sourceLine: (author: string, title: string, year: number): string =>
    `${title}`.includes(`${year}`) ? `${author}, ${title}` : `${author}, ${title}, ${year}`,
  sourcePlace: (place: string): string => `Place: ${place}`,
  sourceLink: 'Open the source',
  sourceLicence: (licence: string): string => `Licence: ${licence}`,
  // A recipe of the project's own (docs/decisions/own-recipes.md): what stands in place of a source.
  ownSource:
    'A recipe of this app, not from a source: written by an AI model from general cooking knowledge.',
  ownChecked: 'Read a second time by another AI session. Nobody of the project has cooked it.',
  ownPersons: (n: number): string => `Written for ${n} persons.`,
  /** Above the choices of a base whose slots have alternatives. */
  fillingHeading: 'Choose what goes in',
  /** A frame: the app's own composition of shipped recipes. */
  frameSource: 'Put together by this app from its own recipes. Each part is a recipe of its own:',
  framePartOwn: (name: string): string => `${name}: a recipe of this app, written by an AI model.`,
  framePartCited: (name: string, author: string, title: string, year: number): string =>
    `${name}: after ${author}, ${title} (${year}).`,
  frameChecked:
    'Each part was read a second time. Nobody read the combination as a whole, and nobody has cooked it.',
  /** A framework: a frame with ingredient slots (docs/decisions/frameworks.md). */
  frameworkSource:
    'Put together by this app: the shares by weight, the amounts and the options are its own, written by an AI model.',
  frameworkParts: 'The recipes it takes, each a recipe of its own:',
  frameworkChecked:
    'Read a second time by another AI session, as each recipe it takes. Nobody of the project has cooked it.',
  personsStated: (n: number): string => `The source gives its amounts for ${n} persons.`,
  personsSettled: (n: number): string => `The source names no number; we took ${n} persons.`,
  portionsLabel: 'Portions',
  portionsFewer: 'Fewer portions',
  portionsMore: 'More portions',
  portionsUnknown: 'Enter a number of portions above zero to see the amounts.',
  ingredientsHeading: 'Ingredients',
  dishHeading: 'For the dish',
  stepsHeading: 'Method',
  toTaste: 'to taste',
  asNeeded: 'as needed',
  settledMark: 'settled by us',
  settledStar: 'amount set by us, see About this recipe',
  settledNote: '* The source gives no amount here; the one shown is a starting point we set.',
  amountRange: (a: string, b: string): string => `${a} to ${b}`,
  optional: 'optional',
  remarksHeading: 'Remarks on the source',
  remarkLine: (name: string, original?: string, remark?: string): string =>
    [`${name}:`, original === undefined ? undefined : `“${original}”`, remark]
      .filter((x) => x !== undefined)
      .join(' '),
  remarkDish: (note: string): string => `Dish: ${note}`,
  remarkStep: (n: number, remark: string): string => `Step ${n}: ${remark}`,
  checkMethod: {
    'page-image': 'The numbers were compared with the page image.',
    'second-edition': 'The numbers were compared with a second edition or scan.',
    'second-reader': 'A second person read the same text.',
  },
  cookButton: 'Cook step by step',
  recipeHeading: 'Whole recipe',
  // Cooking
  stepHeading: (n: number, total: number): string => `Step ${n} of ${total}`,
  noSteps: 'This dish has no steps yet. The recipe shows the ingredients.',
  stepFrom: (component: string): string => `From: ${component}`,
  usesHeading: 'You use',
  timeLabel: (text: string): string => `Time: ${text}`,
  temperatureLabel: (text: string): string => `Temperature: ${text}`,
  minutes: (a: string, b?: string): string => (b === undefined ? `${a} min` : `${a} to ${b} min`),
  seconds: (a: string, b?: string): string => (b === undefined ? `${a} s` : `${a} to ${b} s`),
  hours: (a: string, b?: string): string => (b === undefined ? `${a} h` : `${a} to ${b} h`),
  celsius: (a: string, b?: string): string => (b === undefined ? `${a} °C` : `${a} to ${b} °C`),
  fahrenheit: (a: string, b?: string): string => (b === undefined ? `${a} °F` : `${a} to ${b} °F`),
  back: 'Back',
  next: 'Next',
  finish: 'Finish',
  stepsLabel: 'Steps',
  // Technique note
  noteHeading: (name: string): string => `Technique: ${name}`,
  noteMore: 'Why, and where it comes from',
  /** A short label in front of the source's title; the level is not a sentence. */
  noteLevel: {
    studied: 'Study',
    textbook: 'Textbook',
    tested: 'Kitchen test',
    authority: 'Authority',
    tradition: 'Tradition',
  } satisfies Record<TechniqueLevel, string>,
  noteSources: 'Sources',
  noteSource: (level: string, title: string, place: string): string =>
    `${level} · ${title}, ${place}`,
  noteSourceBook: (line: string, isbn: string): string => `${line} (ISBN ${isbn})`,
  iKnowThis: 'I know this',
  learnedDone: (name: string): string =>
    `Marked as learned: ${name}. Its note is not shown again. Settings can bring it back.`,
  // Today's learning point (docs/behaviour.md#todays-learning-point)
  pointHeading: "Today's learning point",
  /** The one line at the start of cooking: where the point comes up. */
  pointAtStep: (step: number): string => `Watch for it at step ${step}.`,
  pointAsk: 'Got it?',
  pointYes: 'Yes, mark as learned',
  pointNotYet: 'Not yet',
  pointKept: 'Not marked. It stays the learning point of this dish.',
  // Handling note
  handlingHeading: (name: string): string => `Handling: ${name}`,
  // Substitutes
  insteadButton: 'Instead',
  insteadLabel: (name: string): string => `Instead of ${name}`,
  factorQuarter: 'Amount: about a quarter',
  factorThird: 'Amount: about a third',
  factorHalf: 'Amount: about half',
  factorTwoThirds: 'Amount: about two thirds',
  factorThreeQuarters: 'Amount: about three quarters',
  factorSame: 'Amount: the same',
  factorOneAndHalf: 'Amount: about one and a half times',
  factorTwice: 'Amount: about twice',
  factorTimes: (n: string): string => `Amount: about ${n} times`,
  // End of cooking
  doneHeading: 'Done cooking',
  doneText: 'You can keep this dish in your notebook and change it as you like.',
  keepButton: 'Keep in my notebook',
  /** The same action on the dish page, where the star in the header is the other one. */
  copyButton: 'Copy to my notebook to change it',
  keepWorking: 'Keeping the dish…',
  keepNote: 'It becomes version 1 of your own dish, with its source named.',
  keepCannot: (names: string): string =>
    `This dish cannot be kept yet: the notebook does not know ${names}. The recipe stays here to cook.`,
  keepProblem: 'The dish could not be kept this time. The recipe is unchanged.',
  backToRecipe: 'Back to the recipe',
  // My variation: the dish with the chosen fillings saved under a name, linked to the shipped dish.
  variation: {
    save: 'Save as my variation',
    nameLabel: 'Name of your variation',
    /** The dish and what the cook chose for it. */
    name: (dish: string, options: string): string => `${dish} (${options})`,
    confirm: 'Save',
    cancel: 'Cancel',
    needsName: 'Give it a name to save it.',
    saved: (name: string): string => `Saved ${name} in your notebook`,
    heading: 'My variations',
    basedOn: 'Based on:',
  },
  // Settings
  skillsHeading: 'Skills you marked as learned',
  skillsNone: 'None yet. Mark a technique with “I know this” while cooking.',
  skillsListLabel: 'Learned skills',
  teachAgain: 'Teach again',
  teachAgainLabel: (name: string): string => `Teach again: ${name}`,
  iKnowThisLabel: (name: string): string => `I know this: ${name}`,
  taughtAgain: (name: string): string => `The note for ${name} is shown again.`,
  // Technique pages (docs/behaviour.md#technique-pages): the list, one technique with its dishes.
  techniques: {
    title: 'Skills',
    listIntro: 'The skills in the order a home cook meets them. Open one for what it does.',
    listLabel: 'Skills',
    stageNames: {
      prep: 'Knife and prep',
      heat: 'Heat: searing, frying, sautéing',
      wet: 'Wet cooking: boiling, braising',
      sauces: 'Sauces and emulsions',
      dough: 'Doughs and baking',
    },
    stageProgress: (done: number, total: number): string => `${done} of ${total}`,
    stateLearned: 'Learned',
    statePractised: (n: number): string =>
      n === 1 ? 'Practised in 1 dish' : `Practised in ${n} dishes`,
    stateNew: 'New',
    practiseWith: 'Practise with:',
    nextSkill: 'Skill to practise next:',
    tryDish: 'try',
    nextMark: 'Next',
    /** The link from a technique note. */
    pageLink: (name: string): string => `More about ${name}`,
    backToList: 'All skills',
    unknown: 'There is no technique with that address.',
    learnedMark: 'Learned',
    dishCount: (n: number): string => (n === 1 ? '1 dish' : `${n} dishes`),
    doesHeading: 'What it does',
    learnedLine: 'You marked this as learned. Its note is not shown while you cook.',
    notLearnedLine: 'Not marked as learned yet. Its note shows at the first step that uses it.',
    dishesHeading: 'Dishes that practise it',
    dishesLabel: 'Dishes that practise this technique',
    dishesNone: 'No dish practises this technique yet.',
    dishesNoneFiltered: 'None of the dishes your choice keeps practises this technique.',
    /** @param choices - The active choices of the one dish filter by name, joined. */
    filterOn: (choices: string): string =>
      `Only dishes like your choice under "What you feel like": ${choices}.`,
  },
  /** What a framework says on a frame's dish screen (docs/behaviour.md#what-a-frame-says). */
  framework: {
    /** Heading of the parts and why each is there. */
    whyHeading: 'What each part brings',
    /** Before the technique of a part, as a link to its page. */
    whyTechnique: 'Technique:',
    /** The last step of a frame, after the steps of its parts. */
    tasteStep: 'Taste and adjust',
    /** Above the named combinations, inside "Choose what goes in". */
    combinationsLabel: 'Combinations that work',
    /** Heading of the questions. */
    questionsHeading: 'Questions',
    /** Under an answer that is the app's judgement. */
    judgement: 'A judgement of this app, written by an AI model. Nobody has cooked it.',
    /** Under an answer from a source. */
    sourced: (source: string): string => `Source: ${source}`,
  },
};

// Texts of the "Goes with" section of a dish: ingredients that share flavour molecules with
// those of the dish. The wording says what was computed and never that a pairing is right.

export const pairingStrings = {
  heading: 'Goes with',
  intro: 'Ingredients that share more flavour molecules with this dish than they usually do:',
  rowWith: (names: string): string => `with ${names}`,
  listLabel: 'Ingredients that go with this dish',
  none: 'Nothing stands out for the ingredients of this dish.',
  unknown: 'The flavour data does not know the ingredients of this dish.',
  notLoaded: 'The flavour data could not be loaded.',
  loading: 'Loading the flavour data…',
  hint: 'A hint, not a rule: it is computed from the flavour molecules found in each ingredient.',
  limits: 'The data has no amounts and says nothing about sweet, sour, salty or bitter.',
  source: 'Data: FlavorDB (Garg et al., Nucleic Acids Research 2017), CC BY-NC-SA 3.0.',
  links: 'Which ingredient here stands for which one there is this app’s judgement.',
  editorEmpty:
    'Choose a first ingredient or component above; what goes with it is then shown here.',
  editorIntro:
    'Ingredients that share more flavour molecules with what is in this dish than they usually do. Tap one to add it.',
  add: (name: string): string => `Add ${name} to the dish`,
  // The project's own table of pairs (data/affinities.json), shown before the computed ones.
  provenHeading: 'Proven together',
  provenBasis: 'What cooks commonly combine: a judgement of this app, written by an AI model.',
  provenListLabel: 'Ingredients commonly combined with what is in this dish',
  tapToAdd: 'Tap one to add it.',
  computedHeading: 'From the flavour data',
  // The offers are grouped by what a cook looks for (data/ingredient-roles.json, `offerRoles`).
  roleHeading: {
    vegetable: 'Another vegetable',
    protein: 'A protein',
    spice: 'A spice or aromatic',
    sauce: 'Something for the sauce',
    finish: 'To finish',
    other: 'Something else',
  },
  roleBasis:
    'Grouped by what a cook looks for, fruit with the vegetables: a judgement of this app, written by an AI model.',
};

// "When to add" in the dish editor's "Goes with": the seven stages of the table (data/add-stages.json)
// as a cook would say them, and whose judgement they are. Wording never says right or wrong.
export const stagesStrings = {
  words: {
    fat: 'First, the fat for the pan',
    aromatics: 'At the start, with the onions',
    hard: 'Early, it needs a long time',
    medium: 'In the middle of the cooking',
    soft: 'Late, only for a short time',
    liquid: 'With the liquid, for the sauce',
    finish: 'At the end, off the heat',
  } satisfies Record<AddStage, string>,
  /** The second stage of an ingredient that goes in elsewhere in a stew; `words` starts lower case. */
  stew: (words: string): string => `in a stew: ${words}`,
  /** Said once under a list that shows stages. */
  basis: 'When to add: a judgement of this app, written by an AI model. Nobody has cooked it.',
};
