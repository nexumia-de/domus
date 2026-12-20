// "Cooking now" in a browser, at 360 x 720 in English and German and with the shipped pairing data:
// the way in from Cook; nothing focused on opening; the owner's pan (carrots, mushrooms, onions and
// coconut oil) ticked through the search; the list ranked in bands in words after the first tick;
// the chips in the order they go into the pan; "What it may still need" names nothing sour for it
// and nothing savoury missing (the mushrooms bring it);
// a search for ginger shows its band, reason and stage at once and a tap adds it; the pan survives a
// reload; a chip comes out and Undo puts it back; "Save as dish" opens the dish editor with one
// slot per ingredient; nothing was written to the stock; "Without meat and fish" keeps chicken out
// (with the control without it); an ingredient without data stands under its own heading; the list
// is paged. What a cook tastes is not judged here, nor a real phone's keyboard.
import { check, watch } from './harness.mjs';
import { noFieldFocused, layout } from './editor-helpers.mjs';
import { stockItems } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-GB',
    entry: 'Cooking now',
    title: 'Cooking now',
    pan: 'In the pan',
    search: 'Search an ingredient',
    carrots: 'carrots',
    mushrooms: 'mushrooms',
    onions: 'onions',
    coconut: 'oil, coconut',
    ginger: 'ginger',
    gingerStage: 'At the start, with the onions',
    needsHeading: 'What it may still need',
    needWords: ['sour', 'salty', 'savoury', 'fresh'],
    chicken: 'chicken breast',
    mayo: 'mayonnaise, made with tofu',
    bands: ['Strong fit', 'Some fit', 'Little fit'],
    noData: 'No data',
    noDataHeading: 'No flavour data',
    startOver: 'Start over',
    save: 'Save as dish',
    undo: 'Undo',
    none: 'No ingredient has that name.',
    filterOn: 'Without meat and fish is on',
    more: /^Show \d+ more$/,
  },
  de: {
    locale: 'de-DE',
    entry: 'Ich koche gerade',
    title: 'Ich koche gerade',
    pan: 'In der Pfanne',
    search: 'Zutat suchen',
    carrots: 'karotten',
    mushrooms: 'pilze',
    onions: 'zwiebeln',
    coconut: 'kokosöl',
    ginger: 'ingwer',
    gingerStage: 'Am Anfang, zu den Zwiebeln',
    needsHeading: 'Was noch guttun kann',
    needWords: ['sauer', 'salzig', 'herzhaft', 'frisch'],
    chicken: 'hähnchenbrust',
    mayo: 'mayonnaise, mit tofu',
    bands: ['Passt gut', 'Passt etwas', 'Passt wenig'],
    noData: 'Keine Daten',
    noDataHeading: 'Keine Aromadaten',
    startOver: 'Neu anfangen',
    save: 'Als Gericht speichern',
    undo: 'Rückgängig',
    none: 'Keine Zutat hat diesen Namen.',
    filterOn: 'Ohne Fleisch und Fisch ist an',
    more: /^\d+ weitere zeigen$/,
  },
};

const IDS = {
  carrots: 'fdc-170393',
  mushrooms: 'fdc-group-mushrooms',
  onions: 'fdc-170000',
  coconut: 'fdc-171412',
  ginger: 'fdc-169231',
  chicken: 'fdc-171077',
  mayo: 'fdc-167695',
};

const load = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};
const row = (page, id) => page.locator(`.cooking-row[data-id="${id}"]`);
const chips = (page) => page.locator('.cooking-chip');
const chipIds = (page) => chips(page).evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
const rowIds = (page) =>
  page.locator('.cooking-row').evaluateAll((nodes) => nodes.map((n) => n.dataset.id));
// Polled: page.waitForFunction does not await an async predicate.
const savedPan = (page) =>
  page.evaluate(async () => {
    const opened = await globalThis.__culinaStore;
    const got = await opened.store.drafts.get('cooking-now');
    return got.ok && got.draft ? got.draft.value.ids : [];
  });
const waitSaved = async (page, count) => {
  for (let i = 0; i < 200; i++) {
    if ((await savedPan(page)).length === count) return;
    await page.waitForTimeout(25);
  }
  throw new Error(`the pan was not saved with ${count} ingredients`);
};
/** Searches, waits for the row, taps it. */
const tick = async (page, t, name) => {
  await page.getByLabel(t.search).fill(t[name]);
  await row(page, IDS[name]).waitFor();
  await row(page, IDS[name]).click();
  await page.locator(`.cooking-chip[data-id="${IDS[name]}"]`).waitFor();
};

export const cookingNow = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px cooking now (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: t.locale,
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const { origin } = server;

    // The way in from Cook.
    await load(page, origin, 'cook');
    const entry = page.locator('a.cooking-entry');
    await entry.waitFor();
    check(
      (await entry.locator('.cooking-entry-name').innerText()).trim() ===
        (lang === 'de' ? 'Ich habe … was wird daraus?' : 'I have … what can it become?') &&
        (await entry.getAttribute('href')) === '#/cook/now',
      `${label}: Cook has one clear way to "${t.entry}"`,
    );
    await layout(page, `${label} Cook`);
    await entry.click();
    await page.locator('.cooking-pan').waitFor();
    check(
      (await page.getByRole('heading', { level: 1 }).innerText()).trim() === t.title &&
        (await page.locator('.cooking-pan-heading').innerText()).trim() === t.pan,
      `${label}: the screen is "${t.title}" with the pan on top`,
    );
    check(await noFieldFocused(page), `${label}: no text field is focused on opening`);
    check(
      (await chips(page).count()) === 0 &&
        (await page.locator('.cooking-band').count()) === 0 &&
        (await page.locator('.cooking-row').count()) > 0,
      `${label}: an empty pan lists the ingredients by name without a band`,
    );
    const byName = await rowIds(page);
    await layout(page, `${label} empty pan`);

    // The owner's pan, ticked through the search.
    for (const name of ['carrots', 'mushrooms', 'onions', 'coconut']) await tick(page, t, name);
    await page.getByLabel(t.search).fill('');
    check((await chips(page).count()) === 4, `${label}: four chips in the pan`);
    const order = await chipIds(page);
    check(
      order.join() === [IDS.coconut, IDS.onions, IDS.carrots, IDS.mushrooms].join() &&
        (await page.locator('.cooking-pan-order').isVisible()),
      `${label}: the chips stand in the order they go into the pan, and say so (${order})`,
    );
    // Folded behind one line that names what is missing (owner's answer b on pull request 138),
    // so the search stays on the first screen at 360 x 720.
    const needs = page.locator('.cooking-pan details.taste-needs');
    const summary = needs.locator('summary');
    await page.waitForFunction((words) => {
      const text = document.querySelector('.cooking-pan .taste-needs .fold-choices')?.textContent;
      return text !== undefined && text.split(', ').every((w) => words.includes(w));
    }, t.needWords);
    const named = (await needs.locator('.fold-choices').innerText()).trim().split(', ');
    const searchBox = await page.getByLabel(t.search).boundingBox();
    check(
      !(await needs.evaluate((d) => d.open)) &&
        (await summary.locator('.fold-name').innerText()).trim() === t.needsHeading &&
        named.includes(t.needWords[0]) &&
        !named.includes(t.needWords[2]) &&
        searchBox !== null &&
        searchBox.y + searchBox.height <= 720,
      `${label}: "${t.needsHeading}" is one closed line naming sour, not savoury (mushrooms: ${named}), and the search is on the first screen`,
    );
    await summary.click();
    await needs.locator('.taste-need, .taste-needs-covered').first().waitFor();
    check(
      (await needs.evaluate((d) => d.open)) &&
        (await needs.locator('.taste-need[data-effect="sour"]').isVisible()) &&
        (await needs.locator('.taste-need[data-effect="umami"]').count()) === 0,
      `${label}: a tap opens it with the hint for nothing sour`,
    );
    await summary.click();
    const bands = await page.locator('.cooking-band').allInnerTexts();
    check(
      bands.length > 0 &&
        bands.every((b) => [...t.bands, t.noData].includes(b.trim())) &&
        bands.some((b) => t.bands.includes(b.trim())),
      `${label}: the list is redrawn with bands in words (${[...new Set(bands)].join(', ')})`,
    );
    const first = (await page.locator('.cooking-row').first().innerText()).replace(/\s+/g, ' ');
    check(
      t.bands.some((b) => first.includes(b)) && /\bwith\b|\bmit\b/.test(first),
      `${label}: the first row has a band and a reason (${first})`,
    );
    check(
      (await row(page, IDS.carrots).count()) === 0 && (await row(page, IDS.onions).count()) === 0,
      `${label}: what is in the pan is not offered again`,
    );
    check(
      (await page.locator('.cooking-grouped').count()) === 1,
      `${label}: the list says that foods the data does not tell apart are listed once`,
    );
    check(
      (await page.locator('.cooking-row').count()) <= 40 &&
        (await page.locator('.cooking-more').count()) === 1 &&
        t.more.test((await page.locator('.cooking-more').innerText()).trim()),
      `${label}: the list is paged with a "show more"`,
    );
    const shownBefore = await page.locator('.cooking-row').count();
    await page.locator('.cooking-more').click();
    check(
      (await page.locator('.cooking-row').count()) > shownBefore,
      `${label}: "show more" adds rows`,
    );
    await layout(page, `${label} ranked`);

    // A search shows the fit of one ingredient at once.
    await page.getByLabel(t.search).fill(t.ginger);
    await row(page, IDS.ginger).waitFor();
    const ginger = (await row(page, IDS.ginger).innerText()).replace(/\s+/g, ' ');
    check(
      t.bands.some((b) => ginger.includes(b)) && ginger.includes(t.gingerStage),
      `${label}: ginger shows its band and when it goes in at once (${ginger})`,
    );
    await layout(page, `${label} search`);
    await row(page, IDS.ginger).click();
    await page.locator(`.cooking-chip[data-id="${IDS.ginger}"]`).waitFor();
    check(
      (await row(page, IDS.ginger).count()) === 0 && (await chips(page).count()) === 5,
      `${label}: a tap on the row puts ginger in the pan`,
    );
    check(
      (await page.evaluate(() => document.activeElement?.tagName)) !== 'INPUT',
      `${label}: the tap does not open the keyboard`,
    );

    // A reload keeps the pan; nothing was written to the stock.
    await waitSaved(page, 5);
    const ids = await chipIds(page);
    await page.reload();
    await page.locator('.cooking-chip').first().waitFor();
    check(
      JSON.stringify(await chipIds(page)) === JSON.stringify(ids),
      `${label}: a reload keeps the pan (${ids.join(', ')})`,
    );
    check(
      (await stockItems(page)).length === 0,
      `${label}: nothing ticked is written to the stock`,
    );

    // A chip comes out with an Undo; Start over clears and Undo brings it back.
    await page.locator(`.cooking-chip[data-id="${IDS.ginger}"]`).click();
    check((await chips(page).count()) === 4, `${label}: a chip is taken out`);
    await page.locator('.fr-toast-action').click();
    check(
      JSON.stringify(await chipIds(page)) === JSON.stringify(ids),
      `${label}: Undo puts it back in its place`,
    );
    await page.getByRole('button', { name: t.startOver }).click();
    check(
      (await chips(page).count()) === 0 && (await page.locator('.cooking-band').count()) === 0,
      `${label}: Start over empties the pan and the list is by name again`,
    );
    check(
      JSON.stringify(await rowIds(page)) === JSON.stringify(byName),
      `${label}: after Start over the list holds every ingredient by name, as on opening`,
    );
    await waitSaved(page, 0);
    await page.locator('.fr-toast-action').click();
    check((await chips(page).count()) === 5, `${label}: Undo brings the pan back`);
    await waitSaved(page, 5);

    // An ingredient without data stands under its own heading.
    await page.getByLabel(t.search).fill(t.mayo);
    await row(page, IDS.mayo).waitFor();
    check(
      (await page.locator('.cooking-nodata-heading').innerText()).trim() === t.noDataHeading &&
        (await row(page, IDS.mayo).innerText()).includes(t.noData),
      `${label}: an ingredient without data comes last under "${t.noDataHeading}"`,
    );
    await page.getByLabel(t.search).fill('zzzzzz');
    check(
      (await page.locator('.cooking-none').innerText()).trim() === t.none,
      `${label}: a search that finds nothing says so`,
    );
    await page.getByLabel(t.search).fill('');

    // Save as dish: the editor opens with one slot per ingredient, no amounts.
    await page.getByRole('button', { name: t.save }).click();
    await page.waitForURL(/#\/dishes\/new$/);
    await page.locator('.dish-editor .line-edits').waitFor({ state: 'attached' });
    const slots = await page.locator('.dish-editor .slot-edit').count();
    check(slots === 5, `${label}: the dish editor has one slot per ingredient (${slots})`);
    const amounts = await page
      .locator('.dish-editor .slot-edit input.field')
      .evaluateAll((nodes) => nodes.map((n) => n.value).filter((v) => v !== ''));
    check(amounts.length === 0, `${label}: no slot has an amount (${amounts.join(', ')})`);
    check(
      (await stockItems(page)).length === 0,
      `${label}: still nothing written to the stock after Save as dish`,
    );

    // The dish filter's "Without meat and fish" holds here; the control without it offers chicken.
    await load(page, origin, 'cook/now');
    await page.locator('.cooking-row').first().waitFor();
    await page.getByLabel(t.search).fill(t.chicken);
    await row(page, IDS.chicken).waitFor();
    check(
      (await row(page, IDS.chicken).count()) === 1,
      `${label}: control, without the filter chicken is offered`,
    );
    await page.evaluate(() => localStorage.setItem('culina.dishes', '{"meatFree":true}'));
    await load(page, origin, 'cook/now');
    await page.locator('.cooking-row').first().waitFor();
    check(
      (await page.locator('.cooking-filter').innerText()).includes(t.filterOn),
      `${label}: the screen says that "Without meat and fish" is on`,
    );
    await page.getByLabel(t.search).fill(t.chicken);
    check(
      (await row(page, IDS.chicken).count()) === 0 &&
        (await page.locator('.cooking-none').count()) === 1,
      `${label}: with the filter on, no chicken is offered`,
    );
    await layout(page, `${label} filter`);
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
