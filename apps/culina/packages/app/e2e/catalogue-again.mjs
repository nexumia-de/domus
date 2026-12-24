// A food picked from the catalogue by another of its names is found by the same word again, now in
// the notebook's own list: in the component and the dish editor and in the stock's quick entry; also
// a copy taken before the catalogue had the word, when the catalogue lands after the typing.
import { check, watch } from './harness.mjs';
import { addLine, rowNamed, searchBox } from './catalogue-helpers.mjs';
import { brokenWords, formReady, layout, listStore, open, putStore } from './editor-helpers.mjs';

const ZUCCHINI = rowNamed('Squash, summer, zucchini, includes skin'); // also "Courgettes"
const own = (page) => page.locator('.picker > .picker-rows .picker-choice');
// The tree lists the squashes above it first.
const shipped = (page) =>
  page.locator('.picker-catalogue .picker-choice').filter({ hasText: 'Courgettes' });
const text = async (locator) => (await locator.innerText()).replace(/\s+/g, ' ').trim();
const phone = { viewport: { width: 360, height: 720 } };

const pickFrom = async (page, choices, word) => {
  await searchBox(page).fill(word);
  await choices.first().waitFor();
  await choices.first().click();
  await page.locator('.picker').waitFor({ state: 'detached' });
};

const twice = async (browser, origin) => {
  const label = 'picked by another name';
  const context = await browser.newContext(phone);
  const problems = watch(context, origin);
  const page = await context.newPage();
  await open(page, origin, 'components/new');
  await formReady(page);
  await addLine(page);
  await pickFrom(page, shipped(page), 'courgette');
  const stored = await listStore(page, 'ingredients');
  check(
    stored.some((r) => r.id === ZUCCHINI.id),
    `${label}: the zucchini picked by "courgette" is in the notebook`,
  );

  await addLine(page);
  await searchBox(page).fill('courgette');
  check((await own(page).count()) === 1, `${label}: the same word finds it in the notebook`);
  check(
    (await text(own(page).first())) === 'Zucchini Courgettes' &&
      (await own(page).first().locator('.entry-alt').getAttribute('lang')) === 'en',
    `${label}: the row says which name found it`,
  );
  await layout(page, label);
  await searchBox(page).fill('zucch');
  check(
    (await text(own(page).first())) === 'Zucchini',
    `${label}: found by the name shown, no other name stands beside it`,
  );
  await searchBox(page).fill('zucchetti');
  check(
    (await own(page).first().locator('.entry-alt').getAttribute('lang')) === 'de',
    `${label}: a German name finds it in the English app, marked as German`,
  );
  await pickFrom(page, own(page), 'courgette');
  check(
    (await page.locator('.line-edit .pick-name').allInnerTexts()).join() === 'Zucchini,Zucchini' &&
      (await listStore(page, 'ingredients')).length === stored.length,
    `${label}: picking it again fills the line and makes no second ingredient`,
  );

  await open(page, origin, 'stock/add');
  await page.locator('.stock-add input[type="search"]').fill('courgette');
  const tick = page.locator('.stock-picks .stock-tick');
  check(
    (await tick.count()) === 1 && (await text(tick.first())).includes('Courgettes'),
    `${label}: the stock's quick entry finds it too and says the name`,
  );
  await tick.first().click();
  await page.locator('.stock-always').waitFor();
  const broken = await brokenWords(page, '.stock-picks .stock-names > span');
  check(broken.length === 0, `${label}: ticked, no name breaks inside a word ${broken.join('; ')}`);
  await layout(page, `${label}, stock`);
  check(problems.length === 0, `${label}: no console errors ${problems.join('; ')}`);
  await context.close();
};

const olderCopy = async (browser, origin) => {
  const label = 'an older copy, the catalogue late';
  const context = await browser.newContext(phone);
  const page = await context.newPage();
  await open(page, origin, 'dishes/new');
  const names = { ...ZUCCHINI.names };
  delete names.en;
  const copy = { ...ZUCCHINI, names };
  delete copy.parentId;
  check((await putStore(page, 'ingredients', copy)) === 'ok', `${label}: stored`);
  let release;
  const held = new Promise((done) => (release = done));
  await page.route('**/catalogue.json', async (route) => {
    await held;
    await route.continue();
  });
  await open(page, origin, 'dishes/new');
  await formReady(page);
  await page.getByRole('button', { name: 'Add an ingredient or component' }).click();
  await searchBox(page).fill('zucch');
  check(
    (await text(own(page).first())) === 'Zucchini',
    `${label}: its shown name finds it at once`,
  );
  await searchBox(page).fill('courgette');
  check((await own(page).count()) === 0, `${label}: without the catalogue the word is unknown`);
  release();
  await own(page).first().waitFor();
  check(
    (await text(own(page).first())) === 'Zucchini Courgettes',
    `${label}: found by today's alias once the catalogue is there`,
  );
  check(
    (await listStore(page, 'ingredients')).find((r) => r.id === copy.id).names.en === undefined,
    `${label}: the copy itself is unchanged`,
  );
  await context.close();
};

/** The catalogue landing replaces no row it changes nothing in: a focused or pressed one stays. */
const stockLate = async (browser, origin) => {
  const label = 'the quick entry, the catalogue late';
  const context = await browser.newContext(phone);
  const page = await context.newPage();
  await open(page, origin, 'dishes/new');
  const copy = { ...ZUCCHINI, names: { de: ZUCCHINI.names.de } };
  delete copy.parentId;
  check((await putStore(page, 'ingredients', copy)) === 'ok', `${label}: stored`);
  for (const [word, stays] of [
    ['zucch', true],
    ['courgette', false],
  ]) {
    let release;
    const held = new Promise((done) => (release = done));
    await page.route('**/catalogue.json', async (route) => {
      await held;
      await route.continue();
    });
    await open(page, origin, 'stock/add');
    await page.locator('.stock-add input[type="search"]').fill(word);
    const tick = page.locator('.stock-picks .stock-tick');
    check((await tick.count()) === (stays ? 1 : 0), `${label}: "${word}" before it is there`);
    if (stays) await tick.focus();
    release();
    await page
      .locator('.stock-add .picker-catalogue .picker-empty', { hasText: 'Loading' })
      .waitFor({
        state: 'detached',
      });
    if (stays) {
      check(
        await tick.evaluate((node) => node === document.activeElement),
        `${label}: the row keeps its focus`,
      );
    } else {
      await tick.waitFor();
      check((await text(tick)).includes('Courgettes'), `${label}: today's alias finds the copy`);
    }
    await page.unroute('**/catalogue.json');
  }
  await context.close();
};

export const catalogueAgain = async (browser, origin) => {
  await twice(browser, origin);
  await olderCopy(browser, origin);
  await stockLate(browser, origin);
};
