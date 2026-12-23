// "Ideas for today" on Today (main idea plus two smaller ones) in a browser, at 360 x 720 in English and German, on an injected clock
// (`?e2e-now=`, 15 May 2026) over the shipped dishes: the shipped cheese soufflé as a favourite cooked on 1 April and an
// own asparagus dish give the section with a proven, a new-but-close and an in-season row; a tap
// opens the dish and the way back finds the same ideas; a reload on the same day gives the same
// ideas; "Other ideas" changes them; a "Not for me" verdict on the close dish keeps it out; the dish
// filter narrows them and a line says so; with nothing known the section shows
// one idea in season, one well-known dish and one quick one, the main idea a main course, each
// with its reason once and its time in minutes; one idea alone has no "Something else"; a filter that
// keeps side dishes alone shows those.
// What it does not prove: a real device's clock (injected), which dish the likeness picks on the
// real content (only that it is a never cooked dish like the favourite), a screen reader.
import { check, watch } from './harness.mjs';
import { layout, putStore } from './editor-helpers.mjs';

const TEXT = {
  en: {
    heading: 'Ideas for today',
    start: [/^In season: .+/, 'A well-known classic', 'For when time is short'],
    meta: /^Main course · .+ · (under 30|30 to 60) min$/,
    proven: 'A favourite, last cooked 6 weeks ago',
    close: /^New, like your .+: .+/,
    season: /^In season: .+/,
    basis: 'The app’s judgement, for Germany.',
    other: 'Other ideas',
    filter: 'Only dishes that fit what you feel like:',
  },
  de: {
    heading: 'Ideen für heute',
    start: [/^Hat Saison: .+/, 'Ein bekannter Klassiker', 'Wenn es schnell gehen soll'],
    meta: /^Hauptgericht · .+ · (unter 30|30 bis 60) Min\.$/,
    proven: 'Ein Favorit, zuletzt gekocht vor 6 Wochen',
    close: /^Neu, ähnlich wie „.+“: .+/,
    season: /^Hat Saison: .+/,
    basis: 'Einschätzung der App, für Deutschland.',
    other: 'Andere Ideen',
    filter: 'Nur Gerichte, die zu deiner Lust passen:',
  },
};

const MAY = '2026-05-15T10:00:00Z';
const FAVOURITE = 'souffle-parmesan';
// The dishes the measure of "Dishes like this" finds like the soufflé on the shipped content.
const LIKE_THE_FAVOURITE = ['macaroni-and-cheese', 'oeufs-brouilles-au-fromage'];
const DISH = 'e2e-asparagus';

const slot = (key, role, id, value) => ({
  key,
  role,
  ref: { kind: 'ingredient', id },
  amount: { value, unit: 'g' },
});

/** Opens Cook fresh on a clock and waits until the ideas are drawn. */
const go = async (page, origin, hash = 'cook') => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store&e2e-now=${MAY}#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  // The ideas are drawn once the catalogue is there.
  await page.locator('.cook-ideas[data-drawn="true"]').waitFor({ state: 'attached' });
};

/** The rows of the ideas: kind, name, reason, course with cuisine and time, and address. */
const ideas = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.idea-main, .cook-ideas-list li')].map((li) => ({
      idea: li.dataset.idea,
      meta: li.querySelector('.idea-meta')?.textContent?.trim(),
      reasons: li.querySelectorAll('.idea-kind, .idea-reason').length,
      name: li.querySelector('.entry-name, .idea-main-name')?.textContent?.trim(),
      reason: li.querySelector('.idea-reason')?.textContent?.replace(/\s+/g, ' ').trim(),
      basis: li.querySelector('.season-basis')?.textContent?.trim(),
      href: li.querySelector('a.idea-cook, a')?.getAttribute('href'),
    })),
  );

const put = async (page, kind, record) => {
  const done = await putStore(page, kind, record);
  check(done === 'ok', `${kind} ${record.id} is stored (${done})`);
};

export const cookIdeas = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px ideas (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-GB',
      timezoneId: 'Europe/Berlin',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const { origin } = server;

    // Nothing cooked and no favourite: one in season, one well known, one quick, no more.
    await go(page, origin);
    const bare = await ideas(page);
    check(
      bare.map((i) => i.idea).join() === 'season,known,quick',
      `${label}: with nothing cooked one in season, one well known, one quick (${bare.map((i) => i.idea)})`,
    );
    check(
      bare.every((i, n) => new RegExp(t.start[n]).test(i.reason ?? '') && i.reasons === 1),
      `${label}: each says its reason once (${bare.map((i) => i.reason)})`,
    );
    check(
      t.meta.test(bare[0]?.meta ?? ''),
      `${label}: the main idea is a main course with its time in minutes (${bare[0]?.meta})`,
    );

    await put(page, 'ingredients', {
      id: 'e2e-green-asparagus',
      name: 'Green asparagus',
      names: { de: { name: 'Grüner Spargel', source: 'e2e' } },
      parentId: 'fdc-168389',
    });
    await put(page, 'dishes', {
      id: DISH,
      name: 'Asparagus with butter',
      portions: 2,
      version: { family: DISH, date: '2026-05-01' },
      slots: [slot('s1', 'main', 'e2e-green-asparagus', 500)],
    });
    await put(page, 'favourites', {
      id: `favourite-shipped-${FAVOURITE}`,
      origin: 'shipped',
      dish: FAVOURITE,
    });
    await put(page, 'cooked', {
      id: `cooked-shipped-${FAVOURITE}`,
      origin: 'shipped',
      dish: FAVOURITE,
      date: '2026-04-01',
    });

    await go(page, origin);
    await page.locator('.cook-ideas-list li').first().waitFor();
    const first = await ideas(page);
    // The craving chips are one row that scrolls inside itself; with the staples offer put away
    // the main idea is whole above the bottom bar at 360 x 720, and the page never scrolls sideways.
    const later = page.locator('.staples-offer-later');
    if ((await later.count()) > 0) await later.click();
    const fit = await page.evaluate(() => {
      const tops = [...document.querySelectorAll('.craving-chips > li')].map(
        (li) => li.getBoundingClientRect().top,
      );
      const row = document.querySelector('.craving-chips');
      const main = document.querySelector('.idea-main')?.getBoundingClientRect();
      const nav = [...document.querySelectorAll('nav')]
        .map((n) => n.getBoundingClientRect())
        .filter((r) => r.height > 0 && r.top > innerHeight / 2)
        .map((r) => r.top);
      return {
        rows: new Set(tops.map(Math.round)).size,
        inside: row !== null && row.scrollWidth > row.clientWidth,
        page: document.documentElement.scrollWidth <= innerWidth,
        bottom: main?.bottom ?? Infinity,
        limit: Math.min(innerHeight, ...nav),
      };
    });
    check(
      fit.rows === 1 && fit.inside && fit.page,
      `${label}: the craving chips are one row scrolling inside itself, the page does not (${JSON.stringify(fit)})`,
    );
    check(
      fit.bottom <= fit.limit,
      `${label}: the main idea is whole above the bottom bar (${fit.bottom} <= ${fit.limit})`,
    );
    // The last chip is reached by keyboard: focus scrolls it into view inside the row.
    await page.locator('.craving-chip').last().focus();
    check(
      await page.evaluate(() => {
        const row = document.querySelector('.craving-chips')?.getBoundingClientRect();
        const last = document.activeElement?.getBoundingClientRect();
        return row !== undefined && last !== undefined && last.right <= row.right + 1;
      }),
      `${label}: the last chip, focused, is scrolled into view`,
    );
    check(
      (await page.locator('.cook-ideas-heading').innerText()).trim() === t.heading,
      `${label}: the section is headed "${t.heading}"`,
    );
    check(
      first.map((i) => i.idea).join() === 'proven,close,season',
      `${label}: proven, new but close and in season in that order (${first.map((i) => i.idea)})`,
    );
    const [proven, close, season] = first;
    check(
      proven?.href === `#/classic/${FAVOURITE}`,
      `${label}: the proven row is the favourite (${proven?.href})`,
    );
    check(
      proven?.reason === t.proven,
      `${label}: the proven reason says "${t.proven}" (${proven?.reason})`,
    );
    check(
      t.close.test(close?.reason ?? ''),
      `${label}: the close row says what it is like (${close?.reason})`,
    );
    check(
      LIKE_THE_FAVOURITE.some((id) => close?.href === `#/classic/${id}`),
      `${label}: the close dish is one the measure finds like the soufflé (${close?.href})`,
    );
    check(
      t.season.test(season?.reason ?? '') && season?.basis === undefined,
      `${label}: the season row names the produce and carries no line about whose judgement it is (${season?.reason})`,
    );
    check(
      (await page.locator('.cook-ideas-filter').isHidden()) === true,
      `${label}: with no filter no line about it`,
    );
    await layout(page, `${label}, Cook with the ideas`);

    // A tap opens the dish; the same day, the same ideas on the way back and after a reload.
    await page.locator(`.cook-ideas a[href="${proven?.href}"]`).first().click();
    await page.waitForURL(/#\/classic\//);
    await page.goBack();
    await page.locator('.cook-ideas-list li').first().waitFor();
    check(
      JSON.stringify(await ideas(page)) === JSON.stringify(first),
      `${label}: the way back shows the same ideas`,
    );
    await go(page, origin);
    await page.locator('.cook-ideas-list li').first().waitFor();
    check(
      JSON.stringify(await ideas(page)) === JSON.stringify(first),
      `${label}: a reload on the same day shows the same ideas`,
    );

    // "Other ideas" draws again, and leaves the dishes it can.
    await page.getByRole('button', { name: t.other }).click();
    const second = await ideas(page);
    check(
      second.some((i, n) => i.href !== first[n]?.href),
      `${label}: "${t.other}" changes the ideas (${first.map((i) => i.name)} -> ${second.map((i) => i.name)})`,
    );
    check(
      (await page
        .getByRole('button', { name: t.other })
        .evaluate((b) => b === document.activeElement)) === true,
      `${label}: the focus stays on "${t.other}"`,
    );

    // "Not for me" on the close dish keeps it out.
    const closeId = (close?.href ?? '').replace('#/classic/', '');
    await put(page, 'verdicts', {
      id: `verdict-shipped-${closeId}`,
      origin: 'shipped',
      dish: closeId,
      verdict: 'not-for-me',
    });
    await go(page, origin);
    await page.locator('.cook-ideas-list li').first().waitFor();
    const judged = await ideas(page);
    check(
      judged.every((i) => i.href !== close?.href),
      `${label}: a "Not for me" dish is no idea (${judged.map((i) => i.name)})`,
    );

    // The one filter narrows them, and a line says so.
    await page.evaluate(() => localStorage.setItem('culina.dishes', '{"course":"main"}'));
    await go(page, origin);
    await page.locator('.idea-main').waitFor();
    const line = (await page.locator('.cook-ideas-filter').innerText()).trim();
    check(line.startsWith(t.filter), `${label}: with a filter a line says "${t.filter}" (${line})`);
    await layout(page, `${label}, Cook with the ideas under a filter`);
    check(
      (await page.locator('.idea-else').count()) === 1,
      `${label}: the main idea has "Something else" while others are left`,
    );

    // One idea alone (the Thai curry): no button that would show it again.
    await page.evaluate(() => localStorage.setItem('culina.dishes', '{"cuisine":"th"}'));
    await go(page, origin);
    await page.locator('.idea-main').waitFor();
    const alone = await ideas(page);
    check(
      alone.length === 1 &&
        (await page.locator('.idea-else').count()) === 0 &&
        (await page.getByRole('button', { name: t.other }).count()) === 0,
      `${label}: a single idea has no "Something else" and no "${t.other}" (${alone.map((i) => i.name)})`,
    );

    // A cuisine with side dishes alone: they are the ideas, and the chips stay.
    await page.evaluate(() => localStorage.setItem('culina.dishes', '{"cuisine":"gb"}'));
    await go(page, origin);
    await page.locator('.idea-main').waitFor();
    check(
      (await ideas(page)).length > 0 && (await page.locator('.craving-chips').isVisible()),
      `${label}: a filter no meal passes still shows ideas and the chips`,
    );

    check(problems.length === 0, `${label}: no console or network problems ${problems.join('; ')}`);
    await context.close();
  }
};
