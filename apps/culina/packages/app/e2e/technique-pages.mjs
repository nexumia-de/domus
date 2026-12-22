// Technique pages in a browser, at 360 x 720 in English and German (docs/behaviour.md#technique-
// pages): reached from the learning point of a dish, the dishes that practise a technique, the one
// dish filter, a technique no dish uses, "I know this" and "Teach again", the list under Ratios with
// its "Learned" mark, and the link from a step while cooking and back to that step.
// The derived lists themselves are pinned in test/technique-pages.test.ts. What it does not prove:
// a real device, a screen reader.
import { readFileSync } from 'node:fs';
import { check, watch, startCooking } from './harness.mjs';
import { layout, listStore } from './editor-helpers.mjs';

const technique = (id) =>
  JSON.parse(
    readFileSync(new URL(`../../engine/data/techniques/${id}.json`, import.meta.url), 'utf8'),
  );

const TEXT = {
  en: {
    list: 'Skills',
    dishes: 'Dishes that practise it',
    none: 'No dish practises this technique yet.',
    noneFiltered: 'None of the dishes your choice keeps practises this technique.',
    filterOn: 'Only dishes like your choice under "What you feel like": Without meat and fish.',
    count: (n) => (n === 1 ? '1 dish' : `${n} dishes`),
    known: 'I know this',
    again: 'Teach again',
    back: 'All skills',
    backMine: 'Back to Mine',
    isNew: 'New',
    practise: 'Practise with:',
    progress: (d, n) => `${d} of ${n}`,
    unknown: 'There is no technique with that address.',
    learned: 'Learned',
    more: (name) => `More about ${name}`,
    ratios: 'Mine',
  },
  de: {
    list: 'Fertigkeiten',
    dishes: 'Gerichte, die sie üben',
    none: 'Noch kein Gericht übt diese Technik.',
    noneFiltered: 'Keines der Gerichte, die deine Wahl zeigt, übt diese Technik.',
    filterOn: 'Nur Gerichte nach deiner Wahl unter „Worauf du Lust hast“: Ohne Fleisch und Fisch.',
    count: (n) => (n === 1 ? '1 Gericht' : `${n} Gerichte`),
    known: 'Das kenne ich',
    again: 'Wieder zeigen',
    back: 'Alle Fertigkeiten',
    backMine: 'Zurück zu Meins',
    isNew: 'Neu',
    practise: 'Üben mit:',
    progress: (d, n) => `${d} von ${n}`,
    unknown: 'Unter dieser Adresse gibt es keine Technik.',
    learned: 'Gelernt',
    more: (name) => `Mehr zu: ${name}`,
    ratios: 'Meins',
  },
};

const go = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

const hrefs = (page) =>
  page
    .locator('.technique-dish-list a')
    .evaluateAll((links) => links.map((a) => a.getAttribute('href')));

export const techniquePages = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px technique pages (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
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
    const skills = () => listStore(page, 'skills');
    const sear = technique('sear');
    const knife = technique('knife-cuts');

    // From the dish: the learning point links to the page of its technique.
    await go(page, origin, 'classic/gratin-dauphinois');
    const link = page.locator('.learning-point .note-page');
    await link.waitFor();
    check(
      (await link.innerText()) === t.more(knife.name[lang]),
      `${label}: the learning point links to "${t.more(knife.name[lang])}"`,
    );
    await link.click();
    await page.locator('.technique-page').waitFor();
    check(
      page.url().endsWith('#/techniques/knife-cuts') &&
        (await page.getByRole('heading', { level: 1 }).innerText()) === knife.name[lang],
      `${label}: the page of knife cuts opens (${page.url()})`,
    );
    check(
      (await page.locator('.technique-page .technique-note > p').first().innerText()) ===
        knife.watch[lang] &&
        (await page.locator('.technique-page .technique-more').getAttribute('open')) === null,
      `${label}: the note as the steps show it, why and sources behind a tap`,
    );
    await page.locator('.technique-page .technique-more summary').click();
    check(
      (await page.locator('.technique-page .technique-more').innerText()).includes(
        knife.sources[0].title,
      ),
      `${label}: the sources are named`,
    );
    check(
      (await hrefs(page)).includes('#/classic/gratin-dauphinois'),
      `${label}: the dishes that practise knife cuts include the gratin we came from`,
    );
    check(
      (await page.locator('nav .fr-nav-link[aria-current="page"]:visible').first().innerText()) ===
        t.ratios,
      `${label}: the page stands under Mine`,
    );
    await layout(page, `${label}, knife cuts`);

    // The dishes of searing: five (a frame among them), all with meat; the filter leaves none and says why.
    await setFilter(null);
    await go(page, origin, 'techniques/sear');
    await page.locator('.technique-dishes').waitFor();
    const searDishes = await hrefs(page);
    check(
      searDishes.length === 5 &&
        [
          'sauerbraten',
          'pollo-alla-contadina',
          'stracotto-di-vitella',
          'hamburger-patties',
          'burger-plate',
        ].every((id) => searDishes.includes(`#/classic/${id}`)),
      `${label}: searing is practised by five dishes (${searDishes})`,
    );
    check(
      (await page.locator('.technique-dishes h2').innerText()) === t.dishes &&
        (await page.locator('.technique-filter').count()) === 0,
      `${label}: "${t.dishes}", no filter note while nothing is chosen`,
    );
    await layout(page, `${label}, searing`);
    await setFilter(JSON.stringify({ meatFree: true }));
    await go(page, origin, 'techniques/sear');
    await page.locator('.technique-none').waitFor();
    check(
      (await page.locator('.technique-none').innerText()) === t.noneFiltered &&
        (await page.locator('.technique-filter').innerText()) === t.filterOn &&
        (await page.locator('.technique-dish-list').count()) === 0,
      `${label}: with "Without meat and fish" no dish is left and the page says so`,
    );
    await layout(page, `${label}, searing under the filter`);

    // A technique no dish uses says so, with and without the filter.
    await setFilter(null);
    await go(page, origin, 'techniques/rest-meat');
    await page.locator('.technique-none').waitFor();
    check(
      (await page.locator('.technique-none').innerText()) === t.none,
      `${label}: a technique no dish uses says "${t.none}"`,
    );

    // "I know this" writes the skill, "Teach again" takes it back.
    const toggle = page.locator('.technique-toggle');
    check((await skills()).length === 0, `${label}: nothing learned to begin with`);
    await toggle.click();
    await page.locator('.technique-page [role="status"]').filter({ hasText: /\S/ }).waitFor();
    const written = await skills();
    check(
      (await toggle.innerText()) === t.again &&
        written.length === 1 &&
        written[0].technique === 'rest-meat' &&
        written[0].learned === true,
      `${label}: "${t.known}" writes the skill and the button becomes "${t.again}" (${JSON.stringify(written)})`,
    );
    await go(page, origin, 'techniques');
    check(
      (await page.locator('.technique-learned-mark').count()) === 1 &&
        (await page
          .locator('.technique-row[href$="/rest-meat"] .technique-learned-mark')
          .innerText()) === t.learned,
      `${label}: the list marks the learned technique "${t.learned}", and only that one`,
    );
    await go(page, origin, 'techniques/rest-meat');
    await toggle.click();
    await page.getByRole('button', { name: t.known, exact: false }).waitFor();
    check(
      (await skills()).every((s) => s.learned === false),
      `${label}: "${t.again}" takes the mark back`,
    );

    // The list under Ratios: every technique with its count; learned ones marked.
    await go(page, origin, 'ratios');
    await page.getByRole('link', { name: t.list, exact: true }).click();
    await page.locator('.technique-list').waitFor();
    check(
      (await page.getByRole('heading', { level: 1 }).innerText()) === t.list &&
        page.url().endsWith('#/techniques'),
      `${label}: Ratios links to the list of techniques`,
    );
    const rows = page.locator('.technique-row');
    check((await rows.count()) === 41, `${label}: 41 techniques listed (${await rows.count()})`);
    const searRow = page.locator('.technique-row[href$="/sear"]');
    check(
      (await searRow.innerText()).includes(t.isNew),
      `${label}: searing is "${t.isNew}" while nothing is cooked`,
    );
    const stages = await page.locator('.technique-stage-progress').allInnerTexts();
    check(
      stages.length === 5 && stages[0].trim() === t.progress(0, 4),
      `${label}: five stages, the first says "${t.progress(0, 4)}" (${stages})`,
    );
    const practise = page.locator('[data-next] .technique-practise-dish');
    check(
      (await page.locator('[data-next]').count()) === 1 &&
        (await practise.count()) >= 1 &&
        (await practise.count()) <= 3 &&
        (await page.locator('[data-next] .technique-practise').innerText()).includes(t.practise),
      `${label}: one skill is next, with one to three dishes to practise it (${await practise.count()})`,
    );
    check(
      (await page.getByRole('link', { name: t.backMine }).count()) === 1,
      `${label}: the list has the way back to Mine`,
    );
    check(
      (await page.locator('.technique-learned-mark').count()) === 0,
      `${label}: nothing is marked learned`,
    );
    for (const route of ['ratios']) {
      await go(page, origin, route);
      check(
        (await page.getByRole('link', { name: t.backMine }).count()) === 1,
        `${label}: #/${route} has the way back to Mine`,
      );
    }
    await go(page, origin, 'cook');
    await page.locator('.cook-ideas[data-drawn="true"]').waitFor({ state: 'attached' });
    check(
      (await page.locator('.cook-skill:not([hidden]) .cook-skill-dish').count()) === 1,
      `${label}: Today has one quiet line with the skill to practise next and a dish`,
    );
    await go(page, origin, 'techniques');
    await layout(page, `${label}, the list`);
    await searRow.click();
    await page.locator('.technique-page').waitFor();
    check(
      (await page.getByRole('heading', { level: 1 }).innerText()) === sear.name[lang],
      `${label}: a row opens its page`,
    );

    // From cooking: the note's link opens the page, and back returns to the same step.
    await go(page, origin, 'classic/gratin-dauphinois/cook');
    await startCooking(page);
    for (let i = 0; i < 7; i += 1) await page.locator('.cook-next').click();
    const bakeNote = page.locator('.technique-note[data-technique="bake"]');
    await bakeNote.waitFor({ state: 'attached' });
    await page.locator('.cook-learn > summary').click();
    await bakeNote.locator('.note-page').click();
    await page.locator('.technique-page[data-technique="bake"]').waitFor();
    await page.goBack();
    await page.locator('.cook-step').waitFor();
    check(
      page.url().endsWith('#/classic/gratin-dauphinois/cook') && (await bakeNote.count()) === 1,
      `${label}: from a step's note to the page and back to the same step (${page.url()})`,
    );

    // An unknown address shows the list with a note.
    await go(page, origin, 'techniques/nope');
    check(
      (await page.locator('.technique-list').count()) === 1 &&
        (await page.locator('.technique-list > p').first().innerText()) === t.unknown,
      `${label}: an unknown technique falls back to the list with a note`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
