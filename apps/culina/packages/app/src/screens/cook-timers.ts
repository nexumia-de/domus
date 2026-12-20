// The timers of the cooking mode on screen: "Start timer" at a step, the running timers of other
// steps in a small bar (a tap returns to their step), pause and cancel. The sets live in the app's
// timer store (cooking/timer-store.ts), which the shell ticks, so a timer ends on any screen and its
// banner is the shell's (shell/timer-alerts.ts); this screen only paints the clocks while it shows.
import {
  cancelTimer,
  clockText,
  pauseTimer,
  remainingMs,
  resumeTimer,
  startTimer,
  type CookTimer,
  type TimerSet,
} from '../cooking/timers';
import { primeAlarm } from '../cooking/alarm';
import {
  putTimers,
  registerJump,
  subscribeTimers,
  timersOf,
  type TimerOwner,
} from '../cooking/timer-store';
import { el } from '../shell/el';
import { strings } from '../strings';
import { timeWords } from './cook-time-words';

const t = strings.cooktools;

export interface CookTimers {
  /** The bar of the running timers of other steps. */
  bar: HTMLElement;
  /** The control of one step with a time: the button, or the running timer. */
  control(step: number, seconds: number): HTMLElement;
  /** Forget the controls of the last draw (the screen draws a step again). */
  reset(): void;
  /** Paint the bar and the controls now (after a draw). */
  refresh(): void;
}

const button = (label: string, run: () => void, cls = 'btn quiet'): HTMLButtonElement => {
  const b = el('button', cls, label);
  b.type = 'button';
  b.addEventListener('click', run);
  return b;
};

/**
 * @param who - The dish or component; its timers are kept under it, with the name and address a
 *   banner on another screen needs.
 * @param owner - The screen root; it stops listening when it leaves the page.
 * @param shownStep - The 1-based step on show now (its timer is not in the bar), or 0 at the ends.
 * @param goTo - Moves to a 1-based step.
 * @param now - The clock; `Date.now` unless a test gives its own.
 */
export const cookTimers = (
  who: () => TimerOwner,
  owner: HTMLElement,
  shownStep: () => number,
  goTo: (step: number) => void,
  now: () => number = Date.now,
): CookTimers => {
  const get = (): TimerSet => timersOf(who().id);
  const put = (set: TimerSet): void => putTimers(who(), set);
  const bar = el('div', 'cook-timers');
  const controls = new Map<number, HTMLElement>();
  const chips = el('div', 'cook-timer-chips');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', t.timersLabel);
  bar.append(chips);

  const clock = (timer: CookTimer): string => clockText(remainingMs(timer, now()));

  const paintControl = (box: HTMLElement, step: number, seconds: number): void => {
    const timer = get().find((x) => x.step === step);
    const mark = `${timer?.state ?? 'none'}`;
    if (box.dataset.mark !== mark) {
      box.dataset.mark = mark;
      box.replaceChildren();
      if (timer === undefined) {
        box.append(
          button(
            t.timerStart(timeWords(seconds)),
            () => {
              primeAlarm();
              put(startTimer(get(), step, seconds, now()));
            },
            'btn primary cook-timer-start',
          ),
        );
      } else if (timer.state === 'done') {
        box.append(
          el('span', 'cook-timer-clock', t.timerDone(step)),
          button(t.timerStart(timeWords(seconds)), () => {
            primeAlarm();
            put(startTimer(get(), step, seconds, now()));
          }),
        );
      } else {
        box.append(
          el('span', 'cook-timer-clock num'),
          button(timer.state === 'running' ? t.timerPause : t.timerResume, () =>
            put(
              timer.state === 'running'
                ? pauseTimer(get(), step, now())
                : resumeTimer(get(), step, now()),
            ),
          ),
          button(t.timerCancel, () => put(cancelTimer(get(), step))),
        );
      }
    }
    const text = box.querySelector('.cook-timer-clock.num');
    if (timer !== undefined && text !== null) {
      text.textContent =
        timer.state === 'paused' ? t.timerPaused(clock(timer)) : t.timerLeft(clock(timer));
    }
  };

  const paintBar = (): void => {
    const here = shownStep();
    const rows = get().filter((x) => x.state !== 'done' && x.step !== here);
    const sig = rows.map((x) => x.step).join();
    if (chips.dataset.sig !== sig) {
      chips.dataset.sig = sig;
      chips.replaceChildren(
        ...rows.map((x) => {
          const chip = button('', () => goTo(x.step), 'btn quiet cook-timer-chip');
          chip.dataset.step = String(x.step);
          return chip;
        }),
      );
    }
    for (const chip of chips.querySelectorAll<HTMLElement>('.cook-timer-chip')) {
      const timer = rows.find((x) => x.step === Number(chip.dataset.step));
      if (timer !== undefined) chip.textContent = t.timerChip(timer.step, clock(timer));
    }
    bar.hidden = rows.length === 0;
  };

  function paint(): void {
    paintBar();
    for (const [step, box] of controls) {
      const seconds = Number(box.dataset.seconds);
      paintControl(box, step, seconds);
    }
  }

  // The shell ticks the timers; this screen listens while it is on the page and stops at the first
  // beat after it left.
  const stop = subscribeTimers(() => {
    if (owner.isConnected) paint();
    else stop();
  });
  registerJump(who().id, goTo, () => owner.isConnected);

  return {
    bar,
    control: (step, seconds) => {
      const box = el('div', 'cook-timer');
      box.dataset.seconds = String(seconds);
      controls.set(step, box);
      paintControl(box, step, seconds);
      return box;
    },
    reset: () => {
      controls.clear();
    },
    refresh: paint,
  };
};
