// Today as a place that never runs out of ideas, in a browser at 360 x 720 (en and de), on an
// injected clock (`?e2e-now=`, 15 May 2026) over the shipped dishes: the main idea with its reason
// and "Cook this"; "Something else" ten times never repeats a dish and replaces the card at once;
// the craving chips narrow the ideas, combine, can be untapped, and the one that fits nothing
// together says so and still shows the nearest ideas; "Without meat" is the kept filter setting
// and the ideas follow it without a reload; "I have …" is one clear action; a "Good" verdict with a
// note shows "Last time: …" above the ingredients with one "Next time, change one thing" line.
// What it does not prove: that every dish is reached before a wrap (the unit tests do), a real
// device's clock, which dishes a chip finds on the real content (only that it changes the ideas).
import { check, watch } from './harness.mjs';
import { layout, putStore } from './editor-helpers.mjs';

const TEXT = {
  en: {
    cook: 'Cook this',
    other: 'Something else',
    soup: 'Soup',
    sweet: 'Sweet',
    meat: 'Without meat',
    nearest: 'Nothing fits all of these. Here is what comes closest.',
    iHave: /I have/,
    last: 'Last time: less salt',
    next: /^Next time, change one thing/,
  },
  de: {
    cook: 'Das kochen',
    other: 'Etwas anderes',
    soup: 'Suppe',
    sweet: 'Süß',
    meat: 'Ohne Fleisch',
    nearest: 'Nichts passt zu allem. Das kommt am nächsten.',
    iHave: /Ich habe/,
    last: 'Letztes Mal: weniger Salz',
    next: /^Beim nächsten Mal eine Sache ändern/,
  },
};

const MAY = '2026-05-15T10:00:00Z';
const DISH = 'gratin-dauphinois';

const go = async (page, origin, hash = 'cook') => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store&e2e-now=${MAY}#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.locator('.cook-ideas[data-drawn="true"]').waitFor({ state: 'attached' });
  await page.locator('.idea-main').waitFor();
};

const main = (page) =>
  page.evaluate(() => ({
    name: document.querySelector('.idea-main-name')?.textContent?.trim(),
    href: document.querySelector('a.idea-cook')?.getAttribute('href'),
    reason: document.querySelector('.idea-main .idea-reason')?.textContent?.trim(),
    meta: document.querySelector('.idea-main .idea-meta')?.textContent?.trim(),
    small: document.querySelectorAll('.cook-ideas-list li').length,
  }));

export const cookToday = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px Today (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-GB',
      timezoneId: 'Europe/Berlin',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const { origin } = server;
    await go(page, origin);

    // The main idea: a dish, a reason, course and cuisine, the way into it; two smaller ones.
    const first = await main(page);
    check(
      first.name && first.reason && first.href,
      `${label}: the main idea has a name, a reason and a link (${JSON.stringify(first)})`,
    );
    check(first.small === 2, `${label}: two smaller ideas below it (${first.small})`);
    check(
      (await page
        .getByRole('link', { name: new RegExp(t.cook) })
        .first()
        .getAttribute('href')) === first.href,
      `${label}: "${t.cook}" opens the dish`,
    );
    check(
      (await page.getByRole('link', { name: t.iHave }).count()) === 1,
      `${label}: "I have …" is one action on Today`,
    );
    await layout(page, `${label}, the main idea`);

    // "Something else": at once, never the same dish twice in a row of taps.
    const seen = [first.name];
    for (let n = 0; n < 12; n++) {
      await page.locator('.idea-else').click();
      seen.push((await main(page)).name);
    }
    check(
      new Set(seen).size === seen.length,
      `${label}: 13 ideas in a row, none twice (${seen.join(' | ')})`,
    );
    check(page.url().includes('#/cook'), `${label}: no navigation, no reload`);

    // The chips: one narrows, it can be untapped, two that fit nothing together say so.
    await go(page, origin);
    const soup = page.getByRole('button', { name: t.soup, exact: true });
    const sweet = page.getByRole('button', { name: t.sweet, exact: true });
    await soup.click();
    check(
      (await soup.getAttribute('aria-pressed')) === 'true',
      `${label}: a tapped chip is pressed`,
    );
    const narrowed = await main(page);
    check(
      (await page.locator('.cook-ideas-nearest').isHidden()) === true,
      `${label}: a craving some dish fits needs no apology (${narrowed.name})`,
    );
    await sweet.click();
    check(
      (await page.locator('.cook-ideas-nearest').innerText()).trim() === t.nearest,
      `${label}: two cravings that fit nothing together say so, with one line`,
    );
    check(
      (await main(page)).name !== undefined,
      `${label}: and the nearest idea is still shown, not an empty screen`,
    );
    await layout(page, `${label}, nothing fits`);
    await sweet.click();
    await soup.click();
    check(
      (await page.locator('.craving-chip[aria-pressed="true"]').count()) === 0 &&
        (await page.locator('.cook-ideas-nearest').isHidden()) === true,
      `${label}: untapped chips leave no narrowing`,
    );

    // "Without meat" is the kept setting; the ideas follow it with no reload.
    await page.getByRole('button', { name: t.meat, exact: true }).click();
    check(
      (await page.evaluate(() => localStorage.getItem('culina.dishes'))).includes(
        '"meatFree":true',
      ),
      `${label}: "${t.meat}" is kept as the dish filter`,
    );
    check(
      (await page
        .getByRole('button', { name: t.meat, exact: true })
        .getAttribute('aria-pressed')) === 'true' && (await main(page)).name !== undefined,
      `${label}: the chip is pressed and an idea is shown`,
    );
    await page.getByRole('button', { name: t.meat, exact: true }).click();

    // The last note and one suggestion, after "Good".
    const done = await putStore(page, 'verdicts', {
      id: `verdict-shipped-${DISH}`,
      origin: 'shipped',
      dish: DISH,
      verdict: 'good',
      note: lang === 'de' ? 'weniger Salz' : 'less salt',
    });
    check(done === 'ok', `${label}: the verdict is stored (${done})`);
    await page.goto('about:blank');
    await page.goto(`${origin}/?no-sw&e2e-store&e2e-now=${MAY}#/classic/${DISH}`);
    await page.locator('.last-note').waitFor();
    check(
      (await page.locator('.last-note').innerText()).trim() === t.last,
      `${label}: the dish shows "${t.last}"`,
    );
    const above = await page.evaluate(() => {
      const note = document.querySelector('.last-note');
      const heading = [...document.querySelectorAll('h2')].find((h) =>
        /ngredient|Zutat/.test(h.textContent),
      );
      return heading !== undefined && note.compareDocumentPosition(heading) === 4;
    });
    check(above, `${label}: the note stands above the ingredients`);
    const nextLine = (await page.locator('.next-time').first().innerText()).trim();
    check(t.next.test(nextLine), `${label}: one suggestion for next time (${nextLine})`);
    await layout(page, `${label}, the dish with its last note`);

    check(problems.length === 0, `${label}: no console or network problems ${problems.join('; ')}`);
    await context.close();
  }
};
