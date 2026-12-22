// The heartbeat of the cooking timers: a tick twice a second and one on the page coming back to the
// front (a throttled tab shows the right time because the timers keep an end time). The host (the
// timers, the page) is passed in, so a test counts what is started and what is removed. When `alive`
// says the owner is gone, the interval and the visibility listener are both removed, at once.

export interface TickHost {
  setInterval(run: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
  onVisible(run: () => void): void;
  offVisible(run: () => void): void;
  isVisible(): boolean;
}

export const TICK_MS = 500;

/** The real page: the browser's timers and the visibility of the document. */
export const pageHost = (): TickHost => ({
  setInterval: (run, ms) => globalThis.setInterval(run, ms),
  clearInterval: (id) => globalThis.clearInterval(id as ReturnType<typeof setInterval>),
  onVisible: (run) => document.addEventListener('visibilitychange', run),
  offVisible: (run) => document.removeEventListener('visibilitychange', run),
  isVisible: () => document.visibilityState === 'visible',
});

/** Ticks until `alive` is false; returns a stop. */
export const startTicker = (
  tick: () => void,
  host: TickHost,
  alive: () => boolean = () => true,
): (() => void) => {
  let stopped = false;
  const stop = (): void => {
    if (stopped) return;
    stopped = true;
    host.clearInterval(id);
    host.offVisible(onVisible);
  };
  const beat = (): void => {
    if (stopped) return;
    if (!alive()) stop();
    else tick();
  };
  const onVisible = (): void => {
    if (host.isVisible()) beat();
  };
  const id = host.setInterval(beat, TICK_MS);
  host.onVisible(onVisible);
  return stop;
};
