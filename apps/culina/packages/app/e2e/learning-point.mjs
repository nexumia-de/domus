// One learning point per dish in a browser, at 360 x 720 in English and German
// (docs/behaviour.md#todays-learning-point), on the shipped gratin dauphinois: knife cuts at
// step 1, baking at step 8. The dish page shows the point, cooking shows it at the start and on its
// step, "Not yet" writes nothing and the point stays, "Yes, mark as learned" writes the skill and
// the dish page then shows the next point; with that one learned too the dish shows none.
// What it does not prove: a real device, a screen reader, the other shipped dishes (the choice is
// in test/learning-point.test.ts).
import { readFileSync } from 'node:fs';
import { check, watch, startCooking } from './harness.mjs';
import { layout, listStore } from './editor-helpers.mjs';

const DISH = 'gratin-dauphinois';
const technique = (id) =>
  JSON.parse(
    readFileSync(new URL(`../../engine/data/techniques/${id}.json`, import.meta.url), 'utf8'),
  );
const FIRST = technique('knife-cuts');
const SECOND = technique('bake');

const TEXT = {
  en: {
    heading: "Today's learning point",
    note: (name) => `Technique: ${name}`,
    start: (name, step) => `Today's learning point: ${name}. Watch for it at step ${step}.`,
    ask: 'Got it?',
    yes: 'Yes, mark as learned',
    no: 'Not yet',
    kept: 'Not marked. It stays the learning point of this dish.',
    done: (name) =>
      `Marked as learned: ${name}. Its note is not shown again. Settings can bring it back.`,
    known: 'I know this',
  },
  de: {
    heading: 'Heute lernst du',
    note: (name) => `Technik: ${name}`,
    start: (name, step) => `Heute lernst du: ${name}. Achte darauf in Schritt ${step}.`,
    ask: 'Sitzt?',
    yes: 'Ja, als gelernt markieren',
    no: 'Noch nicht',
    kept: 'Nicht markiert. Es bleibt der Lernpunkt dieses Gerichts.',
    done: (name) =>
      `Als gelernt markiert: ${name}. Der Hinweis erscheint nicht mehr. In den Einstellungen kommt er zurück.`,
    known: 'Das kenne ich',
  },
};

const go = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

const cookToEnd = async (page) => {
  await startCooking(page);
  const next = page.locator('.cook-next');
  for (let i = 0; i < 40 && (await next.isVisible()); i += 1) await next.click();
  await page.locator('.verdict-prompt').waitFor();
};

// The status line at the end is filled once the cooked day is written: wait for it.
const cookedLine = async (page) => {
  const status = page.locator('.cook-body > [role="status"]').first();
  await page.waitForFunction((node) => node?.textContent !== '', await status.elementHandle());
  return status.innerText();
};

export const learningPoint = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px learning point (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const origin = server.origin;
    const first = FIRST.name[lang];
    const second = SECOND.name[lang];
    const block = page.locator('.learning-point');
    const skills = () => listStore(page, 'skills');

    // The dish page: one block with the first technique, why and the sources behind a tap.
    await go(page, origin, `classic/${DISH}`);
    await block.waitFor();
    check(
      (await block.getByRole('heading', { level: 2 }).innerText()) === t.heading &&
        (await block.getByRole('heading', { level: 3 }).innerText()) === t.note(first),
      `${label}: the dish page shows "${t.heading}" with ${first}`,
    );
    check(
      (await block.locator('.point-note > p').first().innerText()) === FIRST.watch[lang] &&
        (await block.locator('.point-more').getAttribute('open')) === null &&
        (await page.locator('.learning-point').count()) === 1,
      `${label}: the watch note, why and sources behind a tap, one block`,
    );
    await block.locator('.point-more summary').click();
    const more = await block.locator('.point-more').innerText();
    check(
      more.includes(FIRST.why[lang]) && more.includes(FIRST.sources[0].title),
      `${label}: why and the source with its level`,
    );
    const outside = await page.locator('.recipe-block').first().boundingBox();
    const at = await block.boundingBox();
    check(
      outside !== null && at !== null && at.y >= outside.y + outside.height - 1,
      `${label}: the block stands under the ingredients`,
    );
    await layout(page, `${label}, dish page`);

    // Cooking: the line at the start, the mark on the note of step 1, none on step 8.
    await go(page, origin, `classic/${DISH}/cook`);
    await startCooking(page);
    await page.locator('.cook-step').waitFor();
    check(
      (await page.locator('.learning-start').innerText()) === t.start(first, 1),
      `${label}: cooking starts with "${t.start(first, 1)}"`,
    );
    const mark = page.locator('.technique-note .note-today');
    check(
      (await mark.count()) === 1 && (await mark.textContent()) === t.heading,
      `${label}: the note of step 1 is marked as today's point`,
    );
    await layout(page, `${label}, step 1`);
    const bar = await page.locator('.cook-next').boundingBox();
    const nav = await page.locator('.app-nav').boundingBox();
    check(
      bar !== null && bar.y + bar.height <= (nav?.y ?? 720) + 1,
      `${label}: Next stays above the bottom navigation with the line and the note`,
    );
    await page.locator('.cook-next').click();
    check(
      (await page.locator('.learning-start').count()) === 0,
      `${label}: the line is on the first step only`,
    );
    for (let i = 0; i < 6; i += 1) await page.locator('.cook-next').click();
    await page.locator('.technique-note[data-technique="bake"]').waitFor({ state: 'attached' });
    check(
      (await page.locator('.technique-note .note-today').count()) === 0,
      `${label}: the other technique's note is not marked`,
    );

    // The end: "Got it?"; "Not yet" writes nothing.
    await page.locator('.cook-next').click();
    await page.locator('.learning-end').waitFor();
    check(
      (await page.locator('.learning-ask').innerText()) === t.ask &&
        (await page.locator('.learning-name').innerText()) === first,
      `${label}: the end asks "${t.ask}" about ${first}`,
    );
    for (const name of [t.yes, t.no]) {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox();
      check(
        box !== null && box.width >= 44 && box.height >= 44,
        `${label}: "${name}" is at least 44 x 44 (${JSON.stringify(box)})`,
      );
    }
    check(
      (await page.locator('.verdict-prompt').count()) === 1,
      `${label}: the verdict prompt is there too`,
    );
    await layout(page, `${label}, the end`);
    // Answering leaves the rest of the end as it was: the cooked line, a verdict line being typed.
    const cooked = await cookedLine(page);
    await page.locator('.verdict-note').fill('Crisp edges');
    await page.getByRole('button', { name: t.no, exact: true }).click();
    await page.locator('.learning-answer').waitFor();
    check(
      cooked !== '' &&
        (await page.locator('.cook-body > [role="status"]').first().innerText()) === cooked &&
        (await page.locator('.verdict-note').inputValue()) === 'Crisp edges',
      `${label}: answering keeps "${cooked}" and the verdict line being typed`,
    );
    check(
      (await page.locator('.learning-answer').innerText()) === t.kept &&
        (await page.locator('.learning-end').count()) === 0 &&
        (await skills()).length === 0,
      `${label}: "${t.no}" writes nothing and says so`,
    );
    await go(page, origin, `classic/${DISH}`);
    await block.waitFor();
    check(
      (await block.getByRole('heading', { level: 3 }).innerText()) === t.note(first),
      `${label}: the same point stays on the dish page`,
    );

    // "Yes" writes the skill; the dish page shows the next point.
    await go(page, origin, `classic/${DISH}/cook`);
    await startCooking(page);
    await cookToEnd(page);
    await cookedLine(page);
    await page.locator('.verdict-note').fill('Crisp edges');
    await page.getByRole('button', { name: t.yes, exact: true }).click();
    await page.locator('.learning-answer').waitFor();
    check(
      (await page.locator('.cook-body > [role="status"]').first().innerText()) !== '' &&
        (await page.locator('.verdict-note').inputValue()) === 'Crisp edges',
      `${label}: "${t.yes}" keeps the cooked line and the verdict line being typed`,
    );
    const written = await skills();
    check(
      written.length === 1 && written[0].technique === 'knife-cuts' && written[0].learned === true,
      `${label}: "${t.yes}" writes the skill (${JSON.stringify(written)})`,
    );
    check(
      (await page.locator('.learning-answer').innerText()) === t.done(first),
      `${label}: the answer says what was marked`,
    );
    await go(page, origin, `classic/${DISH}`);
    await block.waitFor();
    check(
      (await block.getByRole('heading', { level: 3 }).innerText()) === t.note(second),
      `${label}: the dish page now shows ${second}`,
    );

    // Cooking again: the line points to step 8; "I know this" there leaves no point.
    await go(page, origin, `classic/${DISH}/cook`);
    await startCooking(page);
    await page.locator('.cook-step').waitFor();
    check(
      (await page.locator('.learning-start').innerText()) === t.start(second, 8),
      `${label}: the next time cooking starts with the next point at step 8`,
    );
    for (let i = 0; i < 7; i += 1) await page.locator('.cook-next').click();
    check(
      (await page.locator('.technique-note .note-today').count()) === 1,
      `${label}: the note of step 8 is marked`,
    );
    await page.locator('.cook-learn > summary').click();
    await page.getByRole('button', { name: t.known, exact: true }).click();
    await page.getByRole('button', { name: t.known, exact: true }).waitFor({ state: 'detached' });
    await go(page, origin, `classic/${DISH}`);
    await page.locator('.recipe-block').first().waitFor();
    check(
      (await page.locator('.learning-point').count()) === 0 &&
        !(await page.locator('main').innerText()).includes(t.heading),
      `${label}: with both learned the dish shows no learning point, no section, no sentence`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
