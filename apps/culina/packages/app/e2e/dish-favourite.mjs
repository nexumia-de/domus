// Favourites in a browser, at 360 x 720 in English and German (docs/behaviour.md#favourites): the
// star on the page of a shipped dish (a frame included) and of an own dish, 44 px, named the same in
// both states, pressed state, the status line says what was done and the focus stays on the star; a
// copy kept from a marked shipped dish is not marked; the marks survive a reload; "Favourites only"
// and the order "Favourites first" of Cook's one list; a row says it is a favourite; taking the
// mark back removes the record; My dishes under Mine lists them above the own dishes, and a shipped one
// opened there keeps that list beside it from 720 px, which follows the star; with no favourite the order says it is by name.
// What it does not prove: a real device, a screen reader, two tabs, the export (test/backup-
// favourites.test.ts), the order of a long list on a phone's scroll.
import { check, closeSheet, openSheet, watch } from './harness.mjs';
import { layout, listStore } from './editor-helpers.mjs';

const TEXT = {
  en: {
    keep: 'Copy to my notebook to change it',
    label: 'Favourite',
    add: 'Add to favourites',
    remove: 'Remove from favourites',
    added: 'Added to favourites.',
    removed: 'Removed from favourites.',
    only: 'Favourites only',
    order: 'Order',
    first: 'Favourites first',
    byName: 'By name',
    none: 'No dish is marked as a favourite yet, so the list is by name.',
    row: 'Favourite',
    mine: 'Mine',
    group: 'Favourites',
    own: 'In my notebook',
    search: 'Search by name',
    back: 'Back to the list',
  },
  de: {
    keep: 'In mein Notizbuch kopieren, um es zu ändern',
    label: 'Favorit',
    add: 'Zu den Favoriten',
    remove: 'Aus den Favoriten entfernen',
    added: 'Zu den Favoriten hinzugefügt.',
    removed: 'Aus den Favoriten entfernt.',
    only: 'Nur Favoriten',
    order: 'Reihenfolge',
    first: 'Favoriten zuerst',
    byName: 'Nach Name',
    none: 'Noch kein Gericht ist als Favorit markiert, die Liste steht nach Name.',
    row: 'Favorit',
    mine: 'Meins',
    group: 'Favoriten',
    own: 'In meinem Notizbuch',
    search: 'Nach Namen suchen',
    back: 'Zurück zur Liste',
  },
};

const FRAME = 'tacos';
const SHIPPED = 'gratin-dauphinois';

const go = async (page, origin, hash) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/${hash}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
};

const openFilter = async (page) => {
  await openSheet(page);
};

/** Chooses the order of Cook's list in its sheet and closes the sheet again. */
const setOrder = async (page, label) => {
  await openSheet(page);
  await page.locator('.cook-order').selectOption({ label });
  await closeSheet(page);
};

const rowCount = (page) => page.locator('.dish-rows .entry-name').count();

const star = (page, t) => page.getByRole('button', { name: t.label, exact: true });
/** The headings of the groups of My dishes. */
const headings = (page) => page.locator('.dishes-pane .notebook-group-heading').allInnerTexts();
/** The rows of the favourites in My dishes, by where they lead. */
const starred = (page, t) =>
  page
    .locator(`.dishes-pane ul[aria-label="${t.group}"] a`)
    .evaluateAll((rows) => rows.map((a) => a.getAttribute('href')));

/** The favourites under Mine: on the phone, then beside a dish opened from there. */
const underMine = async (page, origin, t, own, label) => {
  const link = (hash) => `.dishes-pane ul[aria-label="${t.group}"] a[href="${hash}"]`;
  const marked = async () =>
    (await page.locator('nav .fr-nav-link[aria-current="page"]:visible').innerText()).trim();
  await go(page, origin, 'cook');
  await page.locator('nav .fr-nav-link:visible', { hasText: new RegExp(`^${t.mine}$`) }).click();
  await page.locator('.dishes-pane .groups').waitFor();
  check(
    (await page.getByRole('heading', { level: 1 }).innerText()) === t.mine &&
      (await headings(page)).join('|') === `${t.group}|${t.own}`,
    `${label}: Mine opens on the favourites, then the own dishes (${(await headings(page)).join('|')})`,
  );
  const rows = await starred(page, t);
  check(
    rows.length === 3 &&
      [`#/classic/${SHIPPED}`, `#/classic/${FRAME}`, `#/dishes/${own}`].every((h) =>
        rows.includes(h),
      ),
    `${label}: the three favourites, shipped and own (${rows})`,
  );
  await layout(page, `${label}, My dishes with favourites`);
  await page.getByLabel(t.search, { exact: true }).fill('taco');
  check(
    (await starred(page, t)).join() === `#/classic/${FRAME}`,
    `${label}: the search narrows the favourites (${await starred(page, t)})`,
  );
  await page.getByLabel(t.search, { exact: true }).fill('');

  await page.locator(link(`#/classic/${SHIPPED}`)).click();
  await star(page, t).waitFor();
  check((await marked()) === t.mine, `${label}: a favourite opened there stays under ${t.mine}`);
  await page.getByRole('link', { name: t.back, exact: true }).click();
  await page.locator('.dishes-screen').waitFor();
  check(new URL(page.url()).hash === '#/dishes', `${label}: its way back is My dishes`);

  // From 720 px the list it was opened from stands beside it, and follows the star.
  await page.setViewportSize({ width: 1280, height: 820 });
  await page.locator(link(`#/classic/${SHIPPED}`)).click();
  await star(page, t).waitFor();
  check(
    (await page.locator(`${link(`#/classic/${SHIPPED}`)}[aria-current="page"]`).isVisible()) &&
      (await page.locator('.cook-pane').count()) === 0,
    `${label}: 1280px, My dishes stands beside the favourite, its row marked`,
  );
  await layout(page, `${label}, 1280px, a favourite beside My dishes`);
  await star(page, t).click();
  await page.waitForFunction(
    (s) => document.querySelector(s) === null,
    link(`#/classic/${SHIPPED}`),
  );
  check((await starred(page, t)).length === 2, `${label}: the mark taken back, the row goes`);
  await star(page, t).click();
  await page.locator(link(`#/classic/${SHIPPED}`)).waitFor();
  check((await starred(page, t)).length === 3, `${label}: marked again, the row is back`);
  // The control: opened from Dishes the one list stands beside it.
  await go(page, origin, 'browse');
  await page.locator(`.dish-rows a[href="#/classic/${SHIPPED}"]`).first().click();
  await star(page, t).waitFor();
  check(
    (await page.locator('.cook-pane').isVisible()) &&
      (await page.locator('.dishes-pane').count()) === 0,
    `${label}: 1280px, opened from Dishes the one list stands beside it`,
  );
  await page.setViewportSize({ width: 360, height: 720 });
};

export const dishFavourite = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px favourites (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const origin = server.origin;
    const said = (text) =>
      page.waitForFunction(
        (want) => document.querySelector('.favourite-status')?.textContent === want,
        text,
      );

    // My dishes with no favourite: no such list, no heading.
    await go(page, origin, 'dishes');
    await page.locator('.dishes-pane .groups').waitFor();
    check(
      (await headings(page)).length === 0,
      `${label}: without a favourite My dishes has no group of them (${await headings(page)})`,
    );

    // Cook with no favourite: the order says it is by name.
    await go(page, origin, 'browse');
    await page.locator('.dish-rows .entry-name').first().waitFor();
    check(
      (await page.locator('.cook-no-favourites').count()) === 0,
      `${label}: by name no sentence about favourites (control)`,
    );
    await setOrder(page, t.first);
    await page.locator('.cook-no-favourites').waitFor();
    check(
      (await page.locator('.cook-no-favourites').innerText()).trim() === t.none,
      `${label}: with no favourite the order says ${t.none}`,
    );
    await setOrder(page, t.byName);

    // A shipped dish: the star, its states, the status line, the focus.
    await go(page, origin, `classic/${SHIPPED}`);
    await star(page, t).waitFor();
    const box = await star(page, t).boundingBox();
    check(
      box !== null && box.width >= 44 && box.height >= 44,
      `${label}: the star is at least 44 x 44 (${JSON.stringify(box)})`,
    );
    check(
      (await star(page, t).getAttribute('aria-pressed')) === 'false' &&
        (await star(page, t).getAttribute('title')) === t.add,
      `${label}: not marked, the tooltip says ${t.add}`,
    );
    await layout(page, `${label}, shipped dish page`);
    await star(page, t).click();
    await said(t.added);
    check(
      (await star(page, t).getAttribute('aria-pressed')) === 'true' &&
        (await star(page, t).getAttribute('title')) === t.remove &&
        (await star(page, t).evaluate((n) => n === document.activeElement)),
      `${label}: marked, the tooltip says ${t.remove}, the focus stays on the star`,
    );
    let stored = await listStore(page, 'favourites');
    check(
      stored.length === 1 && stored[0].origin === 'shipped' && stored[0].dish === SHIPPED,
      `${label}: one record, shipped, ${SHIPPED} (${JSON.stringify(stored)})`,
    );

    // A frame is a dish like the others.
    await go(page, origin, `classic/${FRAME}`);
    await star(page, t).click();
    await said(t.added);
    check(
      (await listStore(page, 'favourites')).length === 2,
      `${label}: a frame (${FRAME}) is marked too`,
    );

    // A copy kept from a marked shipped dish is an own dish and is not marked.
    await go(page, origin, `classic/${SHIPPED}`);
    await page.locator('.classic-copy').getByRole('button', { name: t.keep }).click();
    await page.waitForURL(/#\/dishes\/u-/);
    await star(page, t).waitFor();
    const own = decodeURIComponent(new URL(page.url()).hash.split('/')[2] ?? '');
    check(
      (await star(page, t).getAttribute('aria-pressed')) === 'false',
      `${label}: a copy kept from a marked shipped dish is not marked`,
    );
    await star(page, t).click();
    await said(t.added);
    stored = await listStore(page, 'favourites');
    check(
      stored.length === 3 && stored.some((r) => r.origin === 'own' && r.dish === own),
      `${label}: the own dish is marked by its family (${JSON.stringify(stored)})`,
    );
    await layout(page, `${label}, own dish page`);

    // Kept over a reload.
    await go(page, origin, `dishes/${own}`);
    await star(page, t).waitFor();
    check(
      (await star(page, t).getAttribute('aria-pressed')) === 'true',
      `${label}: the mark of the own dish is still there after a reload`,
    );

    await underMine(page, origin, t, own, label);

    // Cook: "Favourites only" and "Favourites first".
    await go(page, origin, 'browse');
    await page.locator('.dish-rows .entry-name').first().waitFor();
    const total = await rowCount(page);
    await openFilter(page);
    await page.getByLabel(t.only, { exact: true }).check();
    await page.waitForFunction(
      (n) => document.querySelectorAll('.dish-rows .entry-name').length < n,
      total,
    );
    const only = await rowCount(page);
    check(only === 3, `${label}: "${t.only}" lists the three favourites (${only} of ${total})`);
    const metas = await page.locator('.dish-rows .entry-meta').allInnerTexts();
    check(
      metas.length === 3 && metas.every((m) => m.includes(t.row)),
      `${label}: every row says ${t.row} (${metas.join(' | ')})`,
    );
    await closeSheet(page);
    await layout(page, `${label}, Cook, favourites only`);
    await openSheet(page);
    await page.getByLabel(t.only, { exact: true }).uncheck();
    await closeSheet(page);
    await page.waitForFunction(
      (n) => document.querySelectorAll('.dish-rows .entry-name').length === n,
      total,
    );
    await setOrder(page, t.first);
    await page.waitForFunction(() => document.querySelectorAll('.dish-group').length === 0);
    const metaOfFirst = await page
      .locator('.dish-rows .dish-row')
      .evaluateAll((rows) =>
        rows.slice(0, 4).map((r) => r.querySelector('.entry-meta')?.textContent ?? ''),
      );
    check(
      metaOfFirst.slice(0, 3).every((m) => m.includes(t.row)) && !metaOfFirst[3].includes(t.row),
      `${label}: "${t.first}" puts the three favourites first (${metaOfFirst.join(' | ')})`,
    );
    await layout(page, `${label}, Cook, favourites first`);
    await go(page, origin, 'browse');
    await page.locator('.dish-rows .entry-name').first().waitFor();
    check(
      (await page.getByLabel(t.order, { exact: true }).inputValue()) === 'favourites',
      `${label}: the order is kept on this device`,
    );
    await setOrder(page, t.byName);

    // Taking the mark back removes it from the live records.
    await go(page, origin, `classic/${SHIPPED}`);
    await star(page, t).click();
    await said(t.removed);
    check(
      (await star(page, t).getAttribute('aria-pressed')) === 'false' &&
        (await listStore(page, 'favourites')).length === 2,
      `${label}: the mark is taken back, two records stay`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
