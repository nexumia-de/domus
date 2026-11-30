// "In season now" on a dish page in a browser, at 360 x 720 in English and German, on an injected
// clock (`?e2e-now=`): an own dish of the cook's own green asparagus (an ingredient of the notebook
// below the catalogue's asparagus; with butter, which has no season, and optional strawberries,
// which are not counted) shows the line with the words that say whose judgement it is in May and
// no line in November; a shipped dish (gratin dauphinois) names its potatoes in
// August and nothing in November, when they come from store.
// What it does not prove: that a month of the table is right (the table is the app's judgement,
// docs/season-table.md), a real device's clock (the clock is injected), a screen reader.
import { check, watch } from './harness.mjs';
import { layout, putStore } from './editor-helpers.mjs';

const TEXT = {
  en: {
    may: 'In season now: Asparagus',
    august: 'In season now: Potatoes',
    basis: 'The app’s judgement, for Germany.',
  },
  de: {
    may: 'Hat jetzt Saison: Spargel',
    august: 'Hat jetzt Saison: Kartoffeln',
    basis: 'Einschätzung der App, für Deutschland.',
  },
};

const MAY = '2026-05-15T10:00:00Z';
const AUGUST = '2026-08-15T10:00:00Z';
const NOVEMBER = '2026-11-15T10:00:00Z';
const DISH = 'e2e-asparagus';
const SHIPPED = 'gratin-dauphinois';

/** An ingredient of the notebook below a catalogue ingredient. */
const own = (id, en, de, parentId) => ({
  id,
  name: en,
  names: { de: { name: de, source: 'e2e' } },
  parentId,
});

const slot = (key, role, id, value, optional) => ({
  key,
  role,
  ref: { kind: 'ingredient', id },
  amount: { value, unit: 'g' },
  ...(optional ? { optional: true } : {}),
});

/** Opens a dish page fresh on a clock and waits until its ingredient lines have their names. */
const go = async (page, origin, now, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store&e2e-now=${now}#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.waitForFunction(() => {
    const names = [...document.querySelectorAll('.dish-results .recipe-name')];
    return names.length > 0 && names.every((n) => !/^fdc-/.test(n.textContent ?? ''));
  });
};

const lineText = async (page) =>
  (await page.locator('.season-line').count()) === 0
    ? undefined
    : (await page.locator('.season-line').innerText()).replace(/\s+/g, ' ').trim();

export const dishSeason = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px in season (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-GB',
      timezoneId: 'Europe/Berlin',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const { origin } = server;

    await go(page, origin, MAY, `classic/${SHIPPED}`);
    for (const record of [
      own('e2e-green-asparagus', 'Green asparagus', 'Grüner Spargel', 'fdc-168389'),
      own('e2e-butter', 'Farm butter', 'Bauernbutter', 'fdc-173410'),
      own('e2e-strawberry', 'Garden strawberries', 'Gartenerdbeeren', 'fdc-167762'),
    ])
      await putStore(page, 'ingredients', record);
    const put = await putStore(page, 'dishes', {
      id: DISH,
      name: 'Asparagus with butter',
      portions: 2,
      version: { family: DISH, date: '2026-05-01' },
      slots: [
        slot('s1', 'main', 'e2e-green-asparagus', 500),
        slot('s2', 'sauce', 'e2e-butter', 60),
        slot('s3', 'garnish', 'e2e-strawberry', 100, true),
      ],
    });
    check(put === 'ok', `${label}: the asparagus dish is stored (${put})`);

    await go(page, origin, MAY, `dishes/${DISH}`);
    const may = await lineText(page);
    check(
      may === `${t.may} ${t.basis}`,
      `${label}: in May the asparagus dish says "${t.may} ${t.basis}" (${may})`,
    );
    await layout(page, `${label}, the asparagus dish in May`);

    await go(page, origin, NOVEMBER, `dishes/${DISH}`);
    const november = await lineText(page);
    check(
      november === undefined,
      `${label}: in November the asparagus dish has no season line (${november})`,
    );

    await go(page, origin, AUGUST, `classic/${SHIPPED}`);
    const august = await lineText(page);
    check(
      august === `${t.august} ${t.basis}`,
      `${label}: in August the shipped gratin says "${t.august} ${t.basis}" (${august})`,
    );
    await layout(page, `${label}, the shipped gratin in August`);

    await go(page, origin, NOVEMBER, `classic/${SHIPPED}`);
    const stored = await lineText(page);
    check(
      stored === undefined,
      `${label}: in November, with potatoes from store, the gratin has no line (${stored})`,
    );

    check(problems.length === 0, `${label}: no console or network problems ${problems.join('; ')}`);
    await context.close();
  }
};
