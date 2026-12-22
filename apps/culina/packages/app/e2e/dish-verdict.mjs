// The day for a shipped dish and the verdict after cooking in a browser, at 360 x 720 in English and
// German (docs/behaviour.md#verdict-after-cooking): cook a shipped dish to the end, choose "Good"
// with a note, the page shows it as one quiet line, a reload keeps it; change it (the new verdict
// replaces the old one, the note with it); "Skip" writes nothing; "Cooked today" on a frame's page
// asks too. The targets are at least 44 px.
// What it does not prove: a real device, a screen reader, two tabs, the export (test/notebook-
// verdicts.test.ts).
import { check, watch, startCooking } from './harness.mjs';
import { layout, listStore } from './editor-helpers.mjs';

const TEXT = {
  en: {
    heading: 'How was it?',
    good: 'Good',
    okay: 'Okay',
    no: 'Not for me',
    skip: 'Skip',
    note: 'A line about it (optional)',
    kept: 'Kept.',
    last: (v, n) => (n === undefined ? `Last time: ${v}` : `Last time: ${v} – ${n}`),
    change: 'Change',
    today: 'Cooked today',
    word: { good: 'good', okay: 'okay', 'not-for-me': 'not for me' },
  },
  de: {
    heading: 'Wie war es?',
    good: 'Gut',
    okay: 'Geht so',
    no: 'Nichts für mich',
    skip: 'Überspringen',
    note: 'Eine Zeile dazu (optional)',
    kept: 'Gespeichert.',
    last: (v, n) => (n === undefined ? `Letztes Mal: ${v}` : `Letztes Mal: ${v} – ${n}`),
    change: 'Ändern',
    today: 'Heute gekocht',
    word: { good: 'gut', okay: 'geht so', 'not-for-me': 'nichts für mich' },
  },
};

const SHIPPED = 'gratin-dauphinois';
const FRAME = 'tacos';

const go = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

/** Cooks the page's dish to its end with Next and Finish. */
const cookToEnd = async (page) => {
  await startCooking(page);
  const next = page.locator('.cook-next');
  for (let i = 0; i < 40 && (await next.isVisible()); i += 1) await next.click();
  await page.locator('.verdict-prompt').waitFor();
};

export const dishVerdict = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px verdict (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const origin = server.origin;
    const line = () => page.locator('.dish-verdict-line');

    // Cook a shipped dish to the end: the day is kept, the prompt is there.
    await go(page, origin, `classic/${SHIPPED}/cook`);
    await cookToEnd(page);
    check(
      (await page.locator('.verdict-heading').innerText()) === t.heading,
      `${label}: the end asks "${t.heading}"`,
    );
    for (const name of [t.good, t.okay, t.no, t.skip]) {
      const box = await page.getByRole('button', { name, exact: true }).boundingBox();
      check(
        box !== null && box.width >= 44 && box.height >= 44,
        `${label}: "${name}" is at least 44 x 44 (${JSON.stringify(box)})`,
      );
    }
    await layout(page, `${label}, the end of cooking`);
    const cooked = await listStore(page, 'cooked');
    check(
      cooked.length === 1 && cooked[0].origin === 'shipped' && cooked[0].dish === SHIPPED,
      `${label}: the day is kept for the shipped dish (${JSON.stringify(cooked)})`,
    );
    check(
      (await listStore(page, 'verdicts')).length === 0,
      `${label}: nothing is written before a choice`,
    );

    // "Good" with a note.
    await page.getByLabel(t.note).fill('less salt');
    await page.getByRole('button', { name: t.good, exact: true }).click();
    await page.getByText(t.kept, { exact: true }).waitFor();
    let verdicts = await listStore(page, 'verdicts');
    check(
      verdicts.length === 1 &&
        verdicts[0].verdict === 'good' &&
        verdicts[0].note === 'less salt' &&
        verdicts[0].origin === 'shipped',
      `${label}: one record, good, with the note (${JSON.stringify(verdicts)})`,
    );

    // The page shows it, a reload keeps it.
    await go(page, origin, `classic/${SHIPPED}`);
    await line().waitFor();
    check(
      (await line().innerText()) === t.last(t.word.good, 'less salt'),
      `${label}: the page says "${await line().innerText()}"`,
    );
    await layout(page, `${label}, shipped dish page with the verdict`);
    await go(page, origin, `classic/${SHIPPED}`);
    await line().waitFor();
    check(
      (await line().innerText()) === t.last(t.word.good, 'less salt'),
      `${label}: a reload keeps it`,
    );

    // Change it: the new verdict replaces the old one, the note with it.
    await page.getByRole('button', { name: t.change, exact: true }).click();
    check(
      (await page.getByLabel(t.note).inputValue()) === 'less salt',
      `${label}: Change opens the prompt with the note filled in`,
    );
    await page.getByLabel(t.note).fill('');
    await page.getByRole('button', { name: t.okay, exact: true }).click();
    await line().waitFor();
    await page.waitForFunction(
      (want) => document.querySelector('.dish-verdict-line')?.textContent === want,
      t.last(t.word.okay),
    );
    verdicts = await listStore(page, 'verdicts');
    check(
      verdicts.length === 1 && verdicts[0].verdict === 'okay' && verdicts[0].note === undefined,
      `${label}: still one record, okay, no note (${JSON.stringify(verdicts)})`,
    );

    // "Skip" writes nothing: a frame cooked to the end.
    await go(page, origin, `classic/${FRAME}/cook`);
    await cookToEnd(page);
    await page.getByRole('button', { name: t.skip, exact: true }).click();
    await page.locator('.verdict-prompt').waitFor({ state: 'detached' });
    check(
      (await listStore(page, 'verdicts')).length === 1 &&
        (await listStore(page, 'cooked')).length === 2,
      `${label}: skipping writes no verdict; the frame has its day`,
    );

    // "Cooked today" on a page asks too.
    await go(page, origin, `classic/${FRAME}`);
    await page.getByRole('button', { name: t.today, exact: true }).click();
    await page.locator('.verdict-prompt').waitFor();
    await page.getByRole('button', { name: t.no, exact: true }).click();
    await page.waitForFunction(
      (want) => document.querySelector('.dish-verdict-line')?.textContent === want,
      t.last(t.word['not-for-me']),
    );
    check(
      (await listStore(page, 'verdicts')).length === 2,
      `${label}: "${t.today}" asks and "${t.no}" is kept`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
