import { el } from '../shell/el';
import { pageHead } from '../shell/page-head';

export interface PlaceholderText {
  title: string;
  empty: string;
  guidanceSummary: string;
  guidance: string;
}

/** A screen with its title, a short empty-state text and collapsible guidance. */
export const placeholderScreen = (text: PlaceholderText): HTMLElement => {
  const section = el('section', 'screen');
  const details = el('details', 'guidance');
  details.append(el('summary', undefined, text.guidanceSummary), el('p', undefined, text.guidance));
  pageHead(section, { title: text.title });
  section.append(el('p', 'empty', text.empty), details);
  return section;
};
