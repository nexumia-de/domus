// The countdown of cooking timers, pure: no clock and no DOM. Every function takes `now` (epoch
// milliseconds) from the caller, and a running timer keeps the moment it ends, not a count of
// ticks, so a throttled or hidden tab shows the right time when it wakes. Sets are immutable.

export type TimerState = 'running' | 'paused' | 'done';

export interface CookTimer {
  /** The 1-based number of the step the timer belongs to; one timer per step. */
  step: number;
  /** The whole time asked for. */
  totalMs: number;
  state: TimerState;
  /** While running: the moment it ends. */
  endsAt?: number;
  /** While paused: what is left. */
  leftMs?: number;
  /** True once the end was reported by `finishedSince`, so an alarm is raised once. */
  announced: boolean;
}

export type TimerSet = readonly CookTimer[];

export const NO_TIMERS: TimerSet = [];

const without = (set: TimerSet, step: number): CookTimer[] => set.filter((t) => t.step !== step);
const ordered = (list: CookTimer[]): TimerSet => list.sort((a, b) => a.step - b.step);

/** Starts the timer of a step (again from the full time when it already has one). */
export const startTimer = (set: TimerSet, step: number, seconds: number, now: number): TimerSet => {
  if (!(seconds > 0)) return set;
  const totalMs = Math.round(seconds * 1000);
  return ordered([
    ...without(set, step),
    { step, totalMs, state: 'running', endsAt: now + totalMs, announced: false },
  ]);
};

/** What is left of a timer at `now`, never below zero. */
export const remainingMs = (timer: CookTimer, now: number): number => {
  if (timer.state === 'done') return 0;
  if (timer.state === 'paused') return timer.leftMs ?? timer.totalMs;
  return Math.max(0, (timer.endsAt ?? now) - now);
};

export const pauseTimer = (set: TimerSet, step: number, now: number): TimerSet =>
  set.map((t) =>
    t.step === step && t.state === 'running'
      ? { step, totalMs: t.totalMs, state: 'paused', leftMs: remainingMs(t, now), announced: false }
      : t,
  );

export const resumeTimer = (set: TimerSet, step: number, now: number): TimerSet =>
  set.map((t) =>
    t.step === step && t.state === 'paused'
      ? {
          step,
          totalMs: t.totalMs,
          state: 'running',
          endsAt: now + (t.leftMs ?? t.totalMs),
          announced: false,
        }
      : t,
  );

export const cancelTimer = (set: TimerSet, step: number): TimerSet => without(set, step);

/** Marks every running timer whose end has come as done. */
export const settle = (set: TimerSet, now: number): TimerSet =>
  set.map((t) =>
    t.state === 'running' && remainingMs(t, now) === 0
      ? { step: t.step, totalMs: t.totalMs, state: 'done', announced: t.announced }
      : t,
  );

/** The timers that are done and not yet announced, and the set with them marked as announced. */
export const takeFinished = (set: TimerSet): { finished: CookTimer[]; set: TimerSet } => {
  const finished = set.filter((t) => t.state === 'done' && !t.announced);
  return {
    finished,
    set: set.map((t) => (finished.includes(t) ? { ...t, announced: true } : t)),
  };
};

/** "12:05" or "1:02:05": the time left, rounded up to the second. */
export const clockText = (ms: number): string => {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const two = (n: number): string => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
};
