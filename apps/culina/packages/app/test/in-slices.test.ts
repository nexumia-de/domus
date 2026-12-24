// Work worked off beside the page (src/dishes/in-slices.ts) with a clock and turns driven by hand:
// how long one slice runs, that newer work and `drop` end the older, and an error. Not proved: a
// real timer or idle source, how long one step of the finder takes.
import { expect, test } from 'vitest';
import { SLICE, inSlices } from '../src/dishes/in-slices';

const host = () => {
  let time = 0;
  const turns: (() => void)[] = [];
  return {
    later: (next: () => void) => void turns.push(next),
    clock: () => time,
    pass: (ms: number) => void (time += ms),
    waiting: () => turns.length,
    /** One turn: what waits now, not what it puts off. */
    turn: () => turns.splice(0).forEach((next) => next()),
  };
};

function* counting(h: ReturnType<typeof host>, steps: number, each: number, log: number[]) {
  for (let n = 1; n <= steps; n++) {
    h.pass(each);
    log.push(n);
    yield;
  }
  return steps;
}

test('nothing runs in the turn that asks; a slice ends once its time is over, the last gives the result', () => {
  const h = host();
  const work = inSlices<number>(h);
  const log: number[] = [];
  const done: number[] = [];
  work.start(
    counting(h, 5, SLICE / 2, log),
    (n) => done.push(n),
    () => undefined,
  );
  expect([log.length, work.busy()]).toEqual([0, true]);
  h.turn();
  expect(log).toEqual([1, 2]);
  h.turn();
  expect([log.length, work.busy(), done.length]).toEqual([4, true, 0]);
  h.turn();
  expect([log.length, work.busy(), done]).toEqual([5, false, [5]]);
  expect(h.waiting()).toBe(0);
});

test('newer work drops the older, and drop drops it for nothing; neither answers', () => {
  const h = host();
  const work = inSlices<number>(h);
  const old: number[] = [];
  const done: string[] = [];
  const failed = (): void => void done.push('failed');
  work.start(counting(h, 9, SLICE, old), () => done.push('old'), failed);
  h.turn();
  work.start(counting(h, 1, 1, []), () => done.push('new'), failed);
  h.turn();
  expect([old, done, h.waiting()]).toEqual([[1], ['new'], 0]);
  work.start(counting(h, 9, SLICE, []), () => done.push('dropped'), failed);
  h.turn();
  work.drop();
  expect(work.busy()).toBe(false);
  h.turn();
  expect([done, h.waiting()]).toEqual([['new'], 0]);
});

test('an error ends the work, says so and goes on to the host; the next work runs', () => {
  const h = host();
  const work = inSlices<number>(h);
  const said: string[] = [];
  work.start(
    // eslint-disable-next-line require-yield
    (function* (): Generator<void, number> {
      throw new Error('broken');
    })(),
    () => said.push('done'),
    () => said.push(`failed, busy ${work.busy()}`),
  );
  expect(() => h.turn()).toThrow('broken');
  expect(said).toEqual(['failed, busy false']);
  work.start(
    counting(h, 1, 1, []),
    () => said.push('next'),
    () => undefined,
  );
  h.turn();
  expect(said).toEqual(['failed, busy false', 'next']);
});
