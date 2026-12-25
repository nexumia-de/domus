// "What it can become" without a screen (the web app's src/screens/cook/can-become.ts,
// apps/culina/docs/behaviour.md#cooking-now): which shipped dishes the ticked foods and the staples of the
// shown space allow, by the web app's rule (`panDishesSteps`), worked off in its slices (`inSlices`)
// so that a tick is not held up. Asked again only when something the answer hangs on changed: the
// ticked foods, the staples, "Without meat and fish", the day or a frame's choice of filling.
// Nothing is judged here, nothing is written. No `gi://`, so Node tests run it.
import type { Classic, Lang } from '@culina/engine';
import {
  assumedStaples,
  dishClassics,
  framesNow,
  inSlices,
  panDishesSteps,
  type PanDish,
} from '@culina/app/core';
import type { Session } from './session';

/**
 * Dishes asked of the finder in one step, fewer than on the web: GJS takes several times as long
 * for one (a step of 4 up to 15 ms on a desktop), and a turn cannot end within a step.
 */
const STEP = 4;
/** At most this many dishes, as on the web. */
const DISHES = 5;

export interface Become {
  /** Best first, at most five. */
  dishes: readonly PanDish[];
  /** How many foods were ticked when they were worked out. */
  ticked: number;
}

/** The section of one page. */
export interface BecomeWork {
  /**
   * The dishes of the foods asked for last; until they are there, those of the foods before.
   * Undefined with nothing ticked and before the first answer.
   */
  now(): Become | undefined;
  /** True while the dishes are being worked out. */
  busy(): boolean;
  /** Works the dishes out for these foods, unless that is done or going on. */
  refresh(pan: readonly string[]): void;
  /** Stops the work going on; the next `refresh` starts it again. */
  drop(): void;
}

export interface CanBecome {
  /** @param changed - Runs when `now` or `busy` changed, also from within `refresh` and `drop`. */
  work(changed: () => void): BecomeWork;
}

export function createCanBecome(options: {
  session: Pick<Session, 'catalogue' | 'state' | 'entries' | 'dishFilter' | 'staples'>;
  lang: Lang;
  /** The day the finder ranks for, `YYYY-MM-DD`. */
  today: () => string;
  /** Runs the next slice once the page had its turn. */
  later: (next: () => void) => void;
  /** A clock in ms that never goes back. */
  clock: () => number;
}): CanBecome {
  const { session, lang, later, clock } = options;
  const staplesNow = (): string[] =>
    assumedStaples(session.state().stock, session.staples.now().length > 0);
  const meatFreeNow = (): boolean => session.dishFilter().meatFree === true;

  // Nothing heavy before the first step, so a tap that asks is not held by it.
  function* steps(pan: readonly string[]): Generator<void, PanDish[]> {
    yield;
    return yield* panDishesSteps(
      {
        // No notebook here, so no dishes of one's own and none marked "Not for me".
        source: { ingredients: [], components: [], dishes: [], stock: [] },
        pan,
        staples: staplesNow(),
        today: options.today(),
        shipped: { classics: dishClassics(), catalogue: session.catalogue(), lang },
        frames: framesNow(),
        entries: new Map(session.entries().map((entry) => [entry.key, entry])),
        meatFree: meatFreeNow(),
      },
      DISHES,
      STEP,
    );
  }

  return {
    work(changed) {
      const slices = inSlices<PanDish[]>({ later, clock });
      let shown: Become | undefined;
      /** `dishClassics` is a new array after a choice of filling. */
      let asked: { key: string; classics: readonly Classic[] } | undefined;
      return {
        now: () => shown,
        busy: slices.busy,
        refresh(pan) {
          if (pan.length === 0) {
            if (asked === undefined && shown === undefined) return;
            slices.drop();
            asked = undefined;
            shown = undefined;
            changed();
            return;
          }
          const key = JSON.stringify([pan, staplesNow(), meatFreeNow(), options.today()]);
          const classics = dishClassics();
          if (asked?.key === key && asked.classics === classics) return;
          asked = { key, classics };
          slices.start(
            steps(pan),
            (dishes) => {
              shown = { dishes, ticked: pan.length };
              changed();
            },
            () => {
              // No section rather than a busy one for good; the same foods are asked again next time.
              asked = undefined;
              shown = undefined;
              changed();
            },
          );
          changed();
        },
        drop() {
          if (!slices.busy()) return;
          slices.drop();
          asked = undefined;
          changed();
        },
      };
    },
  };
}
