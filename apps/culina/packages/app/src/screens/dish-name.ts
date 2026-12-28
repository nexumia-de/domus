// The name of the dish in full, as the first line of its page (docs/behaviour.md, "The name of the
// dish"): the header has room for two lines of it at most. While this line is in view the header's
// title is not painted (`.fr-title` in styles/shell.css), so the name stands there once, as in the
// native app; scrolled away, the header names the dish. The title stays the page's `h1` for a screen
// reader throughout, so this line is not read a second time.
import { el } from '../shell/el';

/** The line, and the way to change its text (the name comes with the first drawn view). */
export const dishName = (name: string): { element: HTMLElement; set: (name: string) => void } => {
  const element = el('p', 'dish-name', name);
  element.setAttribute('aria-hidden', 'true');
  if (typeof IntersectionObserver !== 'undefined') {
    // What is under the sticky header is not in view. Without an observer both names show.
    const header = getComputedStyle(document.documentElement).getPropertyValue('--header-h').trim();
    new IntersectionObserver(
      (entries) => {
        element.toggleAttribute('data-in-view', entries.at(-1)?.isIntersecting === true);
      },
      { rootMargin: `-${/^\d+px$/.test(header) ? header : '0px'} 0px 0px 0px` },
    ).observe(element);
  }
  return {
    element,
    set: (next) => {
      element.textContent = next;
    },
  };
};
