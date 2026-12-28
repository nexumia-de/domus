// "What it can become" in real GJS, without a window (`npm run smoke -w @culina/linux`, started by
// scripts/become-check.mjs): the dishes of many pans, one after the other, from the app's idle
// turns (src/ui/idle.ts) on the shipped content, then turns that make many objects. Each has to come:
// GJS before 1.81.90 drops a callback that falls between two steps of a garbage collection, and before
// `idleTurns` finished those collections the work stopped for good in one of these pans. Since a pan
// makes far fewer objects (issue 298) the pans alone no longer show that; the turns after them do.
// The script that starts it also reads GJS's own log.
import '@nexumia-de/gjs/language';
import GLib from 'gi://GLib';
import { createMemoryStore } from '@nexumia-de/hospes';
import { classicsMakeable } from '@culina/engine';
import { STAPLES, dishClassics, startersOf } from '@culina/app/core';
import { installWebPlatform, randomBytes } from '@nexumia-de/gjs';
import { exit, version } from 'system';
import { createCanBecome } from './can-become';
import { createSession } from './session';
import { idleTurns } from './ui/idle';

declare const __CONTENT__: unknown;
declare const __CATALOGUE__: unknown;

/** The pans asked for, one after the other (each about a third of a second on a desktop). */
const PANS = 8;

/** Turns after the pans, and how often each builds the finder's ingredient tree. */
const TURNS = 400;
const TREES = 4;

// GJS's own `print`; the DOM types know another `print`.
const { print, printerr } = globalThis as unknown as Record<
  'print' | 'printerr',
  (text: string) => void
>;

installWebPlatform(randomBytes);
const loop = new GLib.MainLoop(null, false);
const prefs = new Map<string, string>();
const session = createSession({
  store: createMemoryStore(),
  content: __CONTENT__,
  catalogue: __CATALOGUE__,
  lang: 'en',
  today: () => '2026-12-24',
  now: () => '2026-12-24T09:00:00.000Z',
  newId: () => 'u-1',
  prefs: {
    get: (key) => prefs.get(key) ?? null,
    set: (key, value) => (prefs.set(key, value), true),
  },
  names: { home: 'Home', unnamed: 'Unnamed' },
  adapter: () => {
    throw new Error('no storage in this check');
  },
  setTimer: () => 0,
  clearTimer: () => undefined,
});

const say = (good: boolean, text: string): void => print(`${good ? 'ok  ' : 'FAIL'} ${text}`);
let answered = 0;
let turned = 0;

/** Turns that each build the finder's ingredient tree again and let it go. */
const litter = (turns: ReturnType<typeof idleTurns>): void =>
  turns.later(() => {
    for (let n = 0; n < TREES; n += 1) {
      const found = classicsMakeable({
        ingredients: [...session.catalogue().values()].map(({ id, parentId }) => ({
          id,
          ...(parentId === undefined ? {} : { parentId }),
        })),
        stock: [],
        today: '2026-12-24',
        classics: dishClassics().slice(0, 1),
      });
      if (!found.ok) throw new Error(found.error.code);
    }
    turned += 1;
    if (turned < TURNS) litter(turns);
    else loop.quit();
  });

const run = async (): Promise<void> => {
  await session.open();
  const foods = startersOf([...session.catalogue().values()], [], 'en').map((food) => food.id);
  const turns = idleTurns();
  const work = createCanBecome({
    session,
    lang: 'en',
    today: () => '2026-12-24',
    ...turns,
  }).work(() => {
    if (work.busy()) return;
    if ((work.now()?.dishes.length ?? 0) > 0) answered += 1;
    if (answered < PANS) next();
    else litter(turns);
  });
  /** Another pan of two each time; asked from a turn of its own, as a tap does. */
  const next = (): void => {
    const at = answered;
    const pan = [foods[at % foods.length], STAPLES[(at * 5) % STAPLES.length]?.id];
    void Promise.resolve().then(() => work.refresh(pan.filter((id) => id !== undefined)));
  };
  next();
};

const started = GLib.get_monotonic_time() / 1000;
void run().catch((error: unknown) => {
  printerr(String(error));
  loop.quit();
});
loop.run();
const took = Math.round(GLib.get_monotonic_time() / 1000 - started);
say(answered === PANS, `${answered} of ${PANS} pans have their dishes (GJS ${version})`);
say(turned === TURNS, `${turned} of ${TURNS} turns with many objects came, ${took} ms in all`);
exit(answered === PANS && turned === TURNS ? 0 : 1);
