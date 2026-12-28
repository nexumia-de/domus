// Writes the documentation screenshots to docs/screenshots/ (scale 2): `npm run screenshots -w @culina/app`;
// `npm run screenshots -w @culina/app -- <text>` writes only the files whose name contains the text.
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { store as storeCookFixture } from './cook-fixture.mjs';
import { content as classicsContent, PAN } from './classics-fixture.mjs';
import { buildApp, distDir, launch, startCooking } from './harness.mjs';
import { rowNamed, shownName } from './catalogue-helpers.mjs';
import { seed } from './seed.mjs';
import { serve } from './serve.mjs';
import { DAYS as VARIETY_DAYS, NOW as VARIETY_NOW } from './variety.mjs';
import { ANSWER as AI_ANSWER, paste } from './ai-import-flow.mjs';

const out = fileURLToPath(new URL('../../../docs/screenshots/', import.meta.url));
// A card with a calculation entered and the comparison open (the longest card: four roles and a range).
const CARD = 'ratios/bread-dough-bakers-percent';
const filled = async (page) => {
  await page.locator('.calc input.field').fill('500');
  await page.getByText('Compare my amounts').click();
  await page.getByLabel('flour (g)').fill('500');
  await page.getByLabel('water (g)').fill('310');
  await page.getByLabel('salt (g)').fill('8');
};
const SAUCE = 'components/example-pan-sauce';
const SHIPPED = 'components/oeufs-a-la-neige.snow-eggs';
const shippedListed = (page) => page.locator('.notebook-row-shipped').first().waitFor();
const ownListed = (page) => page.locator('.notebook-row-own').first().waitFor();
// My dishes with favourites: two shipped dishes and an own one; on the desktop one of them is open.
const starredListed = async (page) => {
  await ownListed(page);
  const own = (await page.locator('.notebook-row-own').first().getAttribute('href'))
    .split('/')
    .pop();
  for (const [origin, dish] of [
    ['shipped', 'souffle-parmesan'],
    ['shipped', 'tacos'],
    ['own', own],
  ])
    await page.evaluate(async (r) => (await globalThis.__culinaStore).store.put('favourites', r), {
      id: `favourite-${origin}-${dish}`,
      origin,
      dish,
    });
  await page.reload();
  await page.locator('.notebook-row-shipped').first().waitFor();
};
const starredOpen = async (page) => {
  await starredListed(page);
  await page.locator('.notebook-row-shipped').first().click();
  await page.locator('.classic-card h2').first().waitFor();
};
const editorReady = (page) => page.getByLabel('Name', { exact: true }).waitFor();
const picking = async (page) => {
  await editorReady(page);
  await page.getByRole('button', { name: 'Add an ingredient' }).click();
  await page.getByLabel('Search your notebook').fill('Fl');
};
const DOUGH = 'components/example-flat-dough/edit';
const PLATE = 'dishes/example-vegetable-plate/edit';
const HISTORY = 'components/example-herb-oil/history';
const OLD = 'components/example-herb-oil';
const historyReady = (page) => page.locator('.history-entry').first().waitFor();
const oldReady = (page) => page.locator('.older-version').waitFor();
// An export file with one record that differs from the example data and one that may be here already.
const EXPORT_FILE = JSON.stringify({
  format: 'culina-export',
  formatVersion: 1,
  exportedAt: '2026-11-18T08:00:00Z',
  ingredients: [
    { id: 'flour', name: 'Strong flour' },
    { id: 'u-00000000-0000-4000-8000-000000000077', name: 'Rye flour' },
  ],
});
const COOK_FILE = `---
title: Imported sauce
yield: 400%g
---

Mix @flour{200%g} and @butter{1/2%cup} in a #pot{}.

Add @saffron{1%pinch}, @salt and @flour{1%tbsp}.

> Taste before serving.
`;
const importing = (name, content, ready) => async (page) => {
  await page
    .locator('input[type=file]')
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(content) });
  await page.getByText(ready, { exact: true }).waitFor();
};
const IMPORT_JSON = importing('export.json', EXPORT_FILE, 'Records that differ');
const IMPORT_COOK = importing('sauce.cook', COOK_FILE, 'Complete the recipe');
// A file with sections: it becomes a dish of one component per section (issue 41).
const SECTIONS_FILE = `---
title: Pasta with tomato sauce
servings: 2
---

Bring salted water to the boil.

= Pasta

Cook @pasta{200%g} in @water{2%l} with @salt{10%g}.

= Sauce

Soften @onion{1} in @butter{20%g}, add @tomatoes{400%g} and simmer.

= Serving

Toss the pasta in the sauce.
`;
const IMPORT_SECTIONS = importing('pasta.cook', SECTIONS_FILE, 'Complete the recipe');
// A pasted AI answer of two recipes with a guessed amount (issue 40).
const IMPORT_AI = async (page) => {
  await paste(page, JSON.stringify(AI_ANSWER, null, 2));
  await page.getByText('Recipes in the answer', { exact: true }).waitFor();
};
// Stock: items written through the store's test hook, then the page is read again.
const STOCK_NOW = '&e2e-store&e2e-now=2026-11-18T08:00:00Z';
const stockItems = [
  {
    id: 'u-s1',
    ref: { kind: 'ingredient', id: 'onion' },
    amount: { value: 500, unit: 'g' },
    state: 'raw',
    preparedOn: '2026-11-17',
    useBy: '2026-11-20',
  },
  { id: 'u-s2', ref: { kind: 'ingredient', id: 'carrot' }, always: true },
  { id: 'u-s3', ref: { kind: 'ingredient', id: 'salt' }, always: true },
  {
    id: 'u-s4',
    ref: { kind: 'ingredient', id: 'butter' },
    amount: { value: 250, unit: 'g' },
    useBy: '2026-11-17',
  },
  {
    id: 'u-s5',
    ref: { kind: 'component', id: 'example-vegetable-stock' },
    amount: { value: 400, unit: 'g' },
    state: 'prepared',
    preparedOn: '2026-11-16',
    useBy: '2026-11-19',
  },
  { id: 'u-s6', ref: { kind: 'ingredient', id: 'flour' } },
];
const stocked = async (page) => {
  // Stock is the shared collection of a space: written through the stock test hook.
  // An `id` is not written: the hook keeps only the item's detail.
  await page.evaluate((items) => globalThis.__culinaStock.add(items), stockItems);
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
};
// The same, with salt gone: out of the stock as a staple, and an open entry for it on the list.
const stockedGone = async (page) => {
  await stocked(page);
  await page.evaluate(async () => {
    await globalThis.__culinaStock.put({
      salt: { present: false, always: true, goneAt: '2026-11-17T09:00:00.000Z' },
    });
    await globalThis.__culinaStock.putList({
      'u-l1': {
        name: 'Salt',
        ingredientId: 'salt',
        categoryId: 'seasoning',
        priority: 'soon',
        addedAt: '2026-11-17T09:00:00.000Z',
        origins: [{ kind: 'staple' }],
      },
    });
  });
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.locator('.stock-staple-chip.is-gone').waitFor();
};
// Cook and the finder: the fixture notebook and stock of e2e/cook.mjs, written through the store's
// test hook.
const cooked = async (page) => {
  await storeCookFixture(page);
  await page.reload();
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.locator('.cook-screen').waitFor();
};
// "Only with what I have" is in the sheet behind Filter (issue 102); the sheet is closed again, so
// the shot shows the list with the choice as a chip.
const haveOn = async (page) => {
  await cooked(page);
  await page.locator('.dish-filter-open').click();
  await page.getByLabel('Only with what I have').check();
  await page.locator('.filter-sheet-show').click();
};
// The sheet open over Cook's list, with a course chosen.
const filterOpen = async (page) => {
  await cooked(page);
  await page.locator('.dish-filter-open').click();
  await page.getByLabel('Course', { exact: true }).selectOption({ index: 1 });
};
// Cook with today's ideas (docs/behaviour.md, Today's ideas): the cheese soufflé a favourite cooked six weeks
// before the clock (15 May 2026), an own asparagus dish, as e2e/cook-ideas.mjs sets them.
const IDEAS_NOW = '&e2e-store&e2e-now=2026-05-15T10:00:00Z';
const withIdeas = async (page) => {
  const put = (kind, record) =>
    page.evaluate(
      async ([k, r]) => (await globalThis.__culinaStore).store.put(k, r),
      [kind, record],
    );
  await put('ingredients', {
    id: 'e2e-green-asparagus',
    name: 'Green asparagus',
    names: { de: { name: 'Grüner Spargel', source: 'e2e' } },
    parentId: 'fdc-168389',
  });
  await put('dishes', {
    id: 'e2e-asparagus',
    name: 'Asparagus with butter',
    portions: 2,
    version: { family: 'e2e-asparagus', date: '2026-05-01' },
    slots: [
      {
        key: 's1',
        role: 'main',
        ref: { kind: 'ingredient', id: 'e2e-green-asparagus' },
        amount: { value: 500, unit: 'g' },
      },
    ],
  });
  await put('favourites', {
    id: 'favourite-shipped-souffle-parmesan',
    origin: 'shipped',
    dish: 'souffle-parmesan',
  });
  await put('cooked', {
    id: 'cooked-shipped-souffle-parmesan',
    origin: 'shipped',
    dish: 'souffle-parmesan',
    date: '2026-04-01',
  });
  await page.reload();
  await page.locator('.cook-ideas[data-drawn="true"]').waitFor({ state: 'attached' });
};
// The question of "Erase everything on this device", with the erase drawn in --danger (D5).
const erasing = async (page) => {
  await page.getByRole('button', { name: 'Erase everything on this device' }).click();
  await page.locator('.erase-what').waitFor();
  await page.locator('.erase-ask').evaluate((n) => n.scrollIntoView({ block: 'center' }));
};
const LATER = `&e2e-now=${new Date(Date.now() + 40 * 86_400_000).toISOString()}`;
// [file, width, height, colour scheme, route, steps after load, whole page, with example data, extra query]
const shots = [
  ['ratios-360x720-light.png', 360, 720, 'light', 'ratios'],
  ['ratios-360x720-dark.png', 360, 720, 'dark', 'ratios'],
  ['settings-360x720-light.png', 360, 720, 'light', 'settings', undefined, true],
  ['settings-1000x700-light.png', 1000, 700, 'light', 'settings', undefined, true],
  ['settings-erase-360x720-light.png', 360, 720, 'light', 'settings', erasing, false, true],
  ['settings-erase-360x720-dark.png', 360, 720, 'dark', 'settings', erasing, false, true],
  ['import-merge-360x720-light.png', 360, 720, 'light', 'settings/import', IMPORT_JSON, true, true],
  [
    'import-merge-1000x700-light.png',
    1000,
    700,
    'light',
    'settings/import',
    IMPORT_JSON,
    true,
    true,
  ],
  [
    'import-cooklang-360x720-light.png',
    360,
    720,
    'light',
    'settings/import',
    IMPORT_COOK,
    true,
    true,
  ],
  [
    'import-cooklang-360x720-dark.png',
    360,
    720,
    'dark',
    'settings/import',
    IMPORT_COOK,
    true,
    true,
  ],
  [
    'import-cooklang-1000x700-light.png',
    1000,
    700,
    'light',
    'settings/import',
    IMPORT_COOK,
    true,
    true,
  ],
  [
    'import-cooklang-sections-360x720-light.png',
    360,
    720,
    'light',
    'settings/import',
    IMPORT_SECTIONS,
    true,
    true,
  ],
  [
    'import-cooklang-sections-1000x700-light.png',
    1000,
    700,
    'light',
    'settings/import',
    IMPORT_SECTIONS,
    true,
    true,
  ],
  ['import-ai-360x720-light.png', 360, 720, 'light', 'settings/import', IMPORT_AI, true, true],
  ['import-ai-1000x700-light.png', 1000, 700, 'light', 'settings/import', IMPORT_AI, true, true],
  ['backup-banner-360x720-light.png', 360, 720, 'light', 'ratios', undefined, false, true, LATER],
  ['ratios-1000x700-light.png', 1000, 700, 'light', 'ratios'],
  ['ratio-list-360x720-light.png', 360, 720, 'light', 'ratios'],
  ['ratio-card-360x720-light.png', 360, 720, 'light', CARD, filled, true],
  ['ratio-card-360x720-dark.png', 360, 720, 'dark', CARD, filled, true],
  ['ratio-card-1000x700-light.png', 1000, 700, 'light', CARD, filled, true],
  ['component-360x720-light.png', 360, 720, 'light', SAUCE, undefined, false, true],
  // The list with the shipped components (the real shipped content) and one of them, read-only.
  [
    'components-list-360x720-light.png',
    360,
    720,
    'light',
    'components',
    shippedListed,
    false,
    true,
  ],
  [
    'components-list-1000x700-light.png',
    1000,
    700,
    'light',
    'components',
    shippedListed,
    false,
    true,
  ],
  // The Notebook's Dishes: the own dishes in one plain list.
  [
    'mine-favourites-360x720-light.png',
    360,
    720,
    'light',
    'dishes',
    starredListed,
    false,
    true,
    '&e2e-store',
  ],
  [
    'mine-favourites-360x720-dark.png',
    360,
    720,
    'dark',
    'dishes',
    starredListed,
    false,
    true,
    '&e2e-store',
  ],
  [
    'mine-favourites-1280x820-light.png',
    1280,
    820,
    'light',
    'dishes',
    starredOpen,
    false,
    true,
    '&e2e-store',
  ],
  [
    'mine-favourites-1280x820-dark.png',
    1280,
    820,
    'dark',
    'dishes',
    starredOpen,
    false,
    true,
    '&e2e-store',
  ],
  ['dishes-list-360x720-light.png', 360, 720, 'light', 'dishes', ownListed, false, true],
  ['dishes-list-1000x700-light.png', 1000, 700, 'light', 'dishes', ownListed, false, true],
  ['component-shipped-360x720-light.png', 360, 720, 'light', SHIPPED, undefined, true, true],
  ['component-shipped-1000x700-light.png', 1000, 700, 'light', SHIPPED, undefined, false, true],
  [
    'dish-360x720-light.png',
    360,
    720,
    'light',
    'dishes/example-vegetable-plate',
    undefined,
    false,
    true,
  ],
  [
    'dish-360x720-dark.png',
    360,
    720,
    'dark',
    'dishes/example-vegetable-plate',
    undefined,
    false,
    true,
  ],
  [
    'dish-1000x700-light.png',
    1000,
    700,
    'light',
    'dishes/example-flat-dough-with-sauce',
    undefined,
    false,
    true,
  ],
  ['editor-component-360x720-light.png', 360, 720, 'light', DOUGH, editorReady, true, true],
  ['editor-component-360x720-dark.png', 360, 720, 'dark', DOUGH, editorReady, true, true],
  ['editor-component-1000x700-light.png', 1000, 700, 'light', DOUGH, editorReady, true, true],
  ['editor-picker-360x720-light.png', 360, 720, 'light', 'components/new', picking, false, true],
  ['editor-dish-360x720-light.png', 360, 720, 'light', PLATE, editorReady, true, true],
  ['editor-dish-1000x700-light.png', 1000, 700, 'light', PLATE, editorReady, true, true],
  ['history-360x720-light.png', 360, 720, 'light', HISTORY, historyReady, true, true],
  ['history-360x720-dark.png', 360, 720, 'dark', HISTORY, historyReady, true, true],
  ['history-1000x700-light.png', 1000, 700, 'light', HISTORY, historyReady, true, true],
  ['version-old-360x720-light.png', 360, 720, 'light', OLD, oldReady, false, true],
  ['version-old-1000x700-light.png', 1000, 700, 'light', OLD, oldReady, false, true],
  ['stock-360x720-light.png', 360, 720, 'light', 'stock', stocked, true, true, STOCK_NOW],
  ['stock-360x720-dark.png', 360, 720, 'dark', 'stock', stocked, true, true, STOCK_NOW],
  ['stock-1000x700-light.png', 1000, 700, 'light', 'stock', stocked, true, true, STOCK_NOW],
  ['stock-gone-360x720-light.png', 360, 720, 'light', 'stock', stockedGone, true, true, STOCK_NOW],
  ['stock-gone-360x720-dark.png', 360, 720, 'dark', 'stock', stockedGone, true, true, STOCK_NOW],
  ['stock-add-360x720-light.png', 360, 720, 'light', 'stock/add', stocked, false, true, STOCK_NOW],
  [
    'stock-add-1000x700-light.png',
    1000,
    700,
    'light',
    'stock/add',
    stocked,
    false,
    true,
    STOCK_NOW,
  ],
  [
    'stock-item-360x720-light.png',
    360,
    720,
    'light',
    'stock/u-s1/edit',
    stocked,
    true,
    true,
    STOCK_NOW,
  ],
  [
    'stock-item-1000x700-light.png',
    1000,
    700,
    'light',
    'stock/u-s1/edit',
    stocked,
    true,
    true,
    STOCK_NOW,
  ],
  ['cook-ideas-360x720-light.png', 360, 720, 'light', 'cook', withIdeas, false, false, IDEAS_NOW],
  ['cook-ideas-360x720-dark.png', 360, 720, 'dark', 'cook', withIdeas, false, false, IDEAS_NOW],
  [
    'cook-ideas-de-360x720-light.png',
    360,
    720,
    'light',
    'cook',
    withIdeas,
    false,
    false,
    IDEAS_NOW,
    'de-DE',
  ],
  ['cook-ideas-1000x700-light.png', 1000, 700, 'light', 'cook', withIdeas, false, false, IDEAS_NOW],
  ['cook-360x720-light.png', 360, 720, 'light', 'browse', cooked, true, false, STOCK_NOW],
  ['cook-360x720-dark.png', 360, 720, 'dark', 'browse', cooked, true, false, STOCK_NOW],
  ['cook-1000x700-light.png', 1000, 700, 'light', 'browse', cooked, true, false, STOCK_NOW],
  [
    'cook-use-up-360x720-light.png',
    360,
    720,
    'light',
    'cook/use-up',
    cooked,
    true,
    false,
    STOCK_NOW,
  ],
  [
    'cook-use-up-1000x700-light.png',
    1000,
    700,
    'light',
    'cook/use-up',
    cooked,
    true,
    false,
    STOCK_NOW,
  ],
  // Cook with "Only with what I have" on (docs/decisions/cook-screen.md).
  ['cook-have-360x720-light.png', 360, 720, 'light', 'browse', haveOn, true, false, STOCK_NOW],
  [
    'cook-filter-360x720-light.png',
    360,
    720,
    'light',
    'browse',
    filterOpen,
    false,
    false,
    STOCK_NOW,
  ],
  ['cook-filter-360x720-dark.png', 360, 720, 'dark', 'browse', filterOpen, false, false, STOCK_NOW],
  [
    'cook-filter-1000x700-light.png',
    1000,
    700,
    'light',
    'browse',
    filterOpen,
    false,
    false,
    STOCK_NOW,
  ],
  [
    'cook-ingredient-360x720-light.png',
    360,
    720,
    'light',
    'cook/cook-leek/with',
    cooked,
    true,
    false,
    STOCK_NOW,
  ],
];
// The classics: the fictional example dishes of e2e/classics-fixture.mjs, handed to the page.
const CLASSICS_QUERY = '&e2e-store&e2e-content';
const started = (page) => startCooking(page);
const noteOpen = async (page) => {
  await startCooking(page);
  await page.locator('.cook-learn > summary').click();
  await page.locator('.technique-more summary').click();
};
const insteadOpen = (page) =>
  page.getByRole('button', { name: `Instead of ${shownName(rowNamed('Butter, salted'))}` }).click();
const secondStep = async (page) => {
  await startCooking(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await page.locator('.handling-note summary').click();
};
const toEnd = async (page) => {
  await startCooking(page);
  const next = page.locator('.cook-next');
  for (let i = 0; i < 40 && (await next.isVisible()); i += 1) await next.click();
  await page.locator('.learning-end').waitFor();
};
const cooking = `classic/${PAN.id}/cook`;
// A real dish with a time (gratin dauphinois, step 8 bakes): the timer, the bar and the rescue sheet.
const timerStep = async (page) => {
  await startCooking(page);
  for (let i = 0; i < 7; i += 1) await page.locator('.cook-next').click();
  await page.locator('.cook-timer-start').click();
  await page.locator('.cook-timer-clock').waitFor();
};
const timerBar = async (page) => {
  await timerStep(page);
  await page.locator('.cook-next').click();
  await page.locator('.cook-timer-chip').waitFor();
};
const rescueOpen = async (page) => {
  await startCooking(page);
  await page.locator('.cook-rescue-open').click();
  await page.locator('.cook-rescue-case summary').first().click();
};
const timerShots = [
  ['cook-timer-360x720-light.png', 360, 720, 'light', 'classic/gratin-dauphinois/cook', timerStep],
  [
    'cook-timer-bar-360x720-light.png',
    360,
    720,
    'light',
    'classic/gratin-dauphinois/cook',
    timerBar,
  ],
  [
    'cook-rescue-360x720-light.png',
    360,
    720,
    'light',
    'classic/gratin-dauphinois/cook',
    rescueOpen,
  ],
  ['cook-rescue-360x720-dark.png', 360, 720, 'dark', 'classic/gratin-dauphinois/cook', rescueOpen],
].map((shot) => [...shot.slice(0, 5), shot[5], true]);
const classicShots = [
  // Cook, the one list of every dish, on the fictional dishes (#/start went: cook-screen.md).
  ['classics-cook-360x720-light.png', 360, 720, 'light', 'browse', undefined, true],
  ['classics-cook-360x720-dark.png', 360, 720, 'dark', 'browse', undefined, true],
  ['classics-cook-1000x700-light.png', 1000, 700, 'light', 'browse', undefined, true],
  ['classics-country-360x720-light.png', 360, 720, 'light', 'classics/de', undefined, true],
  ['classics-dish-360x720-light.png', 360, 720, 'light', `classic/${PAN.id}`, undefined, true],
  // The dish's first screen: "Cook step by step" in its bar above the navigation (issue 102).
  ['classics-dish-first-360x720-light.png', 360, 720, 'light', `classic/${PAN.id}`, undefined],
  ['classics-dish-first-360x720-dark.png', 360, 720, 'dark', `classic/${PAN.id}`, undefined],
  ['classics-dish-1000x700-light.png', 1000, 700, 'light', `classic/${PAN.id}`, undefined],
  ['cook-ready-360x720-light.png', 360, 720, 'light', cooking, undefined, true],
  ['cook-ready-360x720-dark.png', 360, 720, 'dark', cooking, undefined, true],
  ['classics-step-360x720-light.png', 360, 720, 'light', cooking, started, true],
  ['classics-step-360x720-dark.png', 360, 720, 'dark', cooking, noteOpen, true],
  ['classics-step-1000x700-light.png', 1000, 700, 'light', cooking, started, true],
  ['learning-end-360x720-light.png', 360, 720, 'light', cooking, toEnd, true],
  ['classics-handling-360x720-light.png', 360, 720, 'light', cooking, secondStep, true],
  ['classics-instead-360x720-light.png', 360, 720, 'light', `classic/${PAN.id}`, insteadOpen, true],
  ['classics-instead-1000x700-dark.png', 1000, 700, 'dark', `classic/${PAN.id}`, insteadOpen, true],
].map((shot) => [...shot.slice(0, 5), shot[5], shot[6], false, CLASSICS_QUERY]);

shots.push(...classicShots, ...timerShots);

// The technique pages (issue 72) over the shipped content: searing is practised by five dishes.
shots.push(
  ['technique-page-360x720-light.png', 360, 720, 'light', 'techniques/sear', undefined, true],
  ['technique-page-360x720-dark.png', 360, 720, 'dark', 'techniques/sear', undefined, true],
  [
    'technique-page-de-360x720-light.png',
    360,
    720,
    'light',
    'techniques/sear',
    undefined,
    true,
    false,
    undefined,
    'de-DE',
  ],
  ['technique-list-360x720-light.png', 360, 720, 'light', 'techniques', undefined, true],
  ['technique-list-360x720-dark.png', 360, 720, 'dark', 'techniques', undefined, true],
  [
    'technique-list-de-360x720-light.png',
    360,
    720,
    'light',
    'techniques',
    undefined,
    true,
    false,
    undefined,
    'de-DE',
  ],
  ['technique-page-1000x700-light.png', 1000, 700, 'light', 'techniques/sear', undefined, true],
);

// A framework (issue 68) over the shipped content: the grain salad's ingredients and its choices,
// with bulgur chosen.
const grainSaladChosen = async (page) => {
  await page.locator('.filling-choice select').first().selectOption('starch-fdc-170688');
  await page
    .locator('.recipe-block h2')
    .first()
    .evaluate((h) => h.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => globalThis.scrollBy(0, -70));
};
const GRAIN_SALAD = 'classic/grain-salad';
const grainSaladChoices = async (page) => {
  await page.locator('.filling-choice select').first().selectOption('starch-fdc-170688');
  await page.locator('.filling-choices h2').evaluate((h) => h.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => globalThis.scrollBy(0, -70));
};
shots.push(
  ['framework-360x720-light.png', 360, 720, 'light', GRAIN_SALAD, grainSaladChosen, false],
  ['framework-choice-360x720-light.png', 360, 720, 'light', GRAIN_SALAD, grainSaladChoices, false],
  ['framework-360x720-dark.png', 360, 720, 'dark', GRAIN_SALAD, grainSaladChosen, false],
  [
    'framework-de-360x720-light.png',
    360,
    720,
    'light',
    GRAIN_SALAD,
    grainSaladChosen,
    false,
    false,
    undefined,
    'de-DE',
  ],
  ['framework-1000x700-light.png', 1000, 700, 'light', GRAIN_SALAD, grainSaladChosen, false],
);

// The parts of a frame named once (issue 142): the end of the burrito's ingredients, with the
// optional salsa marked in its heading and no "For the dish" under it.
const lastPart = async (page) => {
  await page
    .locator('.recipe-block:not(.method-block) h3')
    .last()
    .evaluate((h) => h.scrollIntoView({ block: 'center' }));
};
shots.push(
  ['dish-parts-360x720-light.png', 360, 720, 'light', 'classic/burrito', lastPart, false],
  ['dish-parts-360x720-dark.png', 360, 720, 'dark', 'classic/burrito', lastPart, false],
);

// What a framework says (issue 71): a combination tapped and why each part is there; then the
// last step "Taste and adjust" and a question opened.
const frameCombination = async (page) => {
  await page.locator('.frame-combination').first().click();
  await page.locator('.frame-combination[aria-pressed="true"]').waitFor();
  await page.locator('.filling-choices h2').evaluate((h) => h.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => globalThis.scrollBy(0, -70));
};
const frameQuestions = async (page) => {
  await page.locator('.frame-question summary').first().click();
  await page
    .locator('.method-block h3')
    .last()
    .evaluate((h) => h.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => globalThis.scrollBy(0, -70));
};
shots.push(
  ['frame-texts-360x720-light.png', 360, 720, 'light', GRAIN_SALAD, frameCombination, false],
  ['frame-texts-360x720-dark.png', 360, 720, 'dark', GRAIN_SALAD, frameCombination, false],
  [
    'frame-texts-de-360x720-light.png',
    360,
    720,
    'light',
    GRAIN_SALAD,
    frameCombination,
    false,
    false,
    undefined,
    'de-DE',
  ],
  ['frame-questions-360x720-light.png', 360, 720, 'light', GRAIN_SALAD, frameQuestions, false],
  [
    'frame-questions-de-360x720-light.png',
    360,
    720,
    'light',
    GRAIN_SALAD,
    frameQuestions,
    false,
    false,
    undefined,
    'de-DE',
  ],
  ['frame-texts-1000x700-light.png', 1000, 700, 'light', GRAIN_SALAD, frameCombination, false],
);

// "Goes with" in the dish editor with tomatoes in the draft: the offers with when to add them. In
// German also the save bar at 360 px, Save and Discard changes side by side in whole words (issue 105).
const goesWithIn = (addSlot, search, term) => async (page) => {
  await editorReady(page);
  await page.getByRole('button', { name: addSlot }).click();
  await page.getByLabel(search).fill(term);
  await page.locator('.picker-catalogue .picker-choice').first().click();
  await page.locator('.pairing-proven button.pairing-add').first().waitFor();
  await page.locator('.pairing-suggest h2').evaluate((h) => h.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => globalThis.scrollBy(0, -70));
};
const goesWith = goesWithIn('Add an ingredient or component', 'Search your notebook', 'tomatoes');
const goesWithDe = goesWithIn('Zutat oder Komponente hinzufügen', 'Im Notizbuch suchen', 'tomaten');
shots.push(
  ['editor-goes-with-360x720-light.png', 360, 720, 'light', 'dishes/new', goesWith, false, false],
  ['editor-goes-with-360x720-dark.png', 360, 720, 'dark', 'dishes/new', goesWith, false, false],
  ['editor-goes-with-1000x700-light.png', 1000, 700, 'light', 'dishes/new', goesWith, false, false],
  ...['light', 'dark'].map((theme) => [
    `editor-goes-with-de-360x720-${theme}.png`,
    360,
    720,
    theme,
    'dishes/new',
    goesWithDe,
    false,
    false,
    undefined,
    'de-DE',
  ]),
);

// "What it may still need" in the dish editor with the owner's pan in the draft: carrots, mushrooms,
// onions and coconut oil.
const whatItNeeds = async (page) => {
  await editorReady(page);
  for (const term of ['carrots', 'mushrooms', 'onions', 'oil, coconut']) {
    await page.getByRole('button', { name: 'Add an ingredient or component' }).click();
    await page.getByLabel('Search your notebook').fill(term);
    await page.locator('.picker-choice').first().click();
    await page.locator('.picker').waitFor({ state: 'detached' });
  }
  await page.locator('.taste-need').first().waitFor();
  await page.locator('.taste-needs h2').evaluate((h) => h.scrollIntoView({ block: 'start' }));
  await page.evaluate(() => globalThis.scrollBy(0, -70));
};
shots.push(
  [
    'editor-what-it-needs-360x720-light.png',
    360,
    720,
    'light',
    'dishes/new',
    whatItNeeds,
    false,
    false,
  ],
  [
    'editor-what-it-needs-360x720-dark.png',
    360,
    720,
    'dark',
    'dishes/new',
    whatItNeeds,
    false,
    false,
  ],
  [
    'editor-what-it-needs-1000x700-light.png',
    1000,
    700,
    'light',
    'dishes/new',
    whatItNeeds,
    false,
    false,
  ],
);

// "Cooking now" with the owner's pan (carrots, mushrooms, onions, coconut oil), ticked through its
// search as e2e/cooking-now.mjs does; `list` scrolls to the ranked list with its stage lines,
// `needs` opens the folded "What it may still need", `become` scrolls to "What it can become".
const cookingNow =
  (terms, list = false, needs = false, become = false) =>
  async (page) => {
    const search = page.locator('.cooking-now input[type="search"]');
    for (const [term, id] of terms) {
      await search.fill(term);
      await page.locator(`.cooking-row[data-id="${id}"]`).click();
      await page.locator(`.cooking-chip[data-id="${id}"]`).waitFor();
    }
    await search.fill('');
    await page.locator('.cooking-results:not([aria-busy])').waitFor();
    await page.locator('.taste-need').first().waitFor({ state: 'attached' });
    await page.locator('.cooking-group').first().waitFor();
    if (needs) {
      const summary = page.locator('.cooking-now .taste-needs summary');
      await summary.click();
      await summary.evaluate((n) => n.scrollIntoView());
      await page.evaluate(() => globalThis.scrollBy(0, -70));
      return;
    }
    if (become) {
      await page.locator('.cooking-become-heading').evaluate((h) => h.scrollIntoView());
      await page.evaluate(() => globalThis.scrollBy(0, -70));
      return;
    }
    if (list) {
      await page.locator('.cooking-list-heading').evaluate((h) => h.scrollIntoView());
      await page.evaluate(() => globalThis.scrollBy(0, -70));
    } else await page.evaluate(() => globalThis.scrollTo(0, 0));
  };
const PAN_EN = [
  ['carrots', 'fdc-170393'],
  ['mushrooms', 'fdc-group-mushrooms'],
  ['onions', 'fdc-170000'],
  ['oil, coconut', 'fdc-171412'],
];
const PAN_DE = [
  ['karotten', 'fdc-170393'],
  ['pilze', 'fdc-group-mushrooms'],
  ['zwiebeln', 'fdc-170000'],
  ['kokosöl', 'fdc-171412'],
];
shots.push(
  ['cooking-now-360x720-light.png', 360, 720, 'light', 'cook/now', cookingNow(PAN_EN)],
  ['cooking-now-360x720-dark.png', 360, 720, 'dark', 'cook/now', cookingNow(PAN_EN)],
  ['cooking-now-list-360x720-light.png', 360, 720, 'light', 'cook/now', cookingNow(PAN_EN, true)],
  ['cooking-now-list-1000x700-light.png', 1000, 700, 'light', 'cook/now', cookingNow(PAN_EN, true)],
  [
    'cooking-now-list-de-360x720-dark.png',
    360,
    720,
    'dark',
    'cook/now',
    cookingNow(PAN_DE, true),
    false,
    false,
    undefined,
    'de-DE',
  ],
  [
    'cooking-now-one-list-360x720-light.png',
    360,
    720,
    'light',
    'cook/now',
    async (page) => {
      await cookingNow(PAN_EN)(page);
      const oneList = page.locator('.cooking-one-list input');
      await oneList.check();
      await oneList.evaluate((n) => n.blur());
      await page.locator('.cooking-list-heading').evaluate((h) => h.scrollIntoView());
      await page.evaluate(() => globalThis.scrollBy(0, -70));
    },
  ],
  [
    'cooking-now-needs-360x720-light.png',
    360,
    720,
    'light',
    'cook/now',
    cookingNow(PAN_EN, false, true),
  ],
  [
    'cooking-now-de-360x720-light.png',
    360,
    720,
    'light',
    'cook/now',
    cookingNow(PAN_DE),
    false,
    false,
    undefined,
    'de-DE',
  ],
  ['cooking-now-1000x700-light.png', 1000, 700, 'light', 'cook/now', cookingNow(PAN_EN)],
);
// "What I have" (issue 228): the common foods before anything is ticked, and the three foods of the
// issue ticked, a word and a tap on the first row each, without the focus ring of the field.
const nothingTicked = async (page) => page.locator('.cooking-starter').first().waitFor();
const ticked = (words) => async (page) => {
  const search = page.locator('.cooking-now input[type="search"]');
  for (const word of words) {
    await search.fill(word);
    await page.locator('.cooking-row').first().click();
  }
  await page.locator('.cooking-results:not([aria-busy]) .become-row').first().waitFor();
  await page.locator('.cooking-group').first().waitFor();
  await search.evaluate((n) => n.blur());
  await page.evaluate(() => globalThis.scrollTo(0, 0));
};
const HAVE_EN = ticked(['chicken', 'cauliflower', 'rice']);
const HAVE_DE = ticked(['huhn', 'blumenkohl', 'reis']);
const german = [false, false, undefined, 'de-DE'];
shots.push(
  ['what-i-have-empty-360x720-light.png', 360, 720, 'light', 'cook/have', nothingTicked],
  [
    'what-i-have-empty-de-360x720-dark.png',
    360,
    720,
    'dark',
    'cook/have',
    nothingTicked,
    ...german,
  ],
  ['what-i-have-empty-1000x700-light.png', 1000, 700, 'light', 'cook/have', nothingTicked],
  ['what-i-have-360x720-light.png', 360, 720, 'light', 'cook/have', HAVE_EN],
  ['what-i-have-360x720-dark.png', 360, 720, 'dark', 'cook/have', HAVE_EN],
  ['what-i-have-de-360x720-light.png', 360, 720, 'light', 'cook/have', HAVE_DE, ...german],
  ['what-i-have-1000x700-light.png', 1000, 700, 'light', 'cook/have', HAVE_EN],
);
// "What it can become" (issue 38) for the owner's pan with rice, ticked first: with the others in
// the pan the group is past the first rows of its band.
const BECOME_EN = [['rice', 'fdc-group-rice'], ...PAN_EN];
const BECOME_DE = [['reis', 'fdc-group-rice'], ...PAN_DE];
const become = (terms) => cookingNow(terms, false, false, true);
shots.push(
  ['cooking-become-360x720-light.png', 360, 720, 'light', 'cook/now', become(BECOME_EN)],
  ['cooking-become-360x720-dark.png', 360, 720, 'dark', 'cook/now', become(BECOME_EN)],
  [
    'cooking-become-de-360x720-light.png',
    360,
    720,
    'light',
    'cook/now',
    become(BECOME_DE),
    false,
    false,
    undefined,
    'de-DE',
  ],
);

// Variety (issue 73): five shipped dishes cooked on the days of e2e/variety.mjs, on 3 December 2026.
const VARIETY_QUERY = `&e2e-store&e2e-now=${VARIETY_NOW}`;
const withDays = async (page) => {
  for (const [dish, date] of Object.entries(VARIETY_DAYS)) {
    await page.evaluate(
      async ([id, day]) =>
        (await globalThis.__culinaStore).store.put('cooked', {
          id: `cooked-shipped-${id}`,
          origin: 'shipped',
          dish: id,
          date: day,
        }),
      [dish, date],
    );
  }
  await page.reload();
  await page.locator('.variety-section').first().waitFor();
};
shots.push(
  [
    'variety-empty-360x720-light.png',
    360,
    720,
    'light',
    'variety',
    undefined,
    true,
    false,
    VARIETY_QUERY,
  ],
  ['variety-360x720-light.png', 360, 720, 'light', 'variety', withDays, true, false, VARIETY_QUERY],
  ['variety-360x720-dark.png', 360, 720, 'dark', 'variety', withDays, true, false, VARIETY_QUERY],
  [
    'variety-de-360x720-light.png',
    360,
    720,
    'light',
    'variety',
    withDays,
    true,
    false,
    VARIETY_QUERY,
    'de-DE',
  ],
  [
    'variety-1000x700-light.png',
    1000,
    700,
    'light',
    'variety',
    withDays,
    true,
    false,
    VARIETY_QUERY,
  ],
);

// "Save as my variation" on the grain salad with bulgur (issue 70): the name open in place, then the
// frame with the variation saved and judged, and the own dish with the way back.
const variationOpen = async (page) => {
  await page.locator('.filling-choice select').first().selectOption({ index: 1 });
  await page.locator('.variation-open').click();
};
const variationSaved = async (page) => {
  await variationOpen(page);
  await page.locator('.variation-form .keep-button').click();
  await page.locator('.based-on').waitFor();
};
const variationListed = async (page) => {
  await variationSaved(page);
  await page.locator('.dish-verdict-change').click();
  await page.locator('.verdict-good').click();
  await page.locator('.verdict-prompt').waitFor({ state: 'detached' });
  await page.locator('.based-on a').click();
  await page.locator('.my-variations').waitFor();
  await page.locator('.fr-toast, .toast').first().waitFor({ state: 'hidden' });
  await page.locator('.my-variations').evaluate((n) => n.scrollIntoView({ block: 'center' }));
};
const VARIATION = 'classic/grain-salad';
const VQ = '&e2e-store&e2e-now=2026-12-22T08:00:00Z';
shots.push(
  [
    'my-variation-name-360x720-light.png',
    360,
    720,
    'light',
    VARIATION,
    variationOpen,
    false,
    false,
    VQ,
  ],
  [
    'my-variation-dish-360x720-light.png',
    360,
    720,
    'light',
    VARIATION,
    variationSaved,
    false,
    false,
    VQ,
  ],
  [
    'my-variation-360x720-light.png',
    360,
    720,
    'light',
    VARIATION,
    variationListed,
    false,
    false,
    VQ,
  ],
  ['my-variation-360x720-dark.png', 360, 720, 'dark', VARIATION, variationListed, false, false, VQ],
  [
    'my-variation-de-360x720-light.png',
    360,
    720,
    'light',
    VARIATION,
    variationListed,
    false,
    false,
    VQ,
    'de-DE',
  ],
  [
    'my-variation-1000x700-light.png',
    1000,
    700,
    'light',
    VARIATION,
    variationListed,
    false,
    false,
    VQ,
  ],
);

// The dish page (issue 258): a long name in full on the first screen, and the section after a
// verdict, with the day it set and the Undo.
const LONG_NAME = 'classic/cocido-ordinario';
const judged = async (page) => {
  await page.locator('.dish-verdict-change').click();
  await page.locator('.verdict-good').click();
  await page.locator('.fr-toast-action').waitFor();
  await page.locator('.dish-cooked').evaluate((n) => n.scrollIntoView({ block: 'center' }));
};
const named = (page) => page.locator('.recipe-line').first().waitFor();
for (const [width, height] of [
  [360, 720],
  [1000, 700],
])
  for (const scheme of ['light', 'dark'])
    shots.push(
      [
        `dish-name-${width}x${height}-${scheme}.png`,
        width,
        height,
        scheme,
        LONG_NAME,
        named,
        false,
        false,
        VQ,
      ],
      [
        `dish-judged-${width}x${height}-${scheme}.png`,
        width,
        height,
        scheme,
        LONG_NAME,
        judged,
        false,
        false,
        VQ,
      ],
    );

buildApp();
mkdirSync(out, { recursive: true });
const server = await serve(distDir);
const browser = await launch();
for (const [
  file,
  width,
  height,
  colorScheme,
  route,
  steps,
  fullPage,
  withExamples,
  query,
  locale,
] of shots.filter(([file]) => file.includes(process.argv[2] ?? ''))) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme,
    ...(locale === undefined ? {} : { locale }),
  });
  const page = await context.newPage();
  if (withExamples) await seed(page, server.url);
  if (query?.includes('e2e-content')) {
    await page.addInitScript((data) => {
      globalThis.__culinaContent = data;
    }, classicsContent);
  }
  await page.goto('about:blank');
  await page.goto(`${server.url}?no-sw${query ?? ''}#/${route}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  if (query) await page.waitForTimeout(300);
  if (steps) await steps(page);
  await page.screenshot({ path: out + file, fullPage: Boolean(fullPage) });
  console.log(file);
  await context.close();
}
await browser.close();
await server.close();
