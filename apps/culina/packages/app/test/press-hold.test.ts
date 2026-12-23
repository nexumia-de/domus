// A late answer waits until a press on the screen has ended (issue 255). Bare event targets stand in
// for the page: which events a browser sends, and when, is e2e/tap-during-answer.mjs.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { CLICK_WAIT, pressHold } from '../src/shell/press-hold';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const setUp = () => {
  const screen = new EventTarget();
  const page = new EventTarget();
  const hold = pressHold(screen, page);
  const drawn: string[] = [];
  return {
    drawn,
    late: (what: string) => hold.run(() => drawn.push(what)),
    down: (pointerId = 1) =>
      screen.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerId })),
    send: (type: string, pointerId = 1) =>
      page.dispatchEvent(Object.assign(new Event(type), { pointerId })),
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
  expect(t.drawn).toEqual(['a', 'b']);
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
  expect(t.drawn).toEqual(['a']);
});

test('a scroll draws at once, and a menu that swallows the release after the wait', () => {
  const t = setUp();
  t.down();
  t.late('a');
  t.send('pointercancel');
  expect(t.drawn).toEqual(['a']);
  t.down();
  t.late('b');
  t.send('contextmenu');
  vi.advanceTimersByTime(CLICK_WAIT);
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
  expect(t.drawn).toEqual(['a']);
});
