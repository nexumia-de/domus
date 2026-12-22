// "What it can become" on Cooking now (issue 38) in a browser, at 360 x 720 in English and German,
// on the shipped dishes and catalogue: one ticked ingredient shows no section (control); two show
// up to five dishes, each with what of the pan it uses and, where it lacks something, what; a pan
// nothing uses gets one quiet line and no heading; tomatoes and pearl barley offer the grain salad,
// and a tap opens it with the tomatoes chosen; nothing was written to the stock. Not proved here:
// the ranking itself (test/pan-dishes.test.ts), a real phone.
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
  tomatoes: ['tomatoes', 'fdc-170457'],
  barley: ['pearl barley', 'fdc-170284'],
  acerola: ['acerola', 'fdc-171686'],
  amaranth: ['amaranth leaves', 'fdc-168385'],
};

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
const heading = (page) => page.locator('.cooking-become-heading');
const rows = (page) => page.locator('.become-row');

export const cookingBecome = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px what it can become (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: t.locale,
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await load(page, server.origin, 'cook/now');
    await page.locator('.cooking-pan').waitFor();

    await tick(page, t, 'carrots');
    check(
      (await heading(page).count()) === 0 &&
        (await page.locator('.cooking-become-none').count()) === 0,
      `${label}: control, one ticked ingredient shows no section`,
    );

    await tick(page, t, 'onions');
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
    await layout(page, `${label} carrots and onions`);

    await startOver(page, t);
    check((await heading(page).count()) === 0, `${label}: Start over takes the section away`);
    await tick(page, t, 'acerola');
    await tick(page, t, 'amaranth');
    await page.locator('.cooking-become-none').waitFor();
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
