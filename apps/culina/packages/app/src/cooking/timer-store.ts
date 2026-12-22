// The cooking timers of the whole app, in memory only: the sets live here, not in a screen, so a
// timer goes on and ends whichever screen is shown. A reload or closing the app drops them. Pure but
// for its own state: the clock comes in as `now`. The ticking is the shell's (src/shell/timer-alerts.ts).
import { NO_TIMERS, settle, takeFinished, type CookTimer, type TimerSet } from './timers';

/** Whose timers: the dish or component, its name for a banner and the address of its cooking screen. */
export interface TimerOwner {
  id: string;
  name: string;
  href: string;
}

/** A timer that ended, with whose it is. */
export interface Ended {
  owner: TimerOwner;
  timer: CookTimer;
}

const entries = new Map<string, { owner: TimerOwner; set: TimerSet }>();
const listeners = new Set<() => void>();
const jumps = new Map<string, { run: (step: number) => void; live: () => boolean }>();

const notify = (): void => {
  for (const run of [...listeners]) run();
};

/** The timers of a dish or component. */
export const timersOf = (id: string): TimerSet => entries.get(id)?.set ?? NO_TIMERS;

/** Keeps the timers of an owner (and its latest name and address); an empty set forgets it. */
export const putTimers = (owner: TimerOwner, set: TimerSet): void => {
  if (set.length === 0) entries.delete(owner.id);
  else entries.set(owner.id, { owner, set });
  notify();
};

/** Every timer that is done, with its owner: what the banner shows until it is dismissed. */
export const endedTimers = (): Ended[] =>
  [...entries.values()].flatMap(({ owner, set }) =>
    set.filter((t) => t.state === 'done').map((timer) => ({ owner, timer })),
  );

/**
 * Settles every running timer at `now`. Gives the timers whose end was found now (each only once);
 * tells the listeners whenever a timer is running or one ended, so that clocks are painted.
 */
export const tickTimers = (now: number): Ended[] => {
  const found: Ended[] = [];
  let running = false;
  for (const [id, entry] of entries) {
    const taken = takeFinished(settle(entry.set, now));
    entries.set(id, { owner: entry.owner, set: taken.set });
    for (const timer of taken.finished) found.push({ owner: entry.owner, timer });
    running ||= taken.set.some((t) => t.state === 'running');
  }
  if (running || found.length > 0) notify();
  return found;
};

/** Calls `run` whenever the timers change or tick; returns the way to stop. */
export const subscribeTimers = (run: () => void): (() => void) => {
  listeners.add(run);
  return () => void listeners.delete(run);
};

/** How many listen now (a test counts that a left screen does not). */
export const timerListeners = (): number => listeners.size;

/**
 * The cooking screen of an owner says how to move it to a step while it is shown; a new screen of
 * the same owner replaces the earlier one. `live` is false once the screen is gone.
 */
export const registerJump = (
  id: string,
  run: (step: number) => void,
  live: () => boolean,
): void => {
  jumps.set(id, { run, live });
};

/** The way to move the shown cooking screen of an owner to a step, if one is shown. */
export const jumpOf = (id: string): ((step: number) => void) | undefined => {
  const jump = jumps.get(id);
  return jump?.live() === true ? jump.run : undefined;
};

/** Forgets everything (tests). */
export const resetTimers = (): void => {
  entries.clear();
  listeners.clear();
  jumps.clear();
};
