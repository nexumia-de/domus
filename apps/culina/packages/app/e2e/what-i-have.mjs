// "I have chicken, cauliflower and rice: what can I make?" (issue 228) in a browser, at 360 x 720 in
// English and German and at 1000 x 700, on the shipped dishes and catalogue: the entry stands on Today
// right under the first idea and is the only one of its kind; the screen is "What I have" and speaks
// of no pan; before anything is ticked it offers a few common foods and no list of the catalogue; one
// word and one tap tick a food, after which the field is empty and still has the focus; the first
// dish then uses two of the three; one ticked food shows dishes too; a food of the start is ticked
// with one tap and the others stay; ground beef has one name as a button and as a chip, and "minced
// beef" finds it (issue 251); "Cook with these" leads to "Cooking now" with the same foods, and
// back; nothing is written to the stock. Not proved here: a real phone's keyboard, the ranking and
// the search order themselves (test/pan-dishes.test.ts, test/have-search.test.ts).
import { check, watch } from './harness.mjs';
import { layout, noFieldFocused } from './editor-helpers.mjs';
import { stockItems } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-GB',
    entry: 'I have … what can it become?',
    title: 'What I have',
    cooking: 'Cooking now',
    search: 'Search an ingredient',
    foods: ['chicken', 'cauliflower', 'rice'],
    beef: 'Ground beef',
    pan: /\bpan\b/i,
    uses: /^uses: (.*)$/,
    cookWith: 'Cook with these',
    startOver: 'Start over',
    back: 'Back to What I have',
  },
  de: {
    locale: 'de-DE',
    entry: 'Ich habe … was wird daraus?',
    title: 'Was ich habe',
    cooking: 'Ich koche gerade',
    search: 'Zutat suchen',
    foods: ['huhn', 'blumenkohl', 'reis'],
    beef: 'Rinderhackfleisch',
    pan: /pfanne/i,
    uses: /^nutzt: (.*)$/,
    cookWith: 'Damit kochen',
    startOver: 'Neu anfangen',
    back: 'Zurück zu Was ich habe',
  },
};
const FOODS = ['fdc-group-chicken', 'fdc-169986', 'fdc-group-rice'];
const BEEF = 'fdc-174036';

/** The name on a button, without what only a screen reader is told. */
const nameOn = (button) =>
  button.evaluate((n) =>
    [...n.childNodes]
      .filter((c) => c.nodeType === 3)
      .map((c) => c.data)
      .join('')
      .trim(),
  );

const load = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};
const chipIds = (page) =>
  page.locator('.cooking-pan .cooking-chip').evaluateAll((n) => n.map((c) => c.dataset.id));
const ready = (page) => page.locator('.cooking-results:not([aria-busy]) .become-row').first();

const flow = async (browser, server, lang, width, height) => {
  const t = TEXT[lang];
  const label = `${width}px what I have (${lang})`;
  const context = await browser.newContext({
    viewport: { width, height },
    locale: t.locale,
    serviceWorkers: 'block',
  });
  const problems = watch(context, server.origin);
  const page = await context.newPage();
  await load(page, server.origin, 'cook');
  const entry = page.locator('a.cooking-entry');
  await entry.waitFor();
  await page.locator('.idea-main').waitFor();
  const places = await page.evaluate(() => {
    const top = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1;
    return [top('.idea-main'), top('.cooking-entry'), top('.cook-ideas-list')];
  });
  check(
    (await entry.locator('.cooking-entry-name').innerText()).trim() === t.entry &&
      (await entry.getAttribute('href')) === '#/cook/have' &&
      places[0] >= 0 &&
      places[0] < places[1] &&
      places[1] < places[2] &&
      (await page.locator('main input, main details').count()) === 0,
    `${label}: Today has one entry "${t.entry}", right under the first idea (${places})`,
  );
  await layout(page, `${label} Today`);
  await entry.click();
  await page.locator('.cooking-starter').first().waitFor();
  const main = await page.locator('main').innerText();
  check(
    (await page.getByRole('heading', { level: 1 }).innerText()).trim() === t.title &&
      !t.pan.test(main),
    `${label}: the screen is "${t.title}" and speaks of no pan`,
  );
  const starters = page.locator('.cooking-starter');
  const offered = await starters.count();
  check(
    offered >= 12 &&
      offered <= 16 &&
      (await page.locator('.cooking-row').count()) === 0 &&
      (await noFieldFocused(page)),
    `${label}: nothing ticked, ${offered} common foods, no list of the catalogue, no field focused`,
  );
  await layout(page, `${label} empty`);

  // Three foods: a word and a tap each, without touching the field in between.
  const field = page.getByLabel(t.search);
  await field.click();
  for (const [n, word] of t.foods.entries()) {
    await page.keyboard.type(word);
    const first = page.locator('.cooking-row').first();
    await first.waitFor();
    const id = await first.getAttribute('data-id');
    if (n === 0) await layout(page, `${label} search`);
    await first.click();
    const after = await page.evaluate(() => ({
      focus: document.activeElement?.matches('.cooking-now input[type="search"]') === true,
      value: document.querySelector('.cooking-now input[type="search"]').value,
    }));
    check(
      id === FOODS[n] && after.focus && after.value === '',
      `${label}: "${word}" and a tap on the first row tick it; the field is empty and keeps the focus (${id}, ${JSON.stringify(after)})`,
    );
  }
  check(
    (await chipIds(page)).join() === FOODS.join(),
    `${label}: the three foods are ticked, in the order ticked`,
  );
  await ready(page).waitFor();
  const dishes = await page
    .locator('.become-row')
    .evaluateAll((rows) =>
      rows.map((r) => [...r.querySelectorAll('span')].map((s) => s.textContent ?? '')),
    );
  const used = t.uses.exec(dishes[0]?.[1] ?? '')?.[1]?.split(', ') ?? [];
  check(
    used.length >= 2,
    `${label}: the first dish uses at least two of the three (${JSON.stringify(dishes[0])})`,
  );
  check(
    !t.pan.test(await page.locator('.cooking-pan').innerText()) &&
      (await page.locator('.cooking-stage, .taste-needs, .cooking-pan-order:visible').count()) ===
        0,
    `${label}: no order of adding and no "may still need" before the cook cooks with it`,
  );
  await layout(page, `${label} three foods`);

  await page.getByRole('link', { name: t.cookWith }).click();
  await page.getByRole('heading', { level: 1, name: t.cooking }).waitFor();
  await page.locator('.cooking-pan .cooking-chip').nth(2).waitFor();
  check(
    (await chipIds(page)).sort().join() === [...FOODS].sort().join() &&
      (await page.locator('.cooking-pan-order').isVisible()) &&
      (await page.locator('.taste-needs').count()) === 1,
    `${label}: "${t.cookWith}" opens "${t.cooking}" with the same foods, their order and what may be missing`,
  );
  await page.getByRole('link', { name: t.back }).click();
  await page.getByRole('heading', { level: 1, name: t.title }).waitFor();

  // Start over, then a food of the start: one tap; the others stay to pick from; a dish at once.
  await page.getByRole('button', { name: t.startOver }).click();
  await starters.first().waitFor();
  await starters.first().click();
  await ready(page).waitFor();
  check(
    (await chipIds(page)).join() === FOODS[0] &&
      (await starters.count()) === offered - 1 &&
      (await noFieldFocused(page)),
    `${label}: a tap on a common food ticks it, the others stay, no keyboard opens`,
  );
  // Ground beef (issue 251): one name on the button and the chip, and "minced beef" finds it.
  const beef = page.locator(`.cooking-starter[data-id="${BEEF}"]`);
  const offeredAs = await nameOn(beef);
  await beef.click();
  const chip = page.locator(`.cooking-chip[data-id="${BEEF}"]`);
  await chip.waitFor();
  check(
    offeredAs === t.beef &&
      (await chip.locator('.cooking-chip-name').innerText()).trim() === offeredAs,
    `${label}: the common food "${offeredAs}" keeps its name as a chip`,
  );
  await chip.click();
  await field.fill('minced beef');
  const found = page.locator('.cooking-row').first();
  await found.waitFor();
  const says = await found.innerText();
  check(
    (await found.getAttribute('data-id')) === BEEF &&
      says.includes(t.beef) &&
      says.includes('Minced beef'),
    `${label}: "minced beef" lists it first and says the word (${JSON.stringify(says)})`,
  );
  await layout(page, `${label} minced beef`);
  check((await stockItems(page)).length === 0, `${label}: nothing was written to the stock`);
  check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
  await context.close();
};

export const whatIHave = async (browser, server) => {
  await Promise.all([
    flow(browser, server, 'en', 360, 720),
    flow(browser, server, 'de', 360, 720),
    flow(browser, server, 'en', 1000, 700),
  ]);
};
