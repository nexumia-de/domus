// Long work worked off beside the page: a generator runs at most `SLICE` ms at a time, so the page
// may draw and take a tap or a key between, and newer work drops the older. The web app and the
// native Linux app run "What it can become" (./pan-dishes.ts) in it. Pure: the clock and the way to
// come back later are handed in.

/** The longest the work runs before the page may draw and take a tap or a key, in ms. */
export const SLICE = 30;

export interface SlicesHost {
  /** Runs `next` once the page had its turn (a timer, an idle source). */
  later: (next: () => void) => void;
  /** A clock in ms that never goes back. */
  clock: () => number;
}

export interface Slices<T> {
  /**
   * Works off `steps` from the next turn on and drops the work before it.
   * @param done - Gets the result, unless the work was dropped.
   * @param failed - Runs when a step throws, before the error goes on to the host.
   */
  start(steps: Generator<void, T>, done: (result: T) => void, failed: () => void): void;
  /** Drops the work; neither `done` nor `failed` of it runs any more. */
  drop(): void;
  /** True from `start` until the result, the error or `drop`. */
  busy(): boolean;
}

export const inSlices = <T>({ later, clock }: SlicesHost): Slices<T> => {
  /** The work going on; an older one finds another number and ends. */
  let run = 0;
  let working = false;
  return {
    busy: () => working,
    drop() {
      run += 1;
      working = false;
    },
    start(steps, done, failed) {
      run += 1;
      working = true;
      const mine = run;
      const slice = (): void => {
        if (mine !== run) return;
        const until = clock() + SLICE;
        let step: IteratorResult<void, T>;
        try {
          step = steps.next();
          while (step.done !== true && clock() < until) step = steps.next();
        } catch (error) {
          working = false;
          failed();
          throw error;
        }
        if (step.done !== true) return later(slice);
        working = false;
        done(step.value);
      };
      later(slice);
    },
  };
};
