// A framework (docs/classic-format.md, A frame): the grain salad, whose slots are a choice of
// catalogue ingredients with a share by weight, in English and German at 360 px, on the real
// shipped files and an empty notebook. As shipped for 2 portions it lists pearl barley,
// cucumber, parsley and salt with derived grams; choosing bulgur and tomatoes puts them into the
// lines with the slot's grams, and 4 portions double them. The source section says what is the
// app's own. Controls: the salt, a slot with one option, offers no choice; the vinaigrette keeps
// its heading. Chromium at 360 px; no real phone. Not proved here: the derived amounts for every
// option (unit tests, test/frame-options.test.ts) and that the salad tastes right (nobody cooked it).
import { check, watch } from './harness.mjs';
import { layout, open } from './editor-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    name: 'Grain salad',
    barley: 'Pearl barley',
    bulgur: 'Bulgur',
    cucumber: 'Cucumber, peeled',
    tomatoes: 'Tomatoes',
    parsley: 'Parsley',
    salt: 'Salt',
    vinaigrette: 'Mustard vinaigrette',
    portions: 'Portions',
    meatFree: 'Without meat and fish',
    roles: 'Starch|Vegetables|Herbs',
    source: 'the shares by weight, the amounts and the options are its own',
    part: 'Mustard vinaigrette: a recipe of this app',
    checked: 'Nobody of the project has cooked it',
    notRead: 'Nobody read the combination',
  },
  de: {
    locale: 'de-DE',
    name: 'Getreidesalat',
    barley: 'Perlgraupen',
    bulgur: 'Bulgur',
    cucumber: 'Gurke, geschält',
    tomatoes: 'Tomaten',
    parsley: 'Petersilie',
    salt: 'Salz',
    vinaigrette: 'Senfvinaigrette',
    portions: 'Portionen',
    meatFree: 'Ohne Fleisch und Fisch',
    roles: 'Stärke|Gemüse|Kräuter',
    source: 'Anteile nach Gewicht, Mengen und die Zutaten zur Wahl hat ein KI-Modell geschrieben',
    part: 'Senfvinaigrette: ein Rezept dieser App',
    checked: 'Niemand aus dem Projekt hat es nachgekocht',
    notRead: 'hat niemand gelesen',
  },
};

/** The lines of the ingredient list without a heading, as "<amount> <name>". */
const plainLines = (page) =>
  page
    .locator('.recipe-block')
    .first()
    .locator('ul.recipe-lines')
    .first()
    .locator('li')
    .evaluateAll((items) =>
      items.map((li) =>
        [
          li.querySelector('.recipe-amount')?.textContent,
          li.querySelector('.recipe-name')?.textContent,
        ]
          .filter(Boolean)
          .join(' '),
      ),
    );

export const grainSalad = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const x = TEXT[lang];
    const label = `360px grain salad (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: x.locale,
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await open(page, server.origin, 'classic/grain-salad');
    await page.getByRole('heading', { level: 1, name: x.name }).waitFor();
    const shipped = await plainLines(page);
    check(
      shipped.join('|') === `120 g ${x.barley}|280 g ${x.cucumber}|20 g ${x.parsley}|2 g ${x.salt}`,
      `${label}: for 2 portions the grain, the vegetable, the herb and the salt are lines with derived grams, without a heading (${shipped.join('|')})`,
    );
    const headings = await page.locator('.recipe-block').first().locator('h3').allInnerTexts();
    check(
      headings[0] === x.vinaigrette && !headings.includes(x.barley),
      `${label}: the vinaigrette, a recipe, keeps its heading; an ingredient is not its own heading (${headings.join('|')})`,
    );
    check(
      (await page.locator('main').innerText()).includes(x.meatFree),
      `${label}: the page says "${x.meatFree}"`,
    );
    const choices = page.locator('.filling-choice');
    const roles = await choices.locator('.field-label').allInnerTexts();
    check(
      roles.join('|') === x.roles,
      `${label}: the grain, the vegetables and the herbs offer a choice, the salt (one option) does not (${roles.join('|')})`,
    );
    await layout(page, label);

    await choices.nth(0).locator('select').selectOption({ label: x.bulgur });
    await choices.nth(1).locator('select').selectOption({ label: x.tomatoes });
    const chosen = await plainLines(page);
    check(
      chosen.join('|') === `120 g ${x.bulgur}|280 g ${x.tomatoes}|20 g ${x.parsley}|2 g ${x.salt}`,
      `${label}: with bulgur and tomatoes chosen, their lines take the slots' grams and the barley and the cucumber are gone (${chosen.join('|')})`,
    );
    await page.getByLabel(x.portions, { exact: true }).fill('4');
    await page.getByLabel(x.portions, { exact: true }).press('Tab');
    const four = await plainLines(page);
    check(
      four.join('|') === `240 g ${x.bulgur}|560 g ${x.tomatoes}|40 g ${x.parsley}|4 g ${x.salt}`,
      `${label}: for 4 portions every line of the choice has twice the grams (${four.join('|')})`,
    );

    const sourceBlock = page.locator('.source-block');
    await sourceBlock.locator('summary').click();
    const sourceText = await sourceBlock.innerText();
    check(
      sourceText.includes(x.source) &&
        sourceText.includes(x.part) &&
        sourceText.includes(x.checked),
      `${label}: the source section says the shares and options are the app's own, names the vinaigrette and that nobody cooked it`,
    );
    check(
      !sourceText.includes(x.notRead),
      `${label}: control, the text of a frame of recipes ("nobody read the combination") is not used`,
    );
    await layout(page, `${label} chosen`);
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
