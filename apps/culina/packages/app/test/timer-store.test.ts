// The cooking timers of the whole app (src/cooking/timer-store.ts): they are kept under their dish,
// tick whichever screen is shown, end once with the dish and step named, and a screen that listens
// leaves nothing behind. Pure: no DOM, the clock is given. Not proved here: the banner, the alarm
// and the screens (e2e/cooking-tools.mjs).
import { afterEach, expect, test } from 'vitest';
import {
  endedTimers,
  jumpOf,
  putTimers,
  registerJump,
  resetTimers,
  subscribeTimers,
  tickTimers,
  timerListeners,
  timersOf,
  type TimerOwner,
} from '../src/cooking/timer-store';
import { NO_TIMERS, cancelTimer, startTimer } from '../src/cooking/timers';

const T0 = 5_000_000;
const gratin: TimerOwner = {
  id: 'gratin',
  name: 'Gratin dauphinois',
  href: '#/classic/gratin/cook',
};
const soup: TimerOwner = { id: 'soup', name: 'Soup', href: '#/dishes/soup/cook' };

afterEach(resetTimers);

test('a timer started on one screen ends by the tick of the app, once, with dish and step', () => {
  putTimers(gratin, startTimer(NO_TIMERS, 8, 2400, T0));
  expect(tickTimers(T0 + 2_399_000)).toEqual([]);
  const ended = tickTimers(T0 + 2_400_000);
  expect(ended.map((e) => [e.owner.name, e.timer.step])).toEqual([['Gratin dauphinois', 8]]);
  // Found once; it stays as ended until it is dismissed.
  expect(tickTimers(T0 + 2_500_000)).toEqual([]);
  expect(endedTimers().map((e) => e.timer.step)).toEqual([8]);
});

test('the timers of two dishes run side by side and end each on its own time', () => {
  putTimers(gratin, startTimer(NO_TIMERS, 8, 600, T0));
  putTimers(soup, startTimer(NO_TIMERS, 2, 60, T0));
  expect(tickTimers(T0 + 61_000).map((e) => e.owner.id)).toEqual(['soup']);
  expect(tickTimers(T0 + 601_000).map((e) => e.owner.id)).toEqual(['gratin']);
  expect(endedTimers().map((e) => e.owner.id)).toEqual(['gratin', 'soup']);
});

test('dismissing an ended timer takes it away; an empty set forgets the dish', () => {
  putTimers(soup, startTimer(NO_TIMERS, 2, 60, T0));
  tickTimers(T0 + 61_000);
  putTimers(soup, cancelTimer(timersOf('soup'), 2));
  expect(endedTimers()).toEqual([]);
  expect(timersOf('soup')).toEqual([]);
});

test('listeners hear a running clock and a change; stopping removes them, twice mounted too', () => {
  let heard = 0;
  for (let round = 0; round < 2; round += 1) {
    const stop = subscribeTimers(() => (heard += 1));
    putTimers(soup, startTimer(NO_TIMERS, 2, 60, T0));
    tickTimers(T0 + 1000);
    expect(heard).toBeGreaterThan(round);
    stop();
    expect(timerListeners()).toBe(0);
  }
  // Control: nothing running and nothing ended says nothing.
  resetTimers();
  const before = heard;
  subscribeTimers(() => (heard += 1));
  tickTimers(T0);
  expect(heard).toBe(before);
});

test('the cooking screen of a dish says how to move it, only while it is shown', () => {
  let live = true;
  const moved: number[] = [];
  registerJump(
    'gratin',
    (step) => moved.push(step),
    () => live,
  );
  jumpOf('gratin')?.(8);
  expect(moved).toEqual([8]);
  live = false;
  expect(jumpOf('gratin')).toBeUndefined();
  expect(jumpOf('soup')).toBeUndefined();
});
