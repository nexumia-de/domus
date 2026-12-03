// The parts of the Notebook as the row of links at the top of its screens: Components, Dishes and
// Variety.
import { hashFor, type Route } from '../router';
import { strings } from '../strings';
import { sectionTabs } from './section-tabs';

export const notebookTabs = (route: Route): HTMLElement =>
  sectionTabs(strings.notebook.sectionsLabel, [
    {
      label: strings.screens.components.title,
      hash: hashFor('components'),
      current: route === 'components',
    },
    { label: strings.screens.dishes.title, hash: hashFor('dishes'), current: route === 'dishes' },
    { label: strings.variety.title, hash: hashFor('variety'), current: route === 'variety' },
  ]);
