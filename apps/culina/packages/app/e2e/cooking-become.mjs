// "What it can become" on Cooking now (issue 38) in a browser, at 360 x 720 in English and German,
// on the shipped dishes and catalogue: one ticked ingredient shows its dishes; two show
// up to five, each with what of the pan it uses and, where it lacks something, what; a pan
// nothing uses gets one quiet line and no heading; tomatoes and pearl barley offer the grain salad,
// and a tap opens it with the tomatoes chosen; nothing was written to the stock; the tapped
// ingredient is drawn before the section is worked out, and no task of it holds the page long.
// Not proved here: the ranking itself (test/pan-dishes.test.ts), a real phone (the bound on a task
// is measured on the machine that runs the check), a tick that is slow only now and then (a slow
// reading is taken again, `longestTasks`).
import { check, watch } from './harness.mjs';
import { layout } from './editor-helpers.mjs';
import { stockItems } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-GB',
    search: 'Search an ingredient',
    startOver: 'Start over',
    heading: 'What it can become',
    uses: /^uses: /,
    lacks: /^lacks(: | \d+ more$)/,
    none: 'Nothing in the app uses these yet.',
    salad: 'Grain salad',
    tomatoes: 'Tomatoes',
  },
  de: {
    locale: 'de-DE',
    search: 'Zutat suchen',
    startOver: 'Neu anfangen',
    heading: 'Was daraus werden kann',
    uses: /^nutzt: /,
    lacks: /^(braucht noch: |noch \d+ nötig$)/,
    none: 'Noch nichts in der App verwendet diese Zutaten.',
    salad: 'Getreidesalat',
    tomatoes: 'Tomaten',
  },
};

/** Search words (any name of the entry finds it, in either language) and the entry they tick. */
const TICK = {
  carrots: ['carrots', 'fdc-170393'],
  onions: ['onions', 'fdc-170000'],
  tomatoes: ['tomatoes', 'fdc-group-tomatoes'],
  barley: ['pearl barley', 'fdc-170284'],
  acerola: ['acerola', 'fdc-171686'],
  amaranth: ['amaranth leaves', 'fdc-168385'],
};

const newContext = (browser, t) =>
  browser.newContext({
    viewport: { width: 360, height: 720 },
    locale: t.locale,
    serviceWorkers: 'block',
  });
const load = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};
const tick = async (page, t, name) => {
  const [word, id] = TICK[name];
  await page.getByLabel(t.search).fill(word);
  const row = page.locator(`.cooking-row[data-id="${id}"]`);
  await row.waitFor();
  await row.click();
  await page.locator(`.cooking-chip[data-id="${id}"]`).waitFor();
  await page.getByLabel(t.search).fill('');
};
const startOver = async (page, t) => {
  await page.getByRole('button', { name: t.startOver }).click();
  await page.locator('.cooking-chip').first().waitFor({ state: 'detached' });
};
/**
 * Ticks the entry with a tap and reads, in the same task, whether its chip is drawn while the
 * section is still being worked out; then waits for the answer and gives the longest task the
 * page ran meanwhile (a tap or a key waits for it).
 */
const tickTimed = async (page, t, name) => {
  const [word, id] = TICK[name];
  await page.getByLabel(t.search).fill(word);
  await page.locator(`.cooking-row[data-id="${id}"]`).waitFor();
  const drawnFirst = await page.evaluate((id) => {
    globalThis.longest = 0;
    globalThis.longTasks = new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        globalThis.longest = Math.max(globalThis.longest, e.duration);
    });
    globalThis.longTasks.observe({ type: 'longtask' });
    document.querySelector(`.cooking-row[data-id="${id}"]`).click();
    return (
      document.querySelector(`.cooking-chip[data-id="${id}"]`) !== null &&
      document.querySelector('.cooking-results')?.getAttribute('aria-busy') === 'true'
    );
  }, id);
  await page.locator('.cooking-results:not([aria-busy])').waitFor();
  const longest = await page.evaluate(
    () =>
      new Promise((done) =>
        setTimeout(() => {
          globalThis.longTasks.disconnect();
          done(Math.round(globalThis.longest));
        }, 100),
      ),
  );
  await page.getByLabel(t.search).fill('');
  return { drawnFirst, longest };
};
/** The longest task a tick may hold the page; one pass of the finder at once took about 500 ms. */
const LONGEST = 250;
/** So many readings at most: a pause of the machine spoils one, a tick that is too slow all of them. */
const READINGS = 3;
/**
 * The longest task of the tick on `first` and, while the last reading was too long, of the same
 * tick on a fresh page, up to `READINGS`. Each page has a context of its own, as the pan is kept on
 * the device and would not start empty.
 */
const longestTasks = async (browser, origin, t, first) => {
  const readings = [first];
  while (readings.length < READINGS && readings.at(-1) >= LONGEST) {
    const context = await newContext(browser, t);
    const page = await context.newPage();
    await load(page, origin, 'cook/now');
    await page.locator('.cooking-pan').waitFor();
    await tick(page, t, 'carrots');
    await rows(page).first().waitFor();
    readings.push((await tickTimed(page, t, 'onions')).longest);
    await context.close();
  }
  return readings;
};
const heading = (page) => page.locator('.cooking-become-heading');
const rows = (page) => page.locator('.become-row');

export const cookingBecome = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px what it can become (${lang})`;
    const context = await newContext(browser, t);
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await load(page, server.origin, 'cook/now');
    await page.locator('.cooking-pan').waitFor();

    await tick(page, t, 'carrots');
    await rows(page).first().waitFor();
    check(
      !(await rows(page).allInnerTexts()).some((r) => r.split('\n').some((l) => t.uses.test(l))),
      `${label}: one ticked ingredient shows its dishes, without saying on each what it uses`,
    );

    const timed = await tickTimed(page, t, 'onions');
    check(
      timed.drawnFirst,
      `${label}: the tapped ingredient is drawn while "${t.heading}" is still being worked out`,
    );
    const readings = await longestTasks(browser, server.origin, t, timed.longest);
    check(
      readings.some((ms) => ms < LONGEST),
      `${label}: no task of the tick holds the page ${LONGEST} ms or more (${readings.join(', ')} ms)`,
    );
    await heading(page).waitFor();
    const found = await rows(page).evaluateAll((links) =>
      links.map((a) => ({
        name: a.querySelector('.entry-name')?.textContent ?? '',
        meta: [...a.querySelectorAll('.entry-meta')].map((m) => m.textContent ?? ''),
      })),
    );
    check(
      (await heading(page).innerText()).trim() === t.heading &&
        found.length >= 1 &&
        found.length <= 5 &&
        found.every(
          (r) =>
            r.name !== '' &&
            t.uses.test(r.meta[0] ?? '') &&
            r.meta.slice(1).every((m) => t.lacks.test(m)),
        ),
      `${label}: two ticked show "${t.heading}" with up to five dishes, each saying what it uses and lacks (${JSON.stringify(found)})`,
    );
    // "uses: …" names the pan's ingredients in the order of its chips (the order they go in),
    // not in the order they were tapped.
    const chips = await page.locator('.cooking-chip-name').allInnerTexts();
    const order = found.map((r) =>
      (r.meta[0] ?? '')
        .replace(t.uses, '')
        .split(', ')
        .map((name) => chips.indexOf(name)),
    );
    check(
      chips.length === 2 &&
        order.every((at) => at.every((i, n) => i >= 0 && (n === 0 || i > (at[n - 1] ?? -1)))),
      `${label}: each row names what it uses in the order of the chips ${JSON.stringify(chips)} (${JSON.stringify(order)})`,
    );
    await layout(page, `${label} carrots and onions`);

    await startOver(page, t);
    check((await heading(page).count()) === 0, `${label}: Start over takes the section away`);
    await tick(page, t, 'acerola');
    await tick(page, t, 'amaranth');
    // The line of the acerola alone stands until the answer for both is in.
    await page.locator('.cooking-results:not([aria-busy]) .cooking-become-none').waitFor();
    check(
      (await page.locator('.cooking-become-none').innerText()).trim() === t.none &&
        (await heading(page).count()) === 0,
      `${label}: a pan nothing uses gets one quiet line and no section`,
    );

    await startOver(page, t);
    await tick(page, t, 'tomatoes');
    await tick(page, t, 'barley');
    const salad = rows(page).filter({ hasText: t.salad });
    await salad.waitFor();
    await layout(page, `${label} tomatoes and barley`);
    await salad.click();
    await page.getByRole('heading', { level: 1, name: t.salad }).waitFor();
    const vegetable = page.locator('.filling-choice').nth(1).locator('select');
    const chosen = await vegetable.evaluate((s) => s.options[s.selectedIndex]?.textContent ?? '');
    check(
      chosen.trim() === t.tomatoes,
      `${label}: a tap opens the grain salad with the tomatoes chosen (${chosen})`,
    );
    check((await stockItems(page)).length === 0, `${label}: nothing was written to the stock`);
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
