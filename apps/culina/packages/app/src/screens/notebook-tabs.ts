// The parts of Mine (the notebook): the header says "Mine" on each, and a row of links at the top
// says which part it is: My dishes (the one Mine opens), Components and Variety; and, under it, the
// other things that are Mine: Techniques, Stock and the Ratios as tools (docs/decisions/useful-first.md).
import { hashFor, type Route } from '../router';
import { el } from '../shell/el';
import { pageHead } from '../shell/page-head';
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

/** The head of a part of Mine; the document's title also names the part, for tabs and history. */
export const mineHead = (part: string): void => {
  const title = strings.nav.mine;
  pageHead({ title, documentTitle: `${part} - ${title}` });
};

export const notebookTabs = (route: Route): HTMLElement => {
  const wrap = el('div', 'mine-tabs');
  wrap.append(
    sectionTabs(strings.notebook.sectionsLabel, [
      {
        label: strings.screens.dishes.title,
        hash: hashFor('dishes'),
        current: route === 'dishes',
      },
      {
        label: strings.screens.components.title,
        hash: hashFor('components'),
        current: route === 'components',
      },
      { label: strings.variety.title, hash: hashFor('variety'), current: route === 'variety' },
    ]),
    more(),
  );
  return wrap;
};
