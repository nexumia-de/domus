import type { Deps } from '../logic/actions';
import type { Strings } from '../strings';
import type { Lang } from '@nexumia-de/hospes';

/**
 * What a screen says about its page for the frame's header: the title, and on a subpage the way
 * back, an address or a step of the screen's own (a wizard's previous step).
 */
export interface PageHead {
  title: string;
  back?: { href: string } | { run: () => void };
}

/** What every screen gets: the texts, the effects, and ways to move on. */
export interface Ctx {
  t: Strings;
  lang: Lang;
  deps: Deps;
  /** This page's address without the fragment: the base of an invite link. */
  base: () => string;
  /** Goes to a hash: a new history entry, or with `replace` instead of the current one. */
  go: (hash: string, replace?: boolean) => void;
  /** A message the next screen shows once (a space was created, joined, removed). */
  flash: { text: string | undefined };
  /**
   * Puts the page's title and way back into the header; again when they change (a space's name
   * once it is read). A call from a screen that has been left is ignored.
   */
  head: (head: PageHead) => void;
}
