// Texts of the variety view in the Notebook (docs/behaviour.md#variety). Wording is quiet: no
// streak, no score, no goal, nothing that says a cook ought to have done more.
export const varietyStrings = {
  title: 'Variety',
  intro:
    'What the days you marked as cooked say about your cooking. A dish counts once, on the day you last marked it as cooked.',
  emptyNone:
    'No dish is marked as cooked yet. When you mark one, this page shows what your cooking has covered.',
  emptyFiltered: 'None of the dishes your choice keeps is marked as cooked yet.',
  yearHeading: 'In the last 12 months',
  yearNone: 'No dish was marked as cooked in the last 12 months.',
  cuisines: 'Cuisines',
  frames: 'Put together',
  techniques: 'Techniques',
  listLabel: (kind: string, period: string): string => `${kind}, ${period}`,
  longHeading: 'Not for a long time',
  longIntro:
    'Cooked before, but not in the last 3 months. Each one opens the dishes it stands for.',
  longNone: 'Nothing to show: all you cooked before, you cooked again in the last 3 months.',
  lastCooked: (ago: string): string => `last cooked ${ago}`,
  openLabel: (name: string, ago: string): string => `${name}, last cooked ${ago}: show the dishes`,
};
