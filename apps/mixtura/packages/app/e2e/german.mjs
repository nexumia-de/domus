/* global document, getComputedStyle, location, MutationObserver -- in functions the page runs */
// The app on a German device: the same scenes are walked in English and in German, and no text of
// the German walk (visible, accessible name, placeholder, tooltip) may be the English one, but for
// words both languages have, the names of drinks and the ingredients that are called the same in
// both (`same` in src/de/ingredients.json).
// Every scene is also checked for sideways scrolling, cut-off text and small targets, and the
// language choice in Settings is walked. Controls are found by their data attributes, so one
// script serves both languages. Screenshots go to dist/german/; with --docs two of them also to
// docs/screenshots/ at scale 2.
//
//   node e2e/german.mjs [width height] [--docs]
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, throttle } from './browser.mjs';
import { findings } from './cut-off.mjs';
import { expect, serve } from './serve.mjs';

const args = process.argv.slice(2);
const docs = args.includes('--docs');
const [width = 360, height = 720] = args.filter((a) => /^\d+$/.test(a)).map(Number);
const OUT = resolve('dist', 'german');
const DOCS = resolve('..', '..', 'docs', 'screenshots');
mkdirSync(OUT, { recursive: true });

const seed = JSON.parse(readFileSync(resolve('dist', 'seed', 'seed.json'), 'utf8'));
const { same } = JSON.parse(readFileSync(resolve('src', 'de', 'ingredients.json'), 'utf8'));
const OWN = 'Zaubertrank';
const SYRUP = 'Himbeerzeug';

/** Every text a person or a screen reader gets from the page. */
const texts = () => {
  const out = new Set();
  const add = (text) => {
    const trimmed = (text ?? '').replace(/\s+/g, ' ').trim();
    if (trimmed) out.add(trimmed);
  };
  const walker = document.createTreeWalker(document.body, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.parentElement.closest('script, style, datalist')) add(node.textContent);
  }
  for (const el of document.querySelectorAll('[aria-label], [placeholder], [title]')) {
    for (const name of ['aria-label', 'placeholder', 'title']) add(el.getAttribute(name));
  }
  add(document.title);
  return [...out];
};

/** Until nothing in the page changed for 150 ms: the first draw, the data and the rows are in. */
const still = () =>
  new Promise((done) => {
    let timer;
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(finish, 150);
    });
    const finish = () => {
      observer.disconnect();
      done();
    };
    observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    timer = setTimeout(finish, 150);
  });

const small = () =>
  [...document.querySelectorAll('a, button, select, summary')]
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ el, r }) => r.width > 0 && !el.closest('.visually-hidden') && !el.closest('p'))
    .filter(({ r }) => r.height < 43.5 || r.width < 43.5)
    .map(
      ({ el, r }) =>
        `${el.tagName}.${el.className} "${el.textContent.trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`,
    );

/** Placeholders longer than their field; Chromium draws them up to the field's right border. */
const cutPlaceholders = () => {
  const pen = document.createElement('canvas').getContext('2d');
  return [...document.querySelectorAll('input[placeholder], textarea[placeholder]')].flatMap(
    (el) => {
      const style = getComputedStyle(el);
      pen.font = style.font;
      const room = el.clientWidth - parseFloat(style.paddingLeft);
      const cut = room > 0 && pen.measureText(el.placeholder).width > room + 1;
      return cut ? [`placeholder "${el.placeholder}"`] : [];
    },
  );
};

const site = await serve();
const browser = await launch();

const walk = async (locale) => {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: docs ? 2 : 1,
    locale,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  await throttle(page, args);
  const failures = [];
  page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
  const seen = new Map();
  const problems = [];
  const at = (focus) => page.locator(`[data-focus="${focus}"]`).first();
  const settle = async () => {
    await page.locator('.fr-header h1').last().waitFor();
    await page.evaluate(still);
  };
  const go = async (hash) => {
    await page.evaluate((to) => (location.hash = to), hash);
    await settle();
  };
  const scene = async (name) => {
    await settle();
    seen.set(name, await page.evaluate(texts));
    if (locale !== 'de-DE') return;
    for (const finding of await page.evaluate(findings)) problems.push(`${name}: ${finding}`);
    for (const cut of await page.evaluate(cutPlaceholders)) problems.push(`${name}: ${cut}`);
    for (const target of await page.evaluate(small)) problems.push(`${name}: small ${target}`);
    await page.screenshot({ path: join(OUT, `${name}-${width}x${height}.png`) });
  };
  /** Opens a new drink with the lines, leaves it in the editor. */
  const fill = async (name, lines) => {
    await go('#/drinks/new');
    await page.locator('input#name').fill(name);
    for (const [i, [ingredient, amount]] of lines.entries()) {
      await at('add-ingredient').click();
      await at('pick-search').fill(ingredient);
      await at('pick-search').press('Enter');
      await page.locator('.picker-sheet').waitFor({ state: 'detached' });
      await page.locator('[data-line-card] input[name="amount"]').nth(i).fill(amount);
    }
    await page.locator('select#method').selectOption('shake');
  };
  const save = async () => {
    await page.locator('[data-action="save"]').click();
    await page.locator('.spec').waitFor({ timeout: 10000 });
  };

  await page.goto(site.url, { waitUntil: 'load' });
  await page.locator('.list-rows').waitFor();

  // What a fresh device shows.
  for (const [name, hash] of [
    ['drinks', '#/drinks'],
    ['filters', '#/drinks?sheet=filters'],
    ['no-hit', '#/drinks?q=xxxx'],
    ['alcohol', '#/drinks?alcohol=none'],
    ['drink', '#/drinks/daiquiri'],
    ['drink-top', '#/drinks/mojito'],
    ['batch', '#/drinks/daiquiri?servings=8&sheet=batch'],
    ['swap', '#/drinks/daiquiri?swap='],
    ['swap-changed', '#/drinks/daiquiri?swap=0::45ml'],
    ['swap-sheet', '#/drinks/daiquiri?swap=&sheet=line-0'],
    ['family', '#/drinks/daiquiri/family'],
    ['drink-gone', '#/drinks/nowhere'],
    ['editor', '#/drinks/new'],
    ['templates', '#/templates'],
    ...seed.templates.map((t) => [`template-${t.id}`, `#/templates/${t.id}`]),
    ['template-gone', '#/templates/nowhere'],
    ['stock-empty', '#/stock'],
    ['spaces', '#/stock?sheet=spaces'],
    ['buy-next-empty', '#/stock/buy-next'],
    ['settings', '#/settings'],
    ['data-empty', '#/settings/data'],
    ['about', '#/about'],
    ['not-found', '#/nowhere'],
    ['share-damaged', '#/share/xxxx'],
  ]) {
    await go(hash);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    await scene(name);
  }

  // A filled stock: what can be made, what is missing, what to buy.
  await go('#/stock');
  await page.locator('.stock-empty .btn').click();
  await scene('stock');
  await go('#/drinks');
  await scene('drinks-stock');
  await go('#/drinks?makeable=one');
  await scene('drinks-missing-one');
  await go('#/drinks/margarita');
  await scene('drink-stock');
  await go('#/stock/buy-next');
  await scene('buy-next');

  // An own ingredient made from other ones, with a batch; first with everything wrong.
  await go('#/drinks/new?template=daiquiri');
  await page.locator('#prepared-toggle').click();
  await page.locator('[data-line-card] input[name="amount"]').first().fill('3 xyz');
  await page.locator('#yield').fill('xyz');
  await page.locator('#shelf').fill('xyz');
  await page.locator('input#name').click();
  await scene('editor-wrong');
  await page.locator('[data-line-card] .line-ingredient').first().click();
  await scene('picker');
  await at('pick-search').fill('zzz');
  await scene('picker-create');
  await page.locator('.pick-create').first().click();
  await scene('ingredient-form');
  await page.keyboard.press('Escape');
  await fill(SYRUP, [
    ['simple syrup', '500 ml'],
    ['lemon juice', '20 ml'],
  ]);
  await page.locator('#prepared-toggle').click();
  await page.locator('#yield').fill('500 ml');
  await page.locator('#shelf').fill('3');
  await scene('editor-prepared');
  await save();
  await scene('prepared');
  await go('#/stock?q=' + SYRUP);
  await page.locator('[data-focus^="node:"]', { hasText: SYRUP }).first().click();
  await page.locator('[data-focus^="batches:"]').first().click();
  await scene('batches');

  // An own drink with two versions, a riff and a note.
  await fill(OWN, [
    ['light rum', '2 oz'],
    ['lime juice', '22,5 ml'],
    [SYRUP, '2 dashes'],
  ]);
  await page.locator('[data-line-card]').first().locator('[data-focus^="menu-"]').click();
  await scene('editor-line-menu');
  await save();
  const lineage = await page.evaluate(() => location.hash.split('/')[2]);
  await scene('own-drink');
  await go(`#/drinks/${lineage}/edit`);
  await page.locator('[data-line-card] input[name="amount"]').first().fill('1.5 oz');
  await page.locator('[data-action="save"]').click();
  await at('save-note').waitFor();
  await scene('save-sheet');
  await at('save-note').press('Enter');
  await page.locator('.spec').waitFor({ timeout: 10000 });
  await go(`#/drinks/${lineage}/versions`);
  await scene('versions');
  await go(`#/drinks/${lineage}/v/1`);
  await scene('version');
  await go(`#/drinks/${lineage}/versions`);
  for (const box of await page.locator('input[type="checkbox"]').all()) await box.check();
  await at('compare').click();
  await scene('compare');
  await go(`#/drinks/${lineage}/riff`);
  await scene('riff');
  await page.locator('[data-line-card] input[name="amount"]').first().fill('45 ml');
  await save();
  await scene('riff-saved');
  await go(`#/drinks/${lineage}/family`);
  await scene('family-riff');
  await go(`#/drinks/${lineage}`);
  await at('share').click();
  const link = page.locator('[data-testid="share-link"]');
  await link.waitFor();
  await scene('share');
  await go((await link.inputValue()).replace(/^[^#]*/, ''));
  await page.locator('[data-testid="import-preview"]').waitFor();
  await scene('share-preview');

  // Data: a file that is none, then the reminder's neighbours.
  await go('#/settings/data');
  const file = (text) => ({
    name: 'x.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
  for (const [name, text] of [
    ['import-other', '{}'],
    ['import-newer', '{"app":"mixtura","formatVersion":99}'],
  ]) {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), at('import').click()]);
    await chooser.setFiles(file(text));
    await page.locator('[data-testid="import-error"]').waitFor();
    await scene(name);
  }
  return { page, context, seen, problems, failures };
};

const [english, german] = await Promise.all([walk('en-GB'), walk('de-DE')]);
expect(
  english.failures.length + german.failures.length === 0,
  `no page error ${[...english.failures, ...german.failures].join('; ')}`,
);

// Names of the built-in data, the words both languages have, units: they may be the same.
const names = [
  OWN,
  SYRUP,
  'Drink Builder',
  'Cocktail Codex',
  // The sources' own words, shown as they are (About).
  ...`${seed.attribution.notice}\n\n${seed.attribution.licenceText}`.split('\n\n'),
  seed.attribution.source,
  seed.attribution.holder,
  ...seed.specs.map((s) => s.name),
  ...seed.ingredients.filter((i) => same.includes(i.id)).map((i) => i.name),
  ...seed.templates.filter((t) => !t.alcohol).map((t) => t.name),
]
  .map((name) => name.replace(/\s+/g, ' ').trim())
  .sort((a, b) => b.length - a.length);
const SAME = new Set(
  'Balance Drinks Drink Name Status Filter Details Link Version Offline optional Optional Bitter Modifier US Imperial Deutsch English MIT AGPL or later ml cl oz imp av g vol v Dash Dashes xyz xxxx Nick and Nora Fizzio'.split(
    ' ',
  ),
);
const leftover = (text) => {
  let rest = text;
  for (const name of names) rest = rest.split(name).join(' ');
  return rest.split(/[^\p{L}]+/u).filter((word) => word !== '' && !SAME.has(word));
};
/** Words only English has; a German text with one of them is a mix of both. */
const ENGLISH = /\b(the|and|of|your|with|is|are|not|to|for|from|by|you|this|that|when|or|at|on)\b/;

const untranslated = [];
for (const [scene, list] of german.seen) {
  const other = new Set(english.seen.get(scene));
  for (const text of list) {
    const rest = leftover(text);
    if (rest.length === 0) continue;
    if (other.has(text) || ENGLISH.test(rest.join(' '))) untranslated.push(`${scene}: ${text}`);
  }
}
const unique = [...new Set(untranslated)];
if (unique.length > 0) console.log(unique.join('\n'));
expect(unique.length === 0, `no English text on ${german.seen.size} German scenes`);
if (german.problems.length > 0) console.log(german.problems.join('\n'));
expect(german.problems.length === 0, 'nothing cut off, no sideways scrolling, targets 44 x 44');

// Both names of an ingredient find it, in the stock and in the drinks.
for (const q of ['Limettensaft', 'lime juice']) {
  await german.page.goto('about:blank');
  await german.page.goto(`${site.url}#/stock?q=${encodeURIComponent(q)}`);
  const first = german.page.locator('[data-focus^="node:"]').first();
  await first.waitFor();
  expect((await first.innerText()).includes('Limettensaft'), `the stock finds it by "${q}"`);
  await german.page.goto(`${site.url}#/drinks?q=${encodeURIComponent(`daiquiri ${q}`)}`);
  await german.page.locator('.list-rows [href^="#/drinks/daiquiri"]').first().waitFor();
  expect(true, `the drinks find the Daiquiri by "daiquiri ${q}"`);
}

// The language choice: the frame's control, applied by a reload and kept.
const { page } = german;
const htmlLang = () => page.evaluate(() => document.documentElement.lang);
const heading = (name) => page.locator('.fr-header h1', { hasText: name }).last().waitFor();
await page.goto(`${site.url}#/settings`);
await heading('Einstellungen');
expect((await htmlLang()) === 'de', 'Follow device: a German device shows German');
expect(
  await page.evaluate(
    () => navigator.languages[0].startsWith('de') && !localStorage.getItem('mixtura.lang'),
  ),
  'without a choice of its own',
);
await page.getByRole('button', { name: 'English', exact: true }).click();
await heading('Settings');
expect((await htmlLang()) === 'en', 'English applies at once');
await page.reload();
await heading('Settings');
expect(true, 'English survives a reload');
await page.getByRole('button', { name: 'Deutsch', exact: true }).click();
await heading('Einstellungen');
await page.getByRole('button', { name: 'Wie das Gerät' }).first().click();
await heading('Einstellungen');
expect(
  (await page.evaluate(() => localStorage.getItem('mixtura.lang'))) === 'device',
  'back to Follow device',
);

if (docs) {
  for (const [name, hash] of [
    ['german-drinks', '#/drinks'],
    ['german-drink', '#/drinks/daiquiri'],
  ]) {
    await page.goto('about:blank');
    await page.goto(`${site.url}${hash}`);
    await page.locator('.row:visible, .spec:visible').first().waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: join(DOCS, `${name}-${width}x${height}.png`) });
  }
}
await browser.close();
await site.close();
