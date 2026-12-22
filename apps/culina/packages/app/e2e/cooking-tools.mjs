// The cooking mode's tools in a browser at 360 x 720 (docs/behaviour.md#the-cooking-mode), on the
// shipped gratin dauphinois (step 8 bakes 40 to 45 minutes): "Get ready" with ticks that are never
// stored, the step text as the largest text with "You use" above the learning line, a timer that
// survives moving between steps, can be paused and cancelled and ends in a banner, and the sheet
// "Something off?". The clock is the browser's own fake one (page.clock), so 40 minutes pass at once.
// What it does not prove: a real vibration or sound (no device), a throttled background tab.
import { check, watch, startCooking } from './harness.mjs';
import { layout, listStore } from './editor-helpers.mjs';

const DISH = 'gratin-dauphinois';

const TEXT = {
  en: {
    ready: 'Get ready',
    start: 'Start cooking',
    timed: 'Timed steps: 40 min',
    startTimer: 'Start timer: 40 min',
    left: '40:00 left',
    done: 'Potato gratin, Dauphiné style: the timer of step 8 is done.',
    go: 'To the step',
    ok: 'OK',
    off: 'Something off?',
    salty: 'Too salty',
    saltyLine: 'Add more of the unsalted base',
  },
  de: {
    ready: 'Bereit machen',
    start: 'Kochen starten',
    timed: 'Schritte mit Zeit: 40 Min.',
    startTimer: 'Timer starten: 40 Min.',
    left: 'noch 40:00',
    done: 'Kartoffelgratin nach Dauphiné-Art: Der Timer von Schritt 8 ist abgelaufen.',
    go: 'Zum Schritt',
    ok: 'OK',
    off: 'Stimmt etwas nicht?',
    salty: 'Zu salzig',
    saltyLine: 'Mehr von der ungesalzenen Basis',
  },
};

const heading = (page) => page.locator('.cook-body h2').first();
const size = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((node) => parseFloat(getComputedStyle(node).fontSize));

export const cookingTools = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px cooking tools (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await page.clock.install({ time: new Date('2026-12-20T12:00:00Z') });
    await page.goto(`${server.origin}/?no-sw&e2e-store#/classic/${DISH}/cook`);

    // Get ready: every ingredient with its amount, tickable, the total time, the one way on.
    await page.locator('.cook-ready').waitFor();
    check(
      (await heading(page).innerText()) === t.ready,
      `${label}: the first screen is "${t.ready}"`,
    );
    check(
      (await page.locator('.cook-prev').isHidden()) &&
        (await page.locator('.cook-progress').count()) === 1,
      `${label}: Get ready has no Back and Next, only "${t.start}"`,
    );
    const lines = page.locator('.cook-ready-line');
    check(
      (await lines.count()) >= 4,
      `${label}: Get ready lists the ingredients (${await lines.count()})`,
    );
    check(
      (await page.locator('.cook-ready-line .recipe-amount').count()) >= 4,
      `${label}: each line has its amount`,
    );
    check(
      (await page.locator('.cook-facts').innerText()) === t.timed,
      `${label}: the total of the timed steps (${await page.locator('.cook-facts').innerText()})`,
    );
    await lines.first().locator('input').check();
    check(
      (await lines.first().evaluate((n) => n.classList.contains('cook-ready-done'))) === true,
      `${label}: a ticked line is marked`,
    );
    check(
      (await listStore(page, 'stock')).length === 0,
      `${label}: ticking writes nothing to the stock`,
    );
    await layout(page, `${label}, Get ready`);
    await startCooking(page);

    // Step 1: text largest, "You use" before the learning line.
    check((await heading(page).innerText()).includes('1'), `${label}: Start cooking opens step 1`);
    const textSize = await size(page, '.cook-step-text');
    const otherSize = await size(page, '.cook-uses .recipe-line');
    check(
      textSize > otherSize && textSize >= 22,
      `${label}: the step text is the largest (${textSize} > ${otherSize})`,
    );
    const uses = await page.locator('.cook-uses').boundingBox();
    const learn = await page.locator('.cook-learn').boundingBox();
    check(
      uses !== null &&
        learn !== null &&
        uses.y < learn.y &&
        (await page.locator('.cook-learn[open]').count()) === 0,
      `${label}: "You use" comes before the closed learning line`,
    );
    check(
      (await page.locator('.cook-uses .recipe-amount').count()) >= 1,
      `${label}: the step shows amounts`,
    );
    await layout(page, `${label}, step 1`);
    await page.locator('.cook-prev').click();
    check(
      (await heading(page).innerText()) === t.ready,
      `${label}: Back from step 1 returns to Get ready`,
    );
    await startCooking(page);

    // The timer at step 8.
    for (let i = 0; i < 7; i += 1) await page.locator('.cook-next').click();
    await page.getByRole('button', { name: t.startTimer }).click();
    await page.getByText(t.left).waitFor();
    check(true, `${label}: the timer runs at its step (${t.left})`);
    await page.locator('.cook-next').click();
    const chip = page.locator('.cook-timer-chip');
    await chip.waitFor();
    check(
      /8/.test(await chip.innerText()) && (await page.locator('.cook-timer').count()) === 0,
      `${label}: at step 9 a bar shows the running timer of step 8 (${await chip.innerText()})`,
    );
    await layout(page, `${label}, timer bar`);
    await chip.click();
    check(
      (await heading(page).innerText()).includes('8') &&
        (await page.locator('.cook-timer-chip').count()) === 0,
      `${label}: the bar returns to the step`,
    );
    await page.locator('.cook-timer button').first().click();
    check(
      (await page.locator('.cook-timer-clock').innerText()).includes(':'),
      `${label}: pausing keeps the time`,
    );
    await page.locator('.cook-timer button').first().click();
    await page.locator('.cook-timer button').nth(1).click();
    check(
      (await page.locator('.cook-timer-clock').count()) === 0 &&
        (await page.locator('.cook-timer-start').count()) === 1,
      `${label}: cancelling brings the start button back`,
    );

    // The end, on another screen: the timer started here rings on Today, with the dish and the step,
    // and a tap on the banner goes back to the step. The banner is the shell's, so it shows on every screen.
    await page.locator('.cook-timer-start').click();
    await page.evaluate(() => {
      window.location.hash = '#/cook';
    });
    await page.locator('.cook-steps').waitFor({ state: 'detached' });
    check(true, `${label}: the cooking screen is left for Today`);
    await page.clock.fastForward('41:00');
    await page.locator('.timer-banner').waitFor();
    check(
      (await page.locator('.timer-banner .fr-banner-text').innerText()) === t.done &&
        (await page.locator('.timer-banner').getAttribute('role')) === 'alert',
      `${label}: the end shows a banner on Today: ${t.done}`,
    );
    await layout(page, `${label}, timer banner on Today`);
    await page.getByRole('button', { name: t.go }).click();
    await page.locator('.cook-body h2').first().waitFor();
    check(
      (await heading(page).innerText()).includes('8') &&
        (await page.locator('.cook-timer').count()) === 1,
      `${label}: "${t.go}" returns to step 8`,
    );
    check(
      (await page.locator('.timer-banner').count()) === 1,
      `${label}: the banner stays on the cooking screen`,
    );
    await page.locator('.timer-banner').getByRole('button', { name: t.ok }).click();
    check((await page.locator('.timer-banner').count()) === 0, `${label}: the banner is dismissed`);

    // Something off?
    await page.getByRole('button', { name: t.off }).click();
    const sheet = page.locator('.cook-rescue-sheet');
    check(await sheet.evaluate((n) => n.open), `${label}: "${t.off}" opens the sheet`);
    check((await sheet.locator('details').count()) === 11, `${label}: eleven cases`);
    await sheet.locator('summary', { hasText: t.salty }).click();
    check(
      (await sheet.locator('details[open]').innerText()).includes(t.saltyLine),
      `${label}: a case shows its lines`,
    );
    await layout(page, `${label}, rescue sheet`);
    await sheet.locator('.filter-sheet-close').click();
    check(!(await sheet.evaluate((n) => n.open)), `${label}: the sheet closes`);

    check(problems.length === 0, `${label}: no console or network problems ${problems.join('; ')}`);
    await context.close();
  }
};
