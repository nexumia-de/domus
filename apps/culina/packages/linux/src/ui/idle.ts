// Turns for work done beside the page (`inSlices`): each runs from an idle source, after drawing and
// input.
//
// QUIRK: GJS before 1.81.90 collects garbage in steps and drops every callback between two steps of a
// sweep ("Attempting to run a JS callback during garbage collection"): an idle source it drops never
// comes back, and taps are dropped too, for more than 20 s in a loop of idle sources that only makes
// objects. Work that makes many objects and then returns to the main loop runs into it. So there a
// collection that began in a turn is finished before the next: the registry's call says that a sweep
// began. GJS makes that call from its queue of promise jobs, whose source comes before the idle ones
// and is not dropped; the empty promise makes it look there. A full collection after every turn would
// do too and takes about 40 ms each time.
// GJS 1.81.90 no longer drops them (packages/gjs/docs/platform.md#garbage-collection). The Flatpak has a
// newer one, so nothing is collected by hand there, which would only hold the page; Ubuntu 24.04,
// where the checks run, has 1.80.
import GLib from 'gi://GLib';
import { gc, version } from 'system';

/** GJS's version as one number: 1.81.90 is 18190. */
const DROPS_CALLBACKS = version < 18190;

export interface IdleTurns {
  /** Runs `next` once the page had its turn. */
  later(next: () => void): void;
  /** ms since the start of the machine. */
  clock(): number;
}

export function idleTurns(): IdleTurns {
  /** An object nobody holds waits in the registry for the next collection. */
  let armed = false;
  const collections = new FinalizationRegistry<undefined>(() => {
    armed = false;
    gc();
  });
  return {
    clock: () => GLib.get_monotonic_time() / 1000,
    later(next) {
      if (DROPS_CALLBACKS) {
        if (!armed) collections.register({}, undefined);
        armed = true;
        void Promise.resolve().then(() => undefined);
      }
      GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
        next();
        return GLib.SOURCE_REMOVE;
      });
    },
  };
}
