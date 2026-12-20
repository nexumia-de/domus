// The countdown of cooking timers (docs/behaviour.md, "The cooking mode"): computed from an end
// time with an injected clock, so a tab that was throttled still shows the right time. Pure: no DOM.
import { expect, test } from 'vitest';
import { must } from './must';
import { timeSeconds } from '../src/classics/amounts';
import {
  NO_TIMERS,
  cancelTimer,
  clockText,
  pauseTimer,
  remainingMs,
  resumeTimer,
  settle,
  startTimer,
  takeFinished,
} from '../src/cooking/timers';

const T0 = 1_000_000;

test('a started timer counts down from its end time, however rarely it is looked at', () => {
  const set = startTimer(NO_TIMERS, 3, 600, T0);
  const [timer] = set;
  expect(timer?.state).toBe('running');
  expect(remainingMs(must(timer), T0)).toBe(600_000);
  // No tick in between: the one look after 9 minutes still reads the true time.
  expect(remainingMs(must(timer), T0 + 540_000)).toBe(60_000);
  expect(remainingMs(must(timer), T0 + 700_000)).toBe(0);
});

test('a timer settles as done at its end and not before', () => {
  const set = startTimer(NO_TIMERS, 1, 10, T0);
  expect(settle(set, T0 + 9_999)[0]?.state).toBe('running');
  expect(settle(set, T0 + 10_000)[0]?.state).toBe('done');
});

test('the end is announced once', () => {
  const done = settle(startTimer(NO_TIMERS, 1, 10, T0), T0 + 20_000);
  const first = takeFinished(done);
  expect(first.finished.map((t) => t.step)).toEqual([1]);
  expect(takeFinished(first.set).finished).toEqual([]);
  expect(first.set[0]?.state).toBe('done');
});

test('pausing keeps what is left; resuming ends that long after the resume', () => {
  const running = startTimer(NO_TIMERS, 2, 100, T0);
  const paused = pauseTimer(running, 2, T0 + 30_000);
  expect(paused[0]?.state).toBe('paused');
  // Time passes while paused: nothing is lost and it never ends.
  expect(remainingMs(must(paused[0]), T0 + 900_000)).toBe(70_000);
  expect(settle(paused, T0 + 900_000)[0]?.state).toBe('paused');
  const again = resumeTimer(paused, 2, T0 + 1_000_000);
  expect(remainingMs(must(again[0]), T0 + 1_000_000)).toBe(70_000);
  expect(settle(again, T0 + 1_070_000)[0]?.state).toBe('done');
});

test('several timers run side by side, in step order, and one is cancelled alone', () => {
  let set = startTimer(NO_TIMERS, 5, 60, T0);
  set = startTimer(set, 2, 30, T0);
  expect(set.map((t) => t.step)).toEqual([2, 5]);
  set = cancelTimer(set, 2);
  expect(set.map((t) => t.step)).toEqual([5]);
  expect(settle(set, T0 + 61_000)[0]?.state).toBe('done');
});

test('starting a step again restarts it, and no time starts nothing', () => {
  const set = startTimer(startTimer(NO_TIMERS, 1, 60, T0), 1, 60, T0 + 50_000);
  expect(set).toHaveLength(1);
  expect(remainingMs(must(set[0]), T0 + 50_000)).toBe(60_000);
  expect(startTimer(NO_TIMERS, 1, 0, T0)).toEqual([]);
  // Pausing a done or unknown timer changes nothing.
  expect(pauseTimer(NO_TIMERS, 9, T0)).toEqual([]);
});

test('the clock text rounds up to the second', () => {
  expect(clockText(0)).toBe('0:00');
  expect(clockText(1)).toBe('0:01');
  expect(clockText(61_000)).toBe('1:01');
  expect(clockText(3_725_000)).toBe('1:02:05');
});

test('a step time gives seconds, the lower end of a range', () => {
  expect(timeSeconds({ value: 90, unit: 's' })).toBe(90);
  expect(timeSeconds({ value: 10, to: 15, unit: 'min' })).toBe(600);
  expect(timeSeconds({ value: 2, unit: 'h' })).toBe(7200);
});
