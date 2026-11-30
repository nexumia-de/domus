// Pull the list down from its top to sync (docs/behaviour.md#sync): a touch
// gesture on the scrolling content, with an indicator above it that follows
// the finger: a round arrow that turns as it comes out, takes the accent once
// letting go would sync, and spins while the run lasts; the words beside it
// say the same. Only a gesture for touch; Settings has "Sync now" for a mouse,
// a keyboard and a screen reader, so the indicator is hidden from readers.
import { drawIcon } from '@nexumia-de/hospes/frame';
import { h } from './dom';
import { PULL_ICON } from './icons';

/** How far the hint must be pulled out before letting go syncs, in CSS px. */
export const PULL_THRESHOLD_PX = 64;
const MAX_PX = 88;
/** The indicator's height while the run lasts: its row, no more. */
const SYNCING_PX = 40;
/** How far the arrow has turned when letting go syncs, in degrees. */
const ARMED_TURN_DEG = 270;

/** What the indicator shows: nothing, a pull too short to sync, one that syncs, the run. */
export type PullState = 'idle' | 'pulling' | 'armed' | 'syncing';

export interface PullOptions {
  /** Whether the gesture is offered now (the list is shown). */
  enabled: () => boolean;
  words: { pull: string; release: string; syncing: string };
  run: () => Promise<void>;
}

/** The hint's height for a finger moved `dy` px down: half the way, up to a maximum. */
export const pulledOut = (dy: number): number => Math.max(0, Math.min(MAX_PX, dy / 2));

/** What a hint pulled out `px` shows while the finger is down. */
export const pullStateOf = (px: number): PullState =>
  px <= 0 ? 'idle' : px >= PULL_THRESHOLD_PX ? 'armed' : 'pulling';

/** How far the arrow has turned for a hint pulled out `px`, in degrees: with the finger, then it stays. */
export const pullTurn = (px: number): number =>
  Math.round((Math.max(0, Math.min(PULL_THRESHOLD_PX, px)) / PULL_THRESHOLD_PX) * ARMED_TURN_DEG);

/** Adds the gesture to `scroller`; returns the indicator to put above it. */
export function pullToSync(scroller: HTMLElement, options: PullOptions): HTMLElement {
  const sign = h('span', { class: 'pull-sign' }, drawIcon(PULL_ICON));
  const text = h('span', { class: 'pull-text' });
  const hint = h(
    'div',
    { class: 'pull-hint', 'aria-hidden': 'true', 'data-pull': 'idle' },
    h('div', { class: 'pull-row' }, sign, text),
  );
  const words: Record<PullState, string> = {
    idle: '',
    pulling: options.words.pull,
    armed: options.words.release,
    syncing: options.words.syncing,
  };
  let startY: number | undefined;
  let shown = 0;
  let busy = false;

  const show = (px: number, state: PullState): void => {
    shown = px;
    hint.dataset['pull'] = state;
    hint.style.height = `${px}px`;
    // Going back in, the row keeps its words and its turn until the hint has closed over it.
    if (state === 'idle') return;
    text.textContent = words[state];
    // Let go, the arrow spins on from where the finger left it.
    if (state === 'syncing') return;
    sign.style.setProperty('--pull-turn', `${pullTurn(px)}deg`);
  };

  scroller.addEventListener(
    'touchstart',
    (event) => {
      if (busy || !options.enabled() || scroller.scrollTop > 0 || event.touches.length !== 1) {
        startY = undefined;
        return;
      }
      startY = event.touches[0]?.clientY;
    },
    { passive: true },
  );
  scroller.addEventListener(
    'touchmove',
    (event) => {
      const y = event.touches[0]?.clientY;
      if (startY === undefined || y === undefined) return;
      if (scroller.scrollTop > 0) {
        startY = undefined;
        show(0, 'idle');
        return;
      }
      const px = pulledOut(y - startY);
      show(px, pullStateOf(px));
    },
    { passive: true },
  );
  const end = (): void => {
    if (startY === undefined) return;
    startY = undefined;
    if (shown < PULL_THRESHOLD_PX) {
      show(0, 'idle');
      return;
    }
    busy = true;
    show(SYNCING_PX, 'syncing');
    void options.run().finally(() => {
      busy = false;
      show(0, 'idle');
    });
  };
  scroller.addEventListener('touchend', end);
  scroller.addEventListener('touchcancel', () => {
    startY = undefined;
    show(0, 'idle');
  });
  return hint;
}
