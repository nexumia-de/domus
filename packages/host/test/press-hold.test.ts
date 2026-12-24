// A late answer waits until a press on the screen has ended (issues 255 and 286). Bare event targets
// stand in for the page: which events a browser sends, and when, is checked in the apps
// (Culina's e2e/tap-during-answer.mjs, Mixtura's e2e/late-answer.mjs).
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CLICK_WAIT, pressHold } from '../src/frame/press-hold';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const setUp = () => {
  const screen = new EventTarget();
  const page = new EventTarget();
  const hold = pressHold(screen, page);
  const drawn: string[] = [];
  return {
    drawn,
    page,
    late: (what: string) => hold.run(() => drawn.push(what)),
    down: (pointerId = 1, at = {}) =>
      screen.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerId, ...at })),
    send: (type: string, pointerId = 1, at = {}) =>
      page.dispatchEvent(Object.assign(new Event(type), { pointerId, ...at })),
  };
};

test('without a press an answer is drawn at once', () => {
  const t = setUp();
  t.late('a');
  expect(t.drawn).toEqual(['a']);
});

test('answers during a press are drawn in their order after its click', () => {
  const t = setUp();
  t.down();
  t.late('a');
  t.send('pointerup');
  t.late('b');
  expect(t.drawn).toEqual([]);
  t.send('click');
  // Not within the click: a checkbox taken off the page by its own click would not change.
  expect(t.drawn).toEqual([]);
  t.late('c');
  vi.runAllTimers();
  expect(t.drawn).toEqual(['a', 'b', 'c']);
});

test('a release without a click draws after the wait', () => {
  const t = setUp();
  t.down();
  t.late('a');
  t.send('pointerup');
  vi.advanceTimersByTime(CLICK_WAIT - 1);
  expect(t.drawn).toEqual([]);
  vi.advanceTimersByTime(1);
  vi.runAllTimers();
  expect(t.drawn).toEqual(['a']);
});

test('a scroll draws right after, and a menu that swallows the release after the wait', () => {
  const t = setUp();
  t.down();
  t.late('a');
  t.send('pointercancel');
  vi.advanceTimersByTime(0);
  expect(t.drawn).toEqual(['a']);
  t.down();
  t.late('b');
  t.send('contextmenu');
  vi.advanceTimersByTime(CLICK_WAIT);
  vi.runAllTimers();
  expect(t.drawn).toEqual(['a', 'b']);
});

test('a second finger, or a second press within the wait, holds on', () => {
  const t = setUp();
  t.down(1);
  t.down(2);
  t.late('a');
  t.send('pointerup', 1);
  vi.advanceTimersByTime(CLICK_WAIT);
  expect(t.drawn).toEqual([]);
  t.send('pointerup', 2);
  t.down(3);
  vi.advanceTimersByTime(CLICK_WAIT);
  expect(t.drawn).toEqual([]);
  t.send('pointerup', 3);
  t.send('click', 3);
  vi.runAllTimers();
  expect(t.drawn).toEqual(['a']);
});

test('what the tap itself does draws at once', () => {
  const t = setUp();
  t.down();
  // Heard after the hold, as a button's handler is: the hold listens on the way down to it.
  t.page.addEventListener('click', () => t.late('tap'));
  t.send('pointerup');
  t.send('click');
  expect(t.drawn).toEqual(['tap']);
});

test('after a drag what the release does draws at once, unless a click may follow', () => {
  const t = setUp();
  const drop = (pointerType: string) => {
    t.down(1, { clientX: 10, clientY: 10 });
    t.page.addEventListener('pointerup', () => t.late(pointerType), { once: true });
    t.send('pointerup', 1, { pointerType, clientX: 10, clientY: 90 });
  };
  drop('touch');
  expect(t.drawn).toEqual(['touch']);
  // A mouse sends its click after a move too.
  drop('mouse');
  expect(t.drawn).toEqual(['touch']);
  t.send('click');
  vi.runAllTimers();
  expect(t.drawn).toEqual(['touch', 'mouse']);
  // Captured by a handle: the release is the drop.
  Object.assign(t.page, { hasPointerCapture: () => true });
  drop('mouse');
  expect(t.drawn).toEqual(['touch', 'mouse', 'mouse']);
});

test('a press on a select, whose list may swallow the release, holds nothing back', () => {
  const select = Object.assign(new EventTarget(), { localName: 'select' });
  const drawn: string[] = [];
  const hold = pressHold(select, new EventTarget());
  select.dispatchEvent(new Event('pointerdown'));
  hold.run(() => drawn.push('a'));
  expect(drawn).toEqual(['a']);
});
