// "What it may still need" in the dish editor, in a browser and with the shipped table and pairing
// data, at 360 px, in English and German: nothing for an empty dish; the owner's pan (carrots,
// mushrooms, onions, coconut oil) says nothing sour, nothing salty and nothing fresh, and not that
// anything savoury is missing, each as a hint of three ingredients at most with what they go with;
// it says which foods a panel measured (with the dataset and its licence), whose judgement the rest
// is and that it counts presence only; no wording says wrong or should;
// a pan with something sour, salty, savoury and fresh gets no hint; with "Without meat and fish"
// kept on the device no meat or fish is suggested, and it says so. Not "Cooking now" (issue 19 is
// not merged). What a cook thinks of the hints is not judged here.
import { check, watch } from './harness.mjs';
import { formReady, layout, open } from './editor-helpers.mjs';

const PANS = {
  en: {
    search: 'Search your notebook',
    add: 'Add an ingredient or component',
    owners: ['carrots', 'mushrooms', 'onions', 'oil, coconut'],
    covered: ['tomatoes', 'soy sauce', 'parsley', 'mushrooms'],
    heading: 'What it may still need',
    empty: 'Add an ingredient and it says here',
    words: [
      'Nothing sour yet. If it tastes flat or heavy, try',
      'Nothing salty yet. If it tastes dull, try',
      'Nothing fresh yet. If it tastes heavy or dull, try',
    ],
    covered_line: 'Something sour, salty, savoury and fresh is already in it.',
    measured: 'Sweet, sour, bitter, savoury and salty of',
    basis: 'Everything else is a judgement of this app, written by an AI model',
    presence: 'not how much of it is in the pan',
    filter: 'only ingredients without meat and fish are suggested',
  },
  de: {
    search: 'Im Notizbuch suchen',
    add: 'Zutat oder Komponente hinzufügen',
    owners: ['karotte', 'pilze', 'zwiebel', 'kokosöl'],
    covered: ['tomaten', 'sojasauce', 'petersilie', 'pilze'],
    heading: 'Was noch guttun kann',
    empty: 'Füge eine Zutat hinzu',
    words: [
      'Noch nichts Saures. Wenn es flach oder schwer schmeckt, probiere',
      'Noch nichts Salziges. Wenn es lasch schmeckt, probiere',
      'Noch nichts Frisches. Wenn es schwer oder dumpf schmeckt, probiere',
    ],
    covered_line: 'Etwas Saures, Salziges, Herzhaftes und Frisches ist schon drin.',
    measured: 'Süß, sauer, bitter, herzhaft und salzig bei',
    basis: 'Alles andere ist eine Einschätzung dieser App, von einem KI-Modell geschrieben',
    presence: 'nicht wie viel davon in der Pfanne ist',
    filter: 'nur Zutaten ohne Fleisch und Fisch vorgeschlagen',
  },
};

export const editorTaste = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const p = PANS[lang];
    const label = `360px editor what it may still need (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-GB',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const section = page.locator('.taste-needs');
    const addAll = async (terms) => {
      for (const term of terms) {
        await page.getByRole('button', { name: p.add }).click();
        await page.getByLabel(p.search).fill(term);
        await page.locator('.picker-choice').first().click();
        await page.locator('.picker').waitFor({ state: 'detached' });
      }
    };
    await open(page, server.origin, 'dishes/new');
    await section.waitFor();
    await formReady(page);
    check(
      (await section.locator('h2').innerText()).trim() === p.heading &&
        (await section.innerText()).includes(p.empty),
      `${label}: an empty dish says where the hints will be`,
    );
    await addAll(p.owners);
    await section.locator('.taste-need').first().waitFor();
    const effects = await section
      .locator('.taste-need')
      .evaluateAll((items) => items.map((li) => li.dataset.effect));
    check(
      effects.join() === 'sour,salty,fresh',
      `${label}: the owner's pan misses sour, salty and fresh, not umami (${effects})`,
    );
    const texts = (await section.locator('.taste-need').allInnerTexts()).map((s) => s.trim());
    check(
      p.words.every((w, i) => texts[i].startsWith(w)),
      `${label}: each hint is of the kind "if it tastes …, try …" (${texts.join(' | ')})`,
    );
    check(
      texts.every((s) => {
        const n = (s.match(/\((goes with|passt zu) /g) ?? []).length;
        return n >= 1 && n <= 3;
      }),
      `${label}: each offer names what it goes with, at most three offers (${texts.join(' | ')})`,
    );
    const text = await section.innerText();
    check(
      text.includes(p.basis) && text.includes(p.presence) && !text.includes(p.filter),
      `${label}: it says whose judgement it is and that it counts presence; no filter line without the filter`,
    );
    const measured = (await section.locator('.taste-needs-measured').innerText()).trim();
    check(
      measured.startsWith(p.measured) &&
        measured.includes('Wageningen') &&
        measured.includes('CC BY-SA 4.0'),
      `${label}: it names the foods a panel measured, with the dataset and its licence (${measured})`,
    );
    check(
      !/\b(wrong|falsch|should|sollte|must|muss)\b/i.test(text),
      `${label}: no wording says wrong or should`,
    );
    check(
      !(await page
        .locator('.dish-editor .line-edits')
        .evaluate(
          (slots) =>
            slots.getBoundingClientRect().top >
            document.querySelector('.taste-needs').getBoundingClientRect().top,
        )),
      `${label}: the section stands under the slots`,
    );
    await section.evaluate((s) => s.scrollIntoView({ block: 'start' }));
    await layout(page, label);

    // The draft opened again while the catalogue comes in after the flavour data: the hints wait
    // for it and then read as before, never with raw ids or the groups missing.
    if (lang === 'en') {
      const drawn = (await section.innerText()).trim();
      // The draft is kept after a pause of 300 ms in the editing.
      await page.waitForTimeout(1000);
      let release;
      const held = new Promise((r) => (release = r));
      await page.route('**/catalogue.json', async (route) => {
        await held;
        await route.continue();
      });
      await page.reload();
      await formReady(page);
      await page.waitForTimeout(500);
      const waiting = (await section.innerText()).trim();
      release();
      await section.locator('.taste-need').first().waitFor();
      await page.waitForTimeout(300);
      const later = (await section.innerText()).trim();
      await page.unroute('**/catalogue.json');
      check(
        !/fdc-\d/.test(waiting) && later === drawn,
        `${label}: with the catalogue late, no raw id and the same hints once it is there (${waiting.slice(0, 120)} | ${later.slice(0, 120)})`,
      );
    }

    // The control: something sour, salty, savoury and fresh gives no hint.
    await open(page, server.origin, 'dishes/new');
    await section.waitFor();
    await formReady(page);
    await addAll(p.covered);
    await section.locator('.taste-needs-covered').waitFor();
    check(
      (await section.locator('.taste-need').count()) === 0 &&
        (await section.locator('.taste-needs-covered').innerText()) === p.covered_line,
      `${label}: with tomatoes, soy sauce, parsley and mushrooms no hint, and it says so`,
    );

    // "Without meat and fish" kept on the device: no meat or fish is suggested.
    const salty = async () =>
      (await section.locator('.taste-need[data-effect="salty"]').innerText()).trim();
    await open(page, server.origin, 'dishes/new');
    await section.waitFor();
    await formReady(page);
    await addAll(p.owners);
    await section.locator('.taste-need').first().waitFor();
    const before = await salty();
    check(
      /bacon|speck|Schwein|pork/i.test(before),
      `${label}: without the filter the salty hint may name cured pork (${before})`,
    );
    await page.evaluate(() => localStorage.setItem('culina.dishes', '{"meatFree":true}'));
    await open(page, server.origin, 'dishes/new');
    await section.waitFor();
    await formReady(page);
    await addAll(p.owners);
    await section.locator('.taste-need').first().waitFor();
    const after = await salty();
    check(
      !/bacon|speck|Schwein|pork|fish|fisch|anchov|sardell/i.test(after) &&
        (await section.innerText()).includes(p.filter),
      `${label}: with "Without meat and fish" set no meat or fish is suggested, and it says so (${after})`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
