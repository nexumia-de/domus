// "Cooking now" in a browser, at 360 x 720 in English and German and with the shipped pairing data:
// nothing focused on opening; a few common foods while the pan is empty; the owner's pan (carrots, mushrooms, onions and
// coconut oil) ticked through the search; what fits grouped by role, each group folding, the fit in
// words on the row, what fits little closed; the switch to one list by fit, kept over a reload;
// the chips in the order they go into the pan; "What it may still need" names nothing sour for it
// and nothing savoury missing (the mushrooms bring it);
// a search for ginger shows its band, reason and stage at once and a tap adds it; the pan survives a
// reload; a chip comes out and Undo puts it back; "Save as dish" opens the dish editor with one
// slot per ingredient; nothing was written to the stock; "Without meat and fish" keeps chicken out
// (with the control without it); an ingredient without data gives no reason; the list
// is paged. What a cook tastes is not judged here, nor a real phone's keyboard.
import { check, watch } from './harness.mjs';
import { noFieldFocused, layout } from './editor-helpers.mjs';
import { holdSlices } from './late-answers.mjs';
import { stockItems } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-GB',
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
    needWords: ['sour', 'salty', 'savoury', 'fresh', 'rich', 'sweet', 'hot', 'crunchy'],
    chicken: 'chicken breast',
    mayo: 'mayonnaise, made with tofu',
    sections: ['Strong fit', 'Good fit', 'Might work', 'Everything else'],
    roles: [
      'Another vegetable',
      'A protein',
      'A spice or aromatic',
      'Something for the sauce',
      'To finish',
      'Something else',
      'Little fit or no data',
    ],
    oneList: 'All in one list, by fit',
    reason: /\bgoes with\b|\bshares flavour with\b/,
    startOver: 'Start over',
    save: 'Save as dish',
    undo: 'Undo',
    none: 'No ingredient has that name.',
    filterOn: 'Without meat and fish is on',
    more: /^Show \d+ more$/,
  },
  de: {
    locale: 'de-DE',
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
    needWords: [
      'sauer',
      'salzig',
      'herzhaft',
      'frisch',
      'reichhaltig',
      'süß',
      'scharf',
      'knusprig',
    ],
    chicken: 'hähnchenbrust',
    mayo: 'mayonnaise, mit tofu',
    sections: ['Passt sehr gut', 'Passt gut', 'Könnte passen', 'Alles andere'],
    roles: [
      'Noch ein Gemüse',
      'Ein Eiweißträger',
      'Ein Gewürz oder Aroma',
      'Etwas für die Soße',
      'Zum Abschluss',
      'Etwas anderes',
      'Passt wenig oder keine Daten',
    ],
    oneList: 'Alles in einer Liste, nach Passung',
    reason: /\bpasst zu\b|\bteilt Aroma mit\b/,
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
/** The groups by role: heading, whether open, the rows seen with their id and band. */
const groupsOf = (page) =>
  page.locator('.cooking-group').evaluateAll((nodes) =>
    nodes.map((n) => ({
      part: n.dataset.part,
      heading: n.querySelector('.fold-name').textContent,
      open: n.open,
      ids: [...n.querySelectorAll('.cooking-row')].map((r) => r.dataset.id),
      bands: [...n.querySelectorAll('.cooking-row')].map((r) => r.dataset.band),
      words: [...n.querySelectorAll('.cooking-row')].map(
        (r) => r.querySelector('.cooking-band')?.textContent ?? '',
      ),
    })),
  );
/** What fits by role, with the owner's pan. */
const byRole = async (page, t, label) => {
  const groups = await groupsOf(page);
  check(
    groups.map((g) => g.heading).join() === t.roles.join() &&
      (await page.locator('.cooking-section-heading').count()) === 0,
    `${label}: what fits is grouped by role (${groups.map((g) => g.heading).join(', ')})`,
  );
  const [little, ...fits] = [groups.at(-1), ...groups.slice(0, -1)];
  check(
    fits.every((g) => g.open && g.ids.length >= 1 && g.ids.length <= 4) && !little.open,
    `${label}: each role is open with at most four rows, what fits little is closed`,
  );
  const order = ['strong', 'some', 'maybe'];
  check(
    fits.every(
      (g) =>
        g.bands.every((b, i) => i === 0 || order.indexOf(b) >= order.indexOf(g.bands[i - 1])) &&
        g.words.every((w, i) => w === t.sections[order.indexOf(g.bands[i])]),
    ) && little.words.every((w) => w === ''),
    `${label}: in each role the strong fits come first, and each row says its fit`,
  );
  const has = (part, id) => groups.find((g) => g.part === part)?.ids.includes(id);
  check(
    has('spice', 'fdc-169230') && has('sauce', 'fdc-174277') && has('finish', 'fdc-169997'),
    `${label}: garlic is a spice, soy sauce is for the sauce, coriander leaves are to finish`,
  );
  await layout(page, `${label} by role`);
  // "Show more" of one group leaves the others; a folded group stays folded when the pan changes.
  const group = (part) => page.locator(`.cooking-group[data-part="${part}"]`);
  await group('vegetable').locator('.cooking-more').click();
  const more = await groupsOf(page);
  check(
    more[0].ids.length > 4 &&
      more.slice(1).every((g, i) => g.ids.length === groups[i + 1].ids.length),
    `${label}: "show more" adds rows to its group only (${more.map((g) => g.ids.length)})`,
  );
  await group('protein').locator('summary').click();
  await group('rest').locator('summary').click();
  await group('rest').locator('.cooking-row').first().waitFor();
  const added = groups.find((g) => g.part === 'spice').ids[0];
  await row(page, added).click();
  await page.locator(`.cooking-chip[data-id="${added}"]`).waitFor();
  const after = Object.fromEntries((await groupsOf(page)).map((g) => [g.part, g.open]));
  check(
    after.protein === false && after.rest === true && after.vegetable === true,
    `${label}: a group folded or opened stays so when the pan changes (${JSON.stringify(after)})`,
  );
  // The switch, with the keyboard: one list by fit, and the focus stays on it, also when "What it can
  // become" of the changed pan is drawn after the press (issue 283; held back until then).
  await page.evaluate(() => (window.heldSlices = []));
  await page.locator(`.cooking-chip[data-id="${added}"]`).click();
  const oneList = page.getByLabel(t.oneList);
  await oneList.focus();
  await page.keyboard.press('Space');
  check(
    (await page.locator('.cooking-group').count()) === 0 &&
      (await oneList.isChecked()) &&
      (await oneList.evaluate((n) => n === document.activeElement)),
    `${label}: "${t.oneList}" shows one list and keeps the focus`,
  );
  const late = await page.locator('.cooking-results[aria-busy]').count();
  await page.evaluate(() => window.releaseSlices());
  await page.locator('.cooking-results:not([aria-busy])').waitFor();
  check(
    late === 1 &&
      (await oneList.isChecked()) &&
      (await oneList.evaluate((n) => n === document.activeElement)),
    `${label}: "${t.oneList}" keeps the focus when the dishes are drawn after the press`,
  );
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
    await context.addInitScript(holdSlices);
    const page = await context.newPage();
    const { origin } = server;

    // The way in is "What I have" (e2e/what-i-have.mjs).
    await load(page, origin, 'cook/now');
    await page.locator('.cooking-pan').waitFor();
    check(
      (await page.getByRole('heading', { level: 1 }).innerText()).trim() === t.title &&
        (await page.locator('.cooking-pan-heading').innerText()).trim() === t.pan,
      `${label}: the screen is "${t.title}" with the pan on top`,
    );
    check(await noFieldFocused(page), `${label}: no text field is focused on opening`);
    check(
      (await chips(page).count()) === 0 &&
        (await page.locator('.cooking-section-heading').count()) === 0 &&
        (await page.locator('.cooking-row').count()) === 0 &&
        (await page.locator('.cooking-starter').count()) >= 12,
      `${label}: an empty pan offers a few common foods, not the catalogue`,
    );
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
    const needs = page.locator('.cooking-now details.taste-needs');
    const summary = needs.locator('summary');
    await page.waitForFunction((words) => {
      const text = document.querySelector('.cooking-now .taste-needs .fold-choices')?.textContent;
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
    await byRole(page, t, label);
    const headings = (await page.locator('.cooking-section-heading').allInnerTexts()).map((h) =>
      h.trim(),
    );
    check(
      headings.length >= 3 &&
        headings.every((h) => t.sections.includes(h)) &&
        headings[0] === t.sections[0],
      `${label}: the one list stands in sections that lead with the strong fit (${headings.join(', ')})`,
    );
    const first = (await page.locator('.cooking-row').first().innerText()).replace(/\s+/g, ' ');
    check(
      t.reason.test(first),
      `${label}: the first row names what in the pan it goes with (${first})`,
    );
    // The pan of the owner, as a cook would say: ginger, garlic, soy sauce, chili, coconut milk and
    // a herb or a lemon or lime are good fits; milk and oranges, which only share flavour compounds, are not.
    const fitting = await page.evaluate(() =>
      [...document.querySelectorAll('.cooking-row')]
        .filter((n) => ['strong', 'some'].includes(n.dataset.band))
        .map((n) => n.dataset.id),
    );
    const maybe = await page.evaluate(() =>
      [...document.querySelectorAll('.cooking-row[data-band="maybe"]')].map((n) => n.dataset.id),
    );
    check(
      // Ginger was among the shown rows; with the affinity lists that name no group and its member
      // it is the ninth strong fit and behind "more" (changed on purpose; the search below finds it).
      ['fdc-169230', 'fdc-174277', 'fdc-group-peppers-hot-chili', 'fdc-170172'].every((id) =>
        fitting.includes(id),
      ) &&
        !fitting.includes('fdc-group-milk') &&
        !fitting.includes('fdc-group-oranges') &&
        (fitting.includes('fdc-169997') || fitting.includes('fdc-170416')) &&
        (fitting.includes('fdc-167747') || fitting.includes('fdc-168156')) &&
        !maybe.length === false,
      `${label}: garlic, soy sauce, chili, coconut milk, a herb and lime or lemon fit; milk and oranges do not (${fitting.length} shown, ${maybe.length} might work)`,
    );
    check(
      (await row(page, IDS.carrots).count()) === 0 && (await row(page, IDS.onions).count()) === 0,
      `${label}: what is in the pan is not offered again`,
    );
    check(
      (await page.locator('.cooking-grouped').count()) === 1,
      `${label}: the list says that foods the data does not tell apart are listed once`,
    );
    const perSection = await page.evaluate(() =>
      [...document.querySelectorAll('.cooking-list')].map((l) => l.children.length),
    );
    check(
      perSection.every((n) => n <= 8) &&
        (await page.locator('.cooking-more').count()) >= 1 &&
        t.more.test((await page.locator('.cooking-more').first().innerText()).trim()),
      `${label}: each section shows at most eight rows with a "show more" (${perSection})`,
    );
    const shownBefore = await page.locator('.cooking-row').count();
    await page.locator('.cooking-more').first().click();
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
      t.reason.test(ginger) && ginger.includes(t.gingerStage),
      `${label}: ginger shows its reason and when it goes in at once (${ginger})`,
    );
    await layout(page, `${label} search`);
    await row(page, IDS.ginger).click();
    await page.locator(`.cooking-chip[data-id="${IDS.ginger}"]`).waitFor();
    check(
      (await page.getByLabel(t.search).inputValue()) === '',
      `${label}: the tap empties the search`,
    );
    check(
      (await row(page, IDS.ginger).count()) === 0 && (await chips(page).count()) === 5,
      `${label}: a tap on the row puts ginger in the pan`,
    );
    const fit = page.locator('.cooking-row').first();
    const fitId = await fit.getAttribute('data-id');
    await fit.click();
    await page.locator(`.cooking-chip[data-id="${fitId}"]`).waitFor();
    check(await noFieldFocused(page), `${label}: a tap on a fit does not open the keyboard`);
    await page.locator(`.cooking-chip[data-id="${fitId}"]`).click();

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
      (await page.getByLabel(t.oneList).isChecked()) &&
        (await page.locator('.cooking-section-heading').count()) >= 3,
      `${label}: a reload keeps the one list`,
    );
    await page.getByLabel(t.oneList).uncheck();
    check(
      (await page.locator('.cooking-group').count()) >= 5 &&
        (await page.locator('.cooking-section-heading').count()) === 0,
      `${label}: the switch off groups by role again`,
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
      (await chips(page).count()) === 0 &&
        (await page.locator('.cooking-section-heading, .cooking-group').count()) === 0,
      `${label}: Start over empties the pan`,
    );
    check(
      (await page.locator('.cooking-row').count()) === 0 &&
        (await page.locator('.cooking-starter').count()) >= 12,
      `${label}: after Start over the common foods are offered, as on opening`,
    );
    await waitSaved(page, 0);
    await page.locator('.fr-toast-action').click();
    check((await chips(page).count()) === 5, `${label}: Undo brings the pan back`);
    await waitSaved(page, 5);

    // What a search finds is one list; an ingredient neither table can speak for says no reason.
    await page.getByLabel(t.search).fill(t.mayo);
    await row(page, IDS.mayo).waitFor();
    check(
      (await row(page, IDS.mayo).getAttribute('data-band')) === 'none' &&
        !t.reason.test(await row(page, IDS.mayo).innerText()) &&
        (await page.locator('.cooking-section-heading, .cooking-group').count()) === 0,
      `${label}: a search is one list without groups; an ingredient without data gives no reason`,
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
    await page.locator('.cooking-chip').first().waitFor();
    await page.getByLabel(t.search).fill(t.chicken);
    await row(page, IDS.chicken).waitFor();
    check(
      (await row(page, IDS.chicken).count()) === 1,
      `${label}: control, without the filter chicken is offered`,
    );
    await page.evaluate(() => localStorage.setItem('culina.dishes', '{"meatFree":true}'));
    await load(page, origin, 'cook/now');
    await page.locator('.cooking-filter').waitFor();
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
