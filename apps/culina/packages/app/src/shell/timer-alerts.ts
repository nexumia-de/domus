// The cooking timers on every screen: the shell ticks the timer store twice a second (and when the
// page comes back to the front, so a tab the browser suspended rings on return), rings the alarm
// (vibration and sound, cooking/alarm.ts) once per timer that ended, and shows each ended timer in a
// banner above the screen with the dish and the step. The banner takes the frame's slim banner
// (`fr-banner`); a tap on "To the step" goes to the step on its cooking screen. The timers
// themselves are in memory only (cooking/timer-store.ts): a reload drops them.
import { ringAlarm } from '../cooking/alarm';
import {
  endedTimers,
  jumpOf,
  subscribeTimers,
  tickTimers,
  putTimers,
  timersOf,
  type Ended,
  type TimerOwner,
} from '../cooking/timer-store';
import { cancelTimer } from '../cooking/timers';
import { pageHost, startTicker } from '../cooking/ticker';
import { setStarted, setStep } from '../classics/session';
import { strings } from '../strings';
import { el } from './el';

const t = strings.cooktools;

/** Moves to a step of a dish: on its cooking screen when that is shown, else to its address. */
export const goToTimerStep = (owner: TimerOwner, step: number): void => {
  setStarted(owner.id, true);
  setStep(owner.id, step - 1);
  const jump = jumpOf(owner.id);
  if (jump !== undefined && window.location.hash === owner.href) jump(step);
  else window.location.hash = owner.href;
};

const button = (label: string, run: () => void): HTMLButtonElement => {
  const b = el('button', 'fr-banner-action', label);
  b.type = 'button';
  b.addEventListener('click', run);
  return b;
};

const row = ({ owner, timer }: Ended): HTMLElement => {
  const banner = el('div', 'fr-banner timer-banner');
  banner.setAttribute('role', 'alert');
  banner.dataset.step = String(timer.step);
  banner.append(
    el('span', 'fr-banner-text', t.timerDoneIn(owner.name, timer.step)),
    button(t.timerGo, () => goToTimerStep(owner, timer.step)),
    button(t.timerDismiss, () => putTimers(owner, cancelTimer(timersOf(owner.id), timer.step))),
  );
  return banner;
};

/** The banners of the ended timers; starts the ticking for the life of the page. */
export const mountTimerAlerts = (now: () => number = Date.now): HTMLElement => {
  const box = el('div', 'timer-banners');
  let shown = '';
  const paint = (): void => {
    const ended = endedTimers();
    const sig = ended.map(({ owner, timer }) => `${owner.id}:${timer.step}`).join();
    if (sig === shown) return;
    shown = sig;
    box.replaceChildren(...ended.map(row));
  };
  subscribeTimers(paint);
  startTicker(() => {
    if (tickTimers(now()).length > 0) ringAlarm();
  }, pageHost());
  return box;
};
