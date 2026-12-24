// Holds back what would redraw a screen by itself (an answer that comes in late) while a finger or
// a mouse button is down on it (issues 255 and 286). A button replaced between press and release
// gets no click, and with a touch the click goes to whatever then stands under the finger.
// The hold ends just before the handlers of the event that ends it, so what a tap does redraws at
// once; what waited follows when that event is through (a checkbox or a form taken off the page by
// its own click would do nothing).

/** How long after the release a click may still come, in ms: a touch sends it a little later. */
export const CLICK_WAIT = 300;

/** A press that moved farther than this, in px, may be a drag. */
const TAP_REACH = 24;

/** The part of the pointer events used here. */
type Press = Event &
  Partial<Pick<PointerEvent, 'pointerId' | 'pointerType' | 'clientX' | 'clientY'>>;

export interface PressHold {
  /** Runs `redraw` now, or once the press on the screen has ended and its click is through. */
  run(redraw: () => void): void;
}

const ENDS = ['pointerup', 'pointercancel', 'contextmenu', 'click'];

/**
 * @param screen - Where a press counts.
 * @param page - Where its end is heard, as the finger may lift elsewhere: the document. The listeners on it
 * live only as long as a press.
 */
export const pressHold = (screen: EventTarget, page: EventTarget = document): PressHold => {
  const down = new Map<number | undefined, { x: number; y: number }>();
  let holding = false;
  let waiting: (() => void)[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const flush = (): void => {
    const due = waiting;
    waiting = [];
    for (const redraw of due) redraw();
  };
  const release = (): void => {
    clearTimeout(timer);
    holding = false;
    down.clear();
    for (const type of ENDS) page.removeEventListener(type, ended, true);
    if (waiting.length > 0) timer = setTimeout(flush, 0);
  };
  const ended = (event: Press): void => {
    if (event.type === 'click') return release();
    const from = down.get(event.pointerId);
    // A menu may swallow the release.
    if (event.type === 'contextmenu') down.clear();
    else down.delete(event.pointerId);
    if (down.size > 0) return;
    // A touch that moved sends no click. A mouse does, but where the pressed element has captured it
    // (a handle to sort by), the release is what counts. A touch is always captured.
    const target = event.target as Partial<Element> | null;
    const dragged =
      from !== undefined &&
      (event.pointerType === 'touch' ||
        target?.hasPointerCapture?.(event.pointerId ?? 0) === true) &&
      Math.hypot((event.clientX ?? 0) - from.x, (event.clientY ?? 0) - from.y) > TAP_REACH;
    // The finger scrolls or something was dragged: no click to wait for.
    if (event.type === 'pointercancel' || dragged) return release();
    clearTimeout(timer);
    timer = setTimeout(release, CLICK_WAIT);
  };
  screen.addEventListener(
    'pointerdown',
    (event: Press) => {
      // The list a select opens may swallow the release, which would hold everything back.
      if ((event.target as Partial<Element> | null)?.localName === 'select') return;
      clearTimeout(timer);
      down.set(event.pointerId, { x: event.clientX ?? 0, y: event.clientY ?? 0 });
      if (holding) return;
      holding = true;
      for (const type of ENDS) page.addEventListener(type, ended, true);
    },
    true,
  );
  return {
    run(redraw) {
      if (holding || waiting.length > 0) waiting.push(redraw);
      else redraw();
    },
  };
};
