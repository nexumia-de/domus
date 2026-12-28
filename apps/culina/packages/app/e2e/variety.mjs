// Variety in a browser, at 360 x 720 in English and German, on an injected clock (`?e2e-now=`):
// the empty state before any dish is marked as cooked, the view under Notebook, a year of days kept
// for five shipped dishes (counted by cuisine and technique, the frame that was cooked more than a
// year ago and what was left aside, each a link to its dishes), the one dish filter, and no streak,
// no score, no goal. The derivation is pinned in the engine's vectors and test/variety.test.ts.
// What it does not prove: a real device, a screen reader, an own dish on the page.
import { readFileSync } from 'node:fs';
import { check, watch } from './harness.mjs';
import { layout, putStore } from './editor-helpers.mjs';

const technique = (id) =>
  JSON.parse(
    readFileSync(new URL(`../../engine/data/techniques/${id}.json`, import.meta.url), 'utf8'),
  );

const TEXT = {
  en: {
    zone: 'Europe/Berlin',
    title: 'Variety',
    empty:
      'No dish is marked as cooked yet. When you mark one, this page shows what your cooking has covered.',
    emptyFiltered: 'None of the dishes your choice keeps is marked as cooked yet.',
    filterOn: 'Only dishes like your choice under "What you feel like": Without meat and fish.',
    year: 'In the last 12 months',
    long: 'Not for a long time',
    count: (n) => (n === 1 ? '1 dish' : `${n} dishes`),
    ago: (months) => `last cooked ${months} months ago`,
    it: 'Italian',
    de: 'German',
    fr: 'French',
    us: 'American',
    sear: 'Searing',
    notebook: 'Mine',
    components: 'Components',
    burger: 'Burgers with coleslaw and barbecue sauce',
    cuisineHeading: 'Cuisines',
    techniqueHeading: 'Techniques',
  },
  de: {
    zone: 'Europe/Berlin',
    title: 'Vielfalt',
    empty:
      'Noch kein Gericht ist als gekocht vermerkt. Sobald du eines vermerkst, zeigt diese Seite, was dein Kochen abdeckt.',
    emptyFiltered: 'Keines der Gerichte, die deine Wahl zeigt, ist als gekocht vermerkt.',
    filterOn: 'Nur Gerichte nach deiner Wahl unter „Worauf du Lust hast“: Ohne Fleisch und Fisch.',
    year: 'In den letzten 12 Monaten',
    long: 'Lange nicht gekocht',
    count: (n) => (n === 1 ? '1 Gericht' : `${n} Gerichte`),
    ago: (months) => `zuletzt gekocht vor ${months} Monaten`,
    it: 'Italienische Küche',
    de: 'Deutsche Küche',
    fr: 'Französische Küche',
    us: 'Amerikanische Küche',
    sear: 'Scharf anbraten',
    notebook: 'Meins',
    components: 'Komponenten',
    burger: 'Burger mit Krautsalat und Barbecuesauce',
    cuisineHeading: 'Küchen',
    techniqueHeading: 'Techniken',
  },
};

// Today is 3 December 2026. The days kept, each shipped dish once: the three meat dishes that sear
// (two Italian, one German), the gratin (French, no meat), and a frame cooked more than a year ago.
export const NOW = '2026-12-03T12:00:00Z';
export const DAYS = {
  sauerbraten: '2026-02-10',
  'pollo-alla-contadina': '2026-11-20',
  'stracotto-di-vitella': '2026-10-05',
  'gratin-dauphinois': '2026-03-01',
  'burger-plate': '2025-10-01',
};

const go = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store&e2e-now=${NOW}#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

/** The rows of one list: [heading, [text of each row, one line]]. */
const lists = (page, section) =>
  page.locator(`.variety-section:nth-of-type(${section})`).evaluate((block) => {
    const rows = [];
    for (const h of block.querySelectorAll('h3')) {
      rows.push([
        h.textContent,
        [...h.nextElementSibling.querySelectorAll('li')].map((li) =>
          li.innerText.replace(/\s*\n\s*/g, ' | '),
        ),
      ]);
    }
    return rows;
  });

const links = (page) =>
  page
    .locator('a.variety-row')
    .evaluateAll((all) => all.map((a) => [a.dataset.kind, a.dataset.id, a.getAttribute('href')]));

export const variety = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px variety (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      timezoneId: t.zone,
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const origin = server.origin;
    const setFilter = (value) =>
      page.evaluate((v) => {
        if (v === null) localStorage.removeItem('culina.dishes');
        else localStorage.setItem('culina.dishes', v);
      }, value);

    // No day kept: the empty state, and nothing that asks for more.
    await go(page, origin, 'variety');
    check(
      (await page.getByRole('heading', { level: 1 }).innerText()) === t.notebook &&
        (await page.locator('.variety-empty').innerText()) === t.empty &&
        (await page.locator('.variety-section').count()) === 0,
      `${label}: with no day kept the page says "${t.empty}"`,
    );
    await layout(page, `${label}, empty`);

    // The third part of the Notebook, from its other parts.
    await go(page, origin, 'components');
    await page.locator('.section-tab', { hasText: t.title }).click();
    await page.locator('.variety-screen').waitFor();
    check(
      page.url().endsWith('#/variety') &&
        (await page.locator('.section-tab[aria-current="page"]').innerText()) === t.title &&
        (await page
          .locator('nav .fr-nav-link[aria-current="page"]:visible')
          .first()
          .innerText()) === t.notebook,
      `${label}: Variety is a part of the Notebook, marked as the current one (${page.url()})`,
    );

    check(
      (
        await page.locator('.section-tab').evaluateAll((tabs) =>
          tabs.map((a) => {
            const range = document.createRange();
            range.selectNodeContents(a);
            return range.getClientRects().length === 1;
          }),
        )
      ).every(Boolean),
      `${label}: the three parts of the Notebook each fit on one line`,
    );

    // A year of days.
    for (const [id, date] of Object.entries(DAYS)) {
      const done = await putStore(page, 'cooked', {
        id: `cooked-shipped-${id}`,
        origin: 'shipped',
        dish: id,
        date,
      });
      check(done === 'ok', `${label}: the day of ${id} is kept (${done})`);
    }
    await go(page, origin, 'variety');
    await page.locator('.variety-section').first().waitFor();
    const year = await lists(page, 1);
    const cuisines = year.find(([h]) => h === t.cuisineHeading)?.[1];
    check(
      JSON.stringify(cuisines) ===
        JSON.stringify([
          `${t.it} | ${t.count(2)}`,
          ...[`${t.fr} | ${t.count(1)}`, `${t.de} | ${t.count(1)}`].sort((a, b) =>
            a.localeCompare(b, lang),
          ),
        ]),
      `${label}: cuisines of the last 12 months, most dishes first (${JSON.stringify(cuisines)})`,
    );
    const techniques = year.find(([h]) => h === t.techniqueHeading)?.[1] ?? [];
    check(
      techniques.includes(`${t.sear} | ${t.count(3)}`),
      `${label}: searing counts three dishes (${JSON.stringify(techniques)})`,
    );
    check(
      (await page.locator('.variety-section').first().locator('h2').innerText()) === t.year &&
        (await page.locator('.variety-section').first().locator('a').count()) === 0,
      `${label}: "${t.year}" holds counts and no link`,
    );
    check(
      year.every(([h]) => h !== 'Put together' && h !== 'Zusammengestellt'),
      `${label}: no frame was cooked this year, so no list of frames`,
    );

    // Not for a long time: longest ago first, each a link to its dishes.
    const long = await lists(page, 2);
    check(
      JSON.stringify(long) ===
        JSON.stringify([
          [
            t.cuisineHeading,
            [`${t.us} | ${t.ago(14)}`, `${t.de} | ${t.ago(9)}`, `${t.fr} | ${t.ago(9)}`],
          ],
          [lang === 'de' ? 'Zusammengestellt' : 'Put together', [`${t.burger} | ${t.ago(14)}`]],
          [
            t.techniqueHeading,
            [
              `${technique('simmer').name[lang]} | ${t.ago(14)}`,
              `${technique('marinate').name[lang]} | ${t.ago(9)}`,
              `${technique('bake').name[lang]} | ${t.ago(9)}`,
            ],
          ],
        ]),
      `${label}: "${t.long}": American, German, French; the frame cooked 14 months ago (${JSON.stringify(long)})`,
    );
    check(
      JSON.stringify(await links(page)) ===
        JSON.stringify([
          ['cuisines', 'us', '#/browse'],
          ['cuisines', 'de', '#/browse'],
          ['cuisines', 'fr', '#/browse'],
          ['frames', 'burger-plate', '#/classic/burger-plate'],
          ['techniques', 'simmer', '#/techniques/simmer'],
          ['techniques', 'marinate', '#/techniques/marinate'],
          ['techniques', 'bake', '#/techniques/bake'],
        ]),
      `${label}: each value left aside links to its dishes`,
    );
    const text = await page.locator('.variety-screen').innerText();
    check(
      !/streak|score|goal|serie|punkte|ziel/i.test(text),
      `${label}: no streak, no score, no goal in the text`,
    );
    await layout(page, `${label}, a year of days`);

    // The links: a cuisine opens the list under that choice, the others kept; a technique and a
    // frame open their pages.
    await page.locator('a.variety-row[data-id="de"]').click();
    await page.getByRole('heading', { level: 1 }).waitFor();
    check(
      page.url().endsWith('#/browse') &&
        (await page.evaluate(() => localStorage.getItem('culina.dishes'))) ===
          JSON.stringify({ cuisine: 'de' }),
      `${label}: a cuisine opens Cook under that cuisine (${page.url()})`,
    );
    await page.locator('a[href="#/classic/sauerbraten"]').first().waitFor();
    check(
      (await page.locator('a[href="#/classic/sauerbraten"]').count()) === 1 &&
        (await page.locator('a[href="#/classic/gratin-dauphinois"]').count()) === 0,
      `${label}: the list shows the German dishes and not the French gratin`,
    );
    await setFilter(null);
    await go(page, origin, 'variety');
    await page.locator('a.variety-row[data-id="marinate"]').click();
    await page.locator('.technique-page').waitFor();
    check(
      page.url().endsWith('#/techniques/marinate'),
      `${label}: a technique opens its page (${page.url()})`,
    );
    await go(page, origin, 'variety');
    await page.locator('a.variety-row[data-id="burger-plate"]').click();
    await page.getByRole('heading', { level: 1 }).waitFor();
    check(
      page.url().endsWith('#/classic/burger-plate'),
      `${label}: a frame opens its dish (${page.url()})`,
    );

    // The one dish filter narrows what is read, and the page names it.
    await setFilter(JSON.stringify({ meatFree: true }));
    await go(page, origin, 'variety');
    await page.locator('.variety-section').first().waitFor();
    check(
      (await page.locator('.technique-filter').innerText()) === t.filterOn &&
        JSON.stringify((await lists(page, 1)).find(([h]) => h === t.cuisineHeading)?.[1]) ===
          JSON.stringify([`${t.fr} | ${t.count(1)}`]) &&
        (await page.locator('a.variety-row[data-kind="frames"]').count()) === 0,
      `${label}: with "Without meat and fish" only the gratin is read, and the page says so`,
    );
    await layout(page, `${label}, under the filter`);
    await setFilter(JSON.stringify({ meatFree: true, favouritesOnly: true }));
    await go(page, origin, 'variety');
    check(
      (await page.locator('.variety-empty').innerText()) === t.emptyFiltered,
      `${label}: a filter that keeps no cooked dish says "${t.emptyFiltered}"`,
    );

    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
