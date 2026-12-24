// Holds back the late answers of "What I have" and "Cooking now", so that a check decides when they
// come: `context.addInitScript(holdSlices)`, then in the page `heldSlices = []` to hold and
// `releaseSlices()` to let them through.

/** Holds what the page asks for with `setTimeout(…, 0)` (the slices of "What it can become") while `heldSlices` is set. */
export const holdSlices = () => {
  const later = window.setTimeout.bind(window);
  window.heldSlices = undefined;
  window.setTimeout = (run, ms, ...rest) =>
    ms === 0 && window.heldSlices !== undefined
      ? window.heldSlices.push(run)
      : later(run, ms, ...rest);
  window.releaseSlices = () => {
    // Every slice to the last one, at once: on a busy machine they outlast any fixed wait.
    for (const run of window.heldSlices) run();
    window.heldSlices = undefined;
  };
};
