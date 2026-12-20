// The timers of the cooking mode on screen: "Start timer" at a step, the running timers of other
// steps in a small bar (a tap returns to their step), pause and cancel, and a banner with an alarm
// when one ends. The countdown is cooking/timers.ts (pure; an end time, so a throttled tab stays
// right); the sets live in memory under the dish, so they survive moving between steps and screens.
import {
  NO_TIMERS,
  cancelTimer,
  clockText,
  pauseTimer,
  remainingMs,
  resumeTimer,
  settle,
  startTimer,
  takeFinished,
  type CookTimer,
  type TimerSet,
} from '../cooking/timers';
import { primeAlarm, ringAlarm } from '../cooking/alarm';
import { el } from '../shell/el';
import { strings } from '../strings';
import { timeWords } from './cook-time-words';

const t = strings.cooktools;
const sets = new Map<string, TimerSet>();

export interface CookTimers {
  /** The bar of the timers of other steps, and the banner of the ones that ended. */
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
 * @param id - The dish or component; its timers are kept under it.
 * @param owner - The screen root; the ticking stops when it leaves the page.
 * @param shownStep - The 1-based step on show now (its timer is not in the bar), or 0 at the ends.
 * @param goTo - Moves to a 1-based step.
 * @param now - The clock; `Date.now` unless a test gives its own.
 */
export const cookTimers = (
  id: string,
  owner: HTMLElement,
  shownStep: () => number,
  goTo: (step: number) => void,
  now: () => number = Date.now,
): CookTimers => {
  const get = (): TimerSet => sets.get(id) ?? NO_TIMERS;
  const put = (set: TimerSet): void => {
    sets.set(id, set);
    paint();
  };
  const bar = el('div', 'cook-timers');
  const controls = new Map<number, HTMLElement>();
  const alarms = el('div', 'cook-alarms');
  alarms.setAttribute('role', 'alert');
  const chips = el('div', 'cook-timer-chips');
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', t.timersLabel);
  bar.append(alarms, chips);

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
    const done = get().filter((x) => x.state === 'done');
    const sig = `${rows.map((x) => x.step).join()}|${done.map((x) => x.step).join()}`;
    if (chips.dataset.sig !== sig) {
      chips.dataset.sig = sig;
      chips.replaceChildren(
        ...rows.map((x) => {
          const chip = button('', () => goTo(x.step), 'btn quiet cook-timer-chip');
          chip.dataset.step = String(x.step);
          return chip;
        }),
      );
      alarms.replaceChildren(
        ...done.map((x) => {
          const banner = el('div', 'cook-alarm');
          banner.dataset.step = String(x.step);
          banner.append(
            el('p', 'cook-alarm-text', t.timerDone(x.step)),
            button(t.timerGo, () => goTo(x.step)),
            button(t.timerDismiss, () => put(cancelTimer(get(), x.step)), 'btn primary'),
          );
          return banner;
        }),
      );
    }
    for (const chip of chips.querySelectorAll<HTMLElement>('.cook-timer-chip')) {
      const timer = rows.find((x) => x.step === Number(chip.dataset.step));
      if (timer !== undefined) chip.textContent = t.timerChip(timer.step, clock(timer));
    }
    bar.hidden = rows.length === 0 && done.length === 0;
  };

  function paint(): void {
    paintBar();
    for (const [step, box] of controls) {
      const seconds = Number(box.dataset.seconds);
      paintControl(box, step, seconds);
    }
  }

  const tick = (): void => {
    const settled = settle(get(), now());
    const taken = takeFinished(settled);
    sets.set(id, taken.set);
    if (taken.finished.length > 0) ringAlarm();
    paint();
  };

  const timerId = setInterval(() => {
    if (!owner.isConnected) {
      clearInterval(timerId);
      return;
    }
    tick();
  }, 500);
  const onVisible = (): void => {
    if (!owner.isConnected) document.removeEventListener('visibilitychange', onVisible);
    else if (document.visibilityState === 'visible') tick();
  };
  document.addEventListener('visibilitychange', onVisible);
  // A timer that ended while the screen was away rings when it is back.
  queueMicrotask(tick);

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
