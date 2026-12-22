// The parts of Mine (the notebook) as the row of links at the top of its screens: Components,
// Dishes and Variety; and, under it, the other things that are Mine: Techniques, Stock and the
// Ratios as tools (docs/decisions/useful-first.md).
import { hashFor, type Route } from '../router';
import { el } from '../shell/el';
import { strings } from '../strings';
import { sectionTabs } from './section-tabs';

const more = (): HTMLElement => {
  const row = el('p', 'mine-more');
  const links: [string, Route][] = [
    [strings.classics.techniques.title, 'techniques'],
    [strings.cook.tabStock, 'stock'],
    [strings.ratios.tools, 'ratios'],
  ];
  for (const [label, route] of links) {
    const a = el('a', 'btn quiet mine-link', label);
    a.href = hashFor(route);
    row.append(a);
  }
  return row;
};

export const notebookTabs = (route: Route): HTMLElement => {
  const wrap = el('div', 'mine-tabs');
  wrap.append(
    sectionTabs(strings.notebook.sectionsLabel, [
      {
        label: strings.screens.components.title,
        hash: hashFor('components'),
        current: route === 'components',
      },
      { label: strings.notebook.tabDishes, hash: hashFor('dishes'), current: route === 'dishes' },
      { label: strings.variety.title, hash: hashFor('variety'), current: route === 'variety' },
    ]),
    more(),
  );
  return wrap;
};
