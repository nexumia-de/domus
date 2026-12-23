// A verdict given on a dish's page marks the dish as cooked today (docs/behaviour.md#verdict-after-
// cooking, issue 258), at 360 x 720 in English and German on an injected clock: "Good" on a page
// never marked sets both lines and writes one record of each kind; one Undo takes back both, with
// the focus on the sentence that says so; a dish cooked on an earlier day gets its earlier day and
// verdict back; a dish marked with "Cooked today" is not marked twice and keeps the day after Undo;
// another action takes the Undo away. The day is the device's (New York late in the evening, Berlin
// after midnight, where the UTC day differs).
// What it does not prove: a real phone's clock, a screen reader reading the toast, two tabs.
import { check, watch } from './harness.mjs';
import { layout, listStore } from './editor-helpers.mjs';

const TEXT = {
  en: {
    give: 'Give a verdict',
    change: 'Change',
    good: 'Good',
    okay: 'Okay',
    none: 'Not marked as cooked yet.',
    noVerdict: 'No verdict yet.',
    lastGood: 'Last time: good',
    lastOkay: 'Last time: okay',
    both: 'Kept, and marked as cooked today.',
    only: 'Verdict kept.',
    undo: 'Undo',
    undone: 'Undone.',
    today: 'Cooked today',
    remove: 'Remove the verdict',
    zone: 'America/New_York',
    // 23:30 on 23 Dec and 20:00 on 24 Dec in New York.
    first: ['2026-12-24T04:30:00Z', '2026-12-23', 'Last cooked: 23 Dec 2026'],
    second: ['2026-12-25T01:00:00Z', '2026-12-24', 'Last cooked: 24 Dec 2026'],
  },
  de: {
    give: 'Urteil geben',
    change: 'Ändern',
    good: 'Gut',
    okay: 'Geht so',
    none: 'Noch nicht als gekocht vermerkt.',
    noVerdict: 'Noch kein Urteil.',
    lastGood: 'Letztes Mal: gut',
    lastOkay: 'Letztes Mal: geht so',
    both: 'Gespeichert und als heute gekocht vermerkt.',
    only: 'Urteil gespeichert.',
    undo: 'Rückgängig',
    undone: 'Rückgängig gemacht.',
    today: 'Heute gekocht',
    remove: 'Urteil entfernen',
    zone: 'Europe/Berlin',
    // 00:30 on 24 Dec and 00:30 on 25 Dec in Berlin.
    first: ['2026-12-23T23:30:00Z', '2026-12-24', 'Zuletzt gekocht: 24.12.2026'],
    second: ['2026-12-24T23:30:00Z', '2026-12-25', 'Zuletzt gekocht: 25.12.2026'],
  },
};
const DISH = 'ratatouille';

export const dishVerdictToday = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px verdict marks today (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      timezoneId: t.zone,
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const go = async (now) => {
      await page.goto('about:blank');
      await page.goto(`${server.origin}/?no-sw&e2e-store&e2e-now=${now}#/classic/${DISH}`);
      await page.locator('.recipe-line').first().waitFor();
    };
    const button = (name) => page.getByRole('button', { name, exact: true });
    const lines = async () => [
      await page.locator('.dish-cooked-line').innerText(),
      await page.locator('.dish-verdict-line').innerText(),
    ];
    const toast = page.locator('.fr-toast-text');
    const judge = async (open, verdict) => {
      await button(open).click();
      await button(verdict).click();
      await page.locator('.verdict-prompt').waitFor({ state: 'detached' });
      await toast.waitFor();
    };
    const undo = async () => {
      await button(t.undo).click();
      await page.waitForFunction(
        (want) => document.activeElement?.textContent === want,
        t.undone,
        { timeout: 5000 },
      );
    };
    const same = (got, want) => JSON.stringify(got) === JSON.stringify(want);

    const [firstNow, firstDay, firstLine] = t.first;
    await go(firstNow);
    check(same(await lines(), [t.none, t.noVerdict]), `${label}: control: neither is kept`);

    await judge(t.give, t.good);
    check(
      same(await lines(), [firstLine, t.lastGood]) && (await toast.innerText()) === t.both,
      `${label}: "${t.good}" sets the day and the verdict and says so (${await lines()})`,
    );
    const cooked = await listStore(page, 'cooked');
    check(
      cooked.length === 1 &&
        cooked[0].date === firstDay &&
        (await listStore(page, 'verdicts')).length === 1,
      `${label}: one record of each kind, the device's day ${firstDay} (${JSON.stringify(cooked)})`,
    );
    check(
      await page.evaluate(() => document.activeElement?.classList.contains('dish-verdict-line')),
      `${label}: the focus is on the verdict's line`,
    );
    const target = await button(t.undo).boundingBox();
    check(target.width >= 44 && target.height >= 44, `${label}: "${t.undo}" is at least 44 x 44`);
    await layout(page, label);
    await undo();
    check(
      same(await lines(), [t.none, t.noVerdict]) &&
        (await listStore(page, 'cooked')).length === 0 &&
        (await listStore(page, 'verdicts')).length === 0,
      `${label}: one Undo takes back both (${await lines()})`,
    );

    // Judged on the first day; on the next one another verdict, and Undo.
    await judge(t.give, t.good);
    const [secondNow, , secondLine] = t.second;
    await go(secondNow);
    check(same(await lines(), [firstLine, t.lastGood]), `${label}: a reload keeps both`);
    await judge(t.change, t.okay);
    check(
      same(await lines(), [secondLine, t.lastOkay]),
      `${label}: a verdict on a later day is that day's (${await lines()})`,
    );
    await undo();
    check(
      same(await lines(), [firstLine, t.lastGood]),
      `${label}: Undo brings back the earlier day and verdict (${await lines()})`,
    );

    // "Cooked today" asks for the verdict: the day is not marked twice, Undo leaves it.
    await button(t.today).click();
    await button(t.okay).click();
    await toast.waitFor();
    check((await toast.innerText()) === t.only, `${label}: marked before, only the verdict is said`);
    await undo();
    check(
      same(await lines(), [secondLine, t.lastGood]) &&
        (await listStore(page, 'cooked')).length === 1,
      `${label}: Undo takes back the verdict and leaves the day marked by hand (${await lines()})`,
    );

    // What is done after the verdict is not taken back by its Undo: the Undo goes.
    await judge(t.change, t.okay);
    await button(t.remove).click();
    await page.waitForFunction(
      (want) => document.querySelector('.dish-verdict-line')?.textContent === want,
      t.noVerdict,
    );
    check(
      same(await lines(), [secondLine, t.noVerdict]) &&
        (await page.locator('.fr-toast-action').count()) === 0,
      `${label}: "${t.remove}" ends the Undo (${await lines()})`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
