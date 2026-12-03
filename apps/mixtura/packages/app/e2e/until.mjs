// A wait from Node for the e2e scripts. page.waitForFunction does not await a predicate that
// returns a promise (a promise is truthy), so a wait on the database or the caches written that
// way returns at once; these waits read the state with page.evaluate and poll it here.

/**
 * Reads `read()` every 25 ms until `wanted(value)` is true and returns that value; fails with a
 * sentence naming `what` after 200 tries (`tries` for a slower wait).
 */
export const until = async (what, read, wanted, tries = 200) => {
  for (let i = 0; i < tries; i++) {
    const value = await read();
    if (wanted(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`${what} did not come`);
};
