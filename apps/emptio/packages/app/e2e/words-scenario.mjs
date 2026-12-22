// The recognised words (issue 163), as a person uses them: from Categories to the page, a word
// typed says where it goes now, it is given another category, a new entry follows it, the bin and
// Undo. One own word stays for the checks of every screen (settings-scenario.mjs).
import { add, goTo, ok, openApp, rowOf, said } from './driver.mjs';

export async function wordsStage(run, { page }) {
  const { t, lang, texts } = run;
  const name = (id) => texts.STARTING_CATEGORIES.find((c) => c.id === id)[lang];
  const own = page.locator('.word');
  const field = page.locator('#new-word');
  const select = page.locator('.word-form select');
  const removeButton = (word) =>
    page.getByRole('button', { name: t.words.removeOf(word), exact: true });

  await page.goto(`${run.server.origin}/#/categories`);
  await page.waitForSelector('.categories .category');
  await goTo(page, '#/words', t.words.title);
  await ok(
    run,
    'words: reached from Categories, the back arrow leads there, no own word yet',
    async () =>
      (await page
        .locator('.fr-header')
        .getByRole('link', { name: t.nav.back, exact: true })
        .getAttribute('href')) === '#/categories' &&
      (await own.count()) === 0 &&
      (await page.locator('.words').innerText()) === t.words.none,
  );
  const group = page.locator('.built-in[data-category=pantry]');
  // The page lists the built-in words of its language; both languages are recognised.
  const listed = lang === 'de' ? /\bNudeln\b/ : /\bPasta\b/;
  await ok(run, 'words: the built-in words of a category open', async () => {
    await group.locator('summary').click();
    return listed.test(await group.locator('p').innerText());
  });

  await field.fill('Tofu');
  await ok(
    run,
    'words: a typed word says where it goes now, and the choice follows',
    async () =>
      (await page.locator('#word-now').innerText()) === t.words.now(name('pantry')) &&
      (await select.inputValue()) === 'pantry',
  );
  await select.selectOption('produce');
  await field.press('Enter');
  await said(page, t.words.added('Tofu', name('produce')));
  await ok(
    run,
    'words: the word is listed with its category, the field is empty again, the group stays open',
    async () => {
      return (
        (await own.allInnerTexts()).join('|').replace(/\s+/g, ' ') === `Tofu ${name('produce')}` &&
        (await field.inputValue()) === '' &&
        (await group.getAttribute('open')) !== null &&
        !/\bTofu\b/.test(await group.locator('p').innerText())
      );
    },
  );
  await field.fill(' % ');
  await field.press('Enter');
  await said(page, t.words.needed);
  await ok(run, 'words: one without a letter or digit is refused', async () => {
    await field.fill('');
    return (await own.count()) === 1;
  });

  await removeButton('Tofu').click();
  await said(page, t.words.removed('Tofu'));
  await ok(run, 'words: the bin takes it away, the focus goes to the field', async () => {
    await page.waitForFunction(() => document.querySelector('.word') === null);
    return page.evaluate(() => document.activeElement?.id === 'new-word');
  });
  await page.locator('.fr-toast').getByRole('button', { name: t.list.undo, exact: true }).click();
  await ok(run, 'words: Undo brings it back', () =>
    removeButton('Tofu')
      .waitFor()
      .then(() => true),
  );

  await openApp(page, run.server.origin, '#/');
  await add(page, t, 'Räuchertofu');
  await rowOf(page, 'Räuchertofu').locator('.entry-text').click();
  await page.waitForSelector('.entry-form');
  await ok(
    run,
    'words: a new entry that holds the word is in its category',
    async () => (await page.locator('.entry-form select').inputValue()) === 'produce',
  );
}
