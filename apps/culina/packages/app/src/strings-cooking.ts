// Texts of "Cooking now". Wording never judges: an ingredient fits less, it is never wrong, and no
// data is not a bad fit.
export const cookingStrings = {
  title: 'Cooking now',
  /** The way in from Cook: a name and one line under it. */
  entry: 'Cooking now',
  entryHint: 'Tick what is in the pan and see what fits.',
  intro:
    'Tick what is in the pan. The list shows how well each ingredient fits with it. Nothing here is written to your stock.',
  panHeading: 'In the pan',
  panEmpty: 'Nothing in the pan yet. Tap an ingredient below or search for one.',
  /** Under the chips from two on: they are sorted by when they go in (docs/add-stages.md). */
  panOrder: 'In the order they go into the pan, as far as the app knows.',
  panListLabel: 'Ingredients in the pan',
  remove: (name: string): string => `Remove ${name} from the pan`,
  removed: (name: string): string => `${name} is out of the pan.`,
  undo: 'Undo',
  startOver: 'Start over',
  startedOver: 'The pan is empty.',
  saveAsDish: 'Save as dish',
  saveProblem: 'The dish could not be started: the ingredients could not be saved.',
  searchLabel: 'Search an ingredient',
  listHeading: 'What fits',
  listLabel: 'Ingredients by how well they fit the pan',
  /** Above the list while the pan is empty: nothing can be ranked yet. */
  listEmptyPan:
    'Every ingredient is listed by name. Tick one and the list is ordered by how well each fits.',
  /** The pan holds only ingredients the flavour data does not know. */
  panUnknown: 'The flavour data does not know what is in the pan, so no fit can be shown.',
  bands: {
    strong: 'Strong fit',
    some: 'Good fit',
    maybe: 'Might work',
    little: 'Little fit',
    none: 'No data',
  },
  /** The headings of the list: cooks pair these with several / one of the pan's ingredients; the flavour data alone suggests these; the rest. */
  sections: {
    strong: 'Strong fit',
    some: 'Good fit',
    maybe: 'Might work',
    rest: 'Everything else',
  },
  rowWith: (names: string): string => `shares flavour with ${names}`,
  rowProven: (names: string): string => `goes with ${names}`,
  /** Read before each row's name by a screen reader: a tap on the row puts it in the pan. */
  addLead: 'Add to the pan:',
  /** Under the ranking: the foods that stand for one entity of the data are listed once. */
  grouped:
    'Foods the flavour data does not tell apart, such as the kinds of milk, are listed once. A search finds each of them.',
  noMatch: 'No ingredient has that name.',
  more: (n: number): string => `Show ${n} more`,
  /** One quiet line while "Without meat and fish" is on in the dish filter. */
  filterOn: 'Without meat and fish is on: meat and fish are not offered.',
  filterUnknown: (n: number): string =>
    `${n} ${n === 1 ? 'ingredient' : 'ingredients'} the catalogue cannot tell ${n === 1 ? 'is' : 'are'} left out too.`,
  filterWhere: 'You can change it on Cook.',
  basis:
    'Strong and good fits are what cooks commonly combine. "Might work" comes from shared flavour compounds.',
};
