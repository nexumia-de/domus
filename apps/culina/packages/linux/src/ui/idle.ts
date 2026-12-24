// Turns for work done beside the page (`inSlices`): each runs from an idle source, after drawing and
// input.
//
// QUIRK: GJS collects garbage in steps, and between two steps of a sweep it drops every callback
// ("Attempting to run a JS callback during garbage collection", seen in GJS 1.80 with a loop of
// idle sources that only makes objects): an idle source it drops never comes back, and taps are
// dropped too, for more than 20 s in that loop. Work that makes many objects and then returns to the
// main loop runs into it. So a collection that began in a turn is finished before the next: the
// registry's call says that a sweep began. GJS makes that call from its queue of promise jobs, whose
// source comes before the idle ones and is not dropped; the empty promise makes it look there.
// A full collection after every turn would do too and takes about 40 ms each time.
import GLib from 'gi://GLib';
import { gc } from 'system';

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
      if (!armed) collections.register({}, undefined);
      armed = true;
      void Promise.resolve().then(() => undefined);
      GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
        next();
        return GLib.SOURCE_REMOVE;
      });
    },
  };
}
