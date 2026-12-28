// What a screen says about its page for the frame's header: the title, a line under it, and the way
// back. The screen draws only its content; the shell puts these into the header (frame.ts).
// A screen whose title changes after the first draw (the dish name once the catalogue is read)
// keeps the function `pageHead` gives back; a call from a screen that has been left is ignored.

/** The back arrow of a subpage: where it leads and the name a reader hears. */
export interface PageBack {
  label: string;
  href: string;
  /** Goes back in the history instead of following `href`, when the page was opened from a list. */
  history?: true;
  /** The list stands beside the page from 720 px, so the arrow is hidden there. */
  listBeside?: true;
}

export interface PageHead {
  title: string;
  /** The document's title, where the page is one of several under the same header title. */
  documentTitle?: string;
  /** Small, under the title. */
  subtitle?: string;
  back?: PageBack;
  /** Icon buttons of the page, before the sync icon and Settings. */
  actions?: readonly Node[];
}

type Take = (head: PageHead) => void;

/** The page being drawn; a new object for every page, so that a screen that was left is known. */
let current: { take: Take } | undefined;

/** The shell starts a page: what the screens draw from now on is said to `take`. */
export const beginPage = (take: Take): void => {
  current = { take };
};

/** Sets the head of the page being drawn; gives the way to change it later. */
export const pageHead = (head: PageHead): ((next: PageHead) => void) => {
  const mine = current;
  mine?.take(head);
  return (next) => {
    if (mine !== undefined && mine === current) mine.take(next);
  };
};
