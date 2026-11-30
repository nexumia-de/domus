// What a screen says about its page for the header of the shared frame (shell/frame.ts): the
// title, the way back of a subpage and the actions of the page. A screen names them while it is
// drawn, and again when they change (a dish's name once the catalogue is read); the shell shows
// them. The body of a screen has no heading of the page and no "Back to ..." link of its own.

/** The way back of a subpage: the arrow of the header, named by `label`. */
export interface PageBack {
  /** The accessible name and tooltip of the arrow ("Back to the list"). */
  label: string;
  /** Where the arrow leads. */
  href: string;
  /** Goes back in the browser's history instead of to `href` (the list a dish was opened from). */
  history?: boolean;
  /** Hidden from 720 px, where the list the arrow leads to stands beside the page. */
  narrow?: boolean;
}

export interface PageHead {
  title: string;
  back?: PageBack;
  /** Icon-only actions of this page, before Settings (a dish's favourite star). */
  actions?: readonly Node[];
}

/** Told of every head a screen names: the part of the screen that named it, and the head. */
export type HeadListener = (from: object, head: PageHead) => void;

let listener: HeadListener | undefined;

/** The shell listens; one listener, the last one set. */
export const onPageHead = (next: HeadListener | undefined): void => {
  listener = next;
};

/**
 * Names the head of the page.
 * @param from - The screen, or the part of it that names the head: the shell shows the head of
 *   the screen being drawn or shown, and leaves out one named late by a screen that was left.
 */
export const pageHead = (from: object, head: PageHead): void => listener?.(from, head);

/** Whether two heads show the same header: the title, the way back and the very same actions. */
export const sameHead = (a: PageHead, b: PageHead): boolean => {
  const actionsA = a.actions ?? [];
  const actionsB = b.actions ?? [];
  return (
    a.title === b.title &&
    a.back?.label === b.back?.label &&
    a.back?.href === b.back?.href &&
    (a.back?.history === true) === (b.back?.history === true) &&
    (a.back?.narrow === true) === (b.back?.narrow === true) &&
    actionsA.length === actionsB.length &&
    actionsA.every((node, i) => node === actionsB[i])
  );
};
