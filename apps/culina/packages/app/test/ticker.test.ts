// The heartbeat of the cooking timers: mounting the cooking screen and leaving it, twice, leaves no
// interval and no visibility listener behind (the reviewer's finding: the listener of a left screen
// stayed until the next visibility change). A fake host counts what is added and removed; the real
// page and a real tab are not involved (e2e/cooking-tools.mjs runs the screen).
import { expect, test } from 'vitest';
import { startTicker, type TickHost } from '../src/cooking/ticker';

const fakeHost = () => {
  const intervals = new Map<number, () => void>();
  const listeners = new Set<() => void>();
  let next = 1;
  let visible = true;
  const host: TickHost = {
    setInterval: (run) => {
      intervals.set(next, run);
      return next++;
    },
    clearInterval: (id) => void intervals.delete(id as number),
    onVisible: (run) => void listeners.add(run),
    offVisible: (run) => void listeners.delete(run),
    isVisible: () => visible,
  };
  return {
    host,
    intervals,
    listeners,
    beat: () => [...intervals.values()].forEach((run) => run()),
    show: (on: boolean) => {
      visible = on;
      [...listeners].forEach((run) => run());
    },
  };
};

test('a screen mounted and left twice leaves no interval and no listener', () => {
  const fake = fakeHost();
  let calls = 0;
  for (let round = 0; round < 2; round += 1) {
    let connected = true;
    startTicker(
      () => (calls += 1),
      fake.host,
      () => connected,
    );
    expect(fake.listeners.size).toBe(1);
    fake.beat();
    expect(calls).toBe(round + 1);
    connected = false;
    // The next beat finds the screen gone and removes both; nothing waits for a visibility change.
    fake.beat();
    expect(fake.listeners.size).toBe(0);
    expect(fake.intervals.size).toBe(0);
  }
  fake.show(true);
  expect(calls).toBe(2);
});

test('a page coming back to the front ticks once, a page going away does not', () => {
  const fake = fakeHost();
  let calls = 0;
  startTicker(() => (calls += 1), fake.host);
  fake.show(false);
  expect(calls).toBe(0);
  fake.show(true);
  expect(calls).toBe(1);
});

test('stopping by hand removes both and stopping twice is harmless', () => {
  const fake = fakeHost();
  const stop = startTicker(() => undefined, fake.host);
  stop();
  stop();
  expect(fake.listeners.size + fake.intervals.size).toBe(0);
});
