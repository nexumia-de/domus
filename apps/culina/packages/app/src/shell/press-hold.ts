// Holds back what would redraw a screen by itself (an answer that comes in late) while a finger or
// a mouse button is down on it (issue 255). A button replaced between press and release gets no
// click, and with a touch the click goes to whatever then stands under the finger. What a tap or a
// key does redraws at once, as before; only late answers go through `run`.

/** How long after the release a click may still come, in ms: a touch sends it a little later. */
export const CLICK_WAIT = 300;

/** The part of the pointer events used here. */
type Press = Event & { pointerId?: number };

export interface PressHold {
  /** Runs `redraw` now, or once the press on the screen has ended and its click is through. */
  run(redraw: () => void): void;
}

/**
 * @param screen - Where a press counts.
 * @param page - Where its end is heard, as the finger may lift elsewhere: the document. The listeners on it
 * live only as long as a press.
 */
export const pressHold = (screen: EventTarget, page: EventTarget = document): PressHold => {
  const down = new Set<number | undefined>();
  let holding = false;
  let waiting: (() => void)[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;

  const release = (): void => {
    clearTimeout(timer);
    holding = false;
    down.clear();
    for (const type of ['pointerup', 'pointercancel', 'contextmenu', 'click'])
      page.removeEventListener(type, ended);
    const due = waiting;
    waiting = [];
    for (const redraw of due) redraw();
  };
  const ended = (event: Press): void => {
    // The tap's own handler, further in, has run by now.
    if (event.type === 'click') return release();
    // A menu may swallow the release.
    if (event.type === 'contextmenu') down.clear();
    else down.delete(event.pointerId);
    if (down.size > 0) return;
    // The finger scrolls: no click will come.
    if (event.type === 'pointercancel') return release();
    clearTimeout(timer);
    timer = setTimeout(release, CLICK_WAIT);
  };
  screen.addEventListener('pointerdown', (event: Press) => {
    clearTimeout(timer);
    down.add(event.pointerId);
    if (holding) return;
    holding = true;
    for (const type of ['pointerup', 'pointercancel', 'contextmenu', 'click'])
      page.addEventListener(type, ended);
  });
  return {
    run(redraw) {
      if (holding) waiting.push(redraw);
      else redraw();
    },
  };
};
