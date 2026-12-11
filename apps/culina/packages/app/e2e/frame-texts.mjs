// What a framework says (docs/behaviour.md#what-a-frame-says, issue 71) on the shipped grain salad,
// in English and German at 360 px, on the real shipped files and an empty notebook. As shipped no
// combination is pressed; a tap on the first fills the grain, the vegetables and the herbs as it
// says (bulgur, tomatoes, parsley), presses it and changes the lines; a tap on the second moves
// the press. Why each part is there lists the five parts and links the grain's technique to its
// page; the method ends with "Taste and adjust", the cook screen too; a question opens with its
// answer and the judgement mark. Controls: the selects follow the tap, and a frame of no choice
// (the burger plate) shows no combinations. Chromium at 360 px; no real phone. Not proved here:
// that the combinations taste good (nobody cooked them), every frame (unit tests,
// test/frame-texts.test.ts).
import { check, watch } from './harness.mjs';
import { layout, open } from './editor-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    name: 'Grain salad',
    first: 'Fresh and Mediterranean',
    second: 'Crunchy and light',
    combinations: 'Combinations that work',
    bulgur: 'Bulgur',
    tomatoes: 'Tomatoes',
    parsley: 'Parsley',
    why: 'What each part brings',
    technique: 'Boiling',
    taste: 'Taste and adjust',
    questions: 'Questions',
    question: 'How long does it keep?',
    judgement: 'A judgement of this app, written by an AI model.',
  },
  de: {
    locale: 'de-DE',
    name: 'Getreidesalat',
    first: 'Frisch und mediterran',
    second: 'Knackig und leicht',
    combinations: 'Kombinationen, die passen',
    bulgur: 'Bulgur',
    tomatoes: 'Tomaten',
    parsley: 'Petersilie',
    why: 'Was jeder Teil beiträgt',
    technique: 'Kochen in sprudelndem Wasser',
    taste: 'Abschmecken',
    questions: 'Fragen',
    question: 'Wie lange hält er sich?',
    judgement: 'Eine Einschätzung dieser App, von einem KI-Modell geschrieben.',
  },
};

/** The text of the option each select shows now. */
const selected = (page) =>
  page
    .locator('.filling-choice select')
    .evaluateAll((selects) => selects.map((s) => s.selectedOptions[0]?.textContent ?? ''));

const pressed = (page) =>
  page
    .locator('.frame-combination')
    .evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-pressed')));

export const frameTexts = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const x = TEXT[lang];
    const label = `360px frame texts (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: x.locale,
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await open(page, server.origin, 'classic/grain-salad');
    await page.getByRole('heading', { level: 1, name: x.name }).waitFor();

    const group = page.getByRole('group', { name: x.combinations });
    check((await group.count()) === 1, `${label}: the combinations are one labelled group`);
    const names = await page.locator('.frame-combination').allInnerTexts();
    check(
      names.length === 3 && names[0] === x.first && names[1] === x.second,
      `${label}: three named combinations, in the file's order (${names.join('|')})`,
    );
    check(
      (await pressed(page)).every((p) => p === 'false'),
      `${label}: as shipped (barley, cucumber, parsley) no combination is pressed`,
    );
    await layout(page, label);

    await page.locator('.frame-combination').first().click();
    await page.locator('.frame-combination[aria-pressed="true"]').waitFor();
    const chosen = await selected(page);
    check(
      chosen.slice(0, 3).join('|') === `${x.bulgur}|${x.tomatoes}|${x.parsley}`,
      `${label}: a tap on "${x.first}" fills the three slots as it says (${chosen.join('|')})`,
    );
    check(
      (await pressed(page)).join('|') === 'true|false|false',
      `${label}: the first combination is pressed, the others not`,
    );
    check(
      (await page.evaluate(() => document.activeElement?.textContent)) === x.first,
      `${label}: the focus stays on the combination tapped`,
    );
    const lines = await page.locator('.recipe-block').first().locator('li').allInnerTexts();
    check(
      lines.some((l) => l.includes(x.bulgur)) && lines.some((l) => l.includes(x.tomatoes)),
      `${label}: the ingredient lines show the bulgur and the tomatoes`,
    );
    await page.locator('.frame-combination').nth(1).click();
    await page.locator('.frame-combination[aria-pressed="true"]').first().waitFor();
    check(
      (await pressed(page)).join('|') === 'false|true|false',
      `${label}: a tap on "${x.second}" moves the press`,
    );
    // Control: choosing in a select by hand to the first combination's fillings presses it again.
    const selects = page.locator('.filling-choice select');
    await selects.nth(0).selectOption({ label: x.bulgur });
    await selects.nth(1).selectOption({ label: x.tomatoes });
    await selects.nth(2).selectOption({ label: x.parsley });
    check(
      (await pressed(page)).join('|') === 'true|false|false',
      `${label}: control, the selects set by hand to the first combination press it`,
    );

    const why = page.locator('.frame-why');
    check(
      (await why.locator('h2').innerText()) === x.why && (await why.locator('li').count()) === 5,
      `${label}: "${x.why}" lists the five parts`,
    );
    const link = why.locator('a', { hasText: x.technique }).first();
    check(
      (await link.getAttribute('href')) === '#/techniques/boil',
      `${label}: the grain's technique links to its page`,
    );

    const method = page.locator('.method-block');
    const headings = await method.locator('h3').allInnerTexts();
    check(
      headings.at(-1) === x.taste,
      `${label}: the method ends with "${x.taste}" (${headings.join('|')})`,
    );

    const questions = page.locator('.frame-questions');
    check(
      (await questions.locator('h2').innerText()) === x.questions,
      `${label}: the questions have their heading`,
    );
    const first = questions.locator('details').first();
    await first.locator('summary').click();
    const answer = await first.innerText();
    check(
      answer.includes(x.question) && answer.includes(x.judgement),
      `${label}: the first question opens with its answer and the judgement mark`,
    );
    await layout(page, `${label} chosen`);

    await open(page, server.origin, 'classic/grain-salad/cook');
    await page.locator('.cook-step-heading').first().waitFor();
    const cookHeadings = await page
      .locator('.cook-whole .method-block h3')
      .evaluateAll((hs) => hs.map((h) => h.textContent));
    check(
      cookHeadings.at(-1) === x.taste,
      `${label}: cooking step by step ends with "${x.taste}" too (${cookHeadings.join('|')})`,
    );

    await open(page, server.origin, 'classic/burger-plate');
    await page.locator('.frame-why').waitFor();
    check(
      (await page.locator('.frame-combinations').count()) === 0,
      `${label}: control, the burger plate, which has no choice, shows no combinations`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
