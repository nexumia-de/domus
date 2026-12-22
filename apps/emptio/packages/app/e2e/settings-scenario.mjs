// Stage 3 of a run: every screen against the touch and keyboard rules, the settings screen,
// and the app offline. The language switch comes last because it reloads the page.
import { add, tapAudit, goTo, ok, openApp, rows, unreachedByTab } from './driver.mjs';

/** Taps under 44 px, horizontal overflow and keys that do not reach a control, per screen. */
export async function screensStage(run, { page }) {
  const { t, server } = run;
  const screens = [
    ['list', '#/', async () => page.waitForSelector('.entry')],
    [
      'entry',
      '#/',
      async () => {
        await page.locator('.entry-text').first().click();
        await page.waitForSelector('.entry-form');
      },
    ],
    ['categories', '#/categories', async () => page.waitForSelector('.category')],
    [
      'categories (a name being typed)',
      '#/categories',
      async () => {
        await page
          .locator('.category')
          .first()
          .getByRole('button', { name: t.categories.rename })
          .click();
        await page.waitForSelector('.category-rename');
      },
    ],
    [
      'words',
      '#/words',
      async () => {
        await page.waitForSelector('.word');
        await page.locator('.built-in summary').first().click();
      },
    ],
    ['settings', '#/settings', async () => page.waitForSelector('.choice')],
  ];
  for (const [name, hash, prepare] of screens) {
    await page.goto(`${server.origin}/${hash}`);
    await page.reload(); // a hash change alone would keep the old screen's page state
    await prepare();
    await ok(run, `${name}: no tap target under 44 px, no horizontal overflow`, async () => {
      const a = await tapAudit(page);
      if (a.small.length || a.overflow > 0) console.log('     ', JSON.stringify(a));
      return a.small.length === 0 && a.overflow <= 0;
    });
    await ok(run, `${name}: every control is reached by Tab`, async () => {
      const missed = await unreachedByTab(page);
      if (missed.length) console.log('      not reached:', missed.join('; '));
      return missed.length === 0;
    });
  }
}

export async function settingsStage(run, { page }) {
  const { t, server, other } = run;
  await page.goto(`${server.origin}/#/settings`);
  await page.waitForSelector('.choice');
  await ok(
    run,
    'settings: the space with its status',
    async () =>
      (await page.locator('.choice-name').innerText()) === t.space.home &&
      (await page.locator('.choice-status').innerText()) === t.status.deviceOnly,
  );
  await ok(
    run,
    'settings: one link to Household, the space\'s own, not also "Open Household"',
    async () =>
      (await page.getByRole('link', { name: t.settings.household, exact: true }).count()) === 0 &&
      (await page.locator('.choice-link').count()) === 1 &&
      (await page.locator('.choice-link').evaluate((a) => a.href)).startsWith(
        `${server.origin}/#/spaces/`,
      ),
  );
  await ok(
    run,
    'settings: Categories is a section with a link to the categories page',
    async () => {
      const link = page
        .locator('main')
        .getByRole('link', { name: t.settings.categoriesOpen, exact: true });
      return (
        (await page.getByRole('heading', { name: t.settings.categories, level: 2 }).count()) ===
          1 && (await link.getAttribute('href')) === '#/categories'
      );
    },
  );
  for (const scheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: scheme });
    await ok(
      run,
      `settings (${scheme}): the radio is drawn in the accent, not the browser's blue`,
      async () => {
        const [radio, accent] = await page.evaluate(() => [
          getComputedStyle(document.querySelector('.choice input[type=radio]')).accentColor,
          getComputedStyle(document.querySelector('.plain-link')).color,
        ]);
        return radio === accent && radio !== 'auto';
      },
    );
  }
  await page.emulateMedia({ colorScheme: null });
  await ok(run, 'settings: "Home in Household" links to that space in Household', async () =>
    /^\.\.\/#\/spaces\/.+/.test(await page.locator('.choice-link').getAttribute('href')),
  );

  await ok(
    run,
    'settings: the header says the page and has a back arrow; the body does not repeat it',
    async () =>
      (await page.locator('h1').allInnerTexts()).join('|') === t.settings.title &&
      (await page
        .locator('.fr-header')
        .getByRole('link', { name: t.nav.back, exact: true })
        .count()) === 1 &&
      (await page.locator('main h1').count()) === 0,
  );
  await ok(
    run,
    'categories: opened from Settings, Settings stays current and the back arrow leads back to it',
    async () => {
      await page
        .locator('main')
        .getByRole('link', { name: t.settings.categoriesOpen, exact: true })
        .click();
      await page.waitForSelector('.category');
      const gear = page
        .locator('.fr-header')
        .getByRole('link', { name: t.nav.settings, exact: true });
      const onCategories = await gear.getAttribute('aria-current');
      await page.locator('.fr-header').getByRole('link', { name: t.nav.back, exact: true }).click();
      await page.waitForSelector('.choice');
      return (
        onCategories === 'page' &&
        (await gear.getAttribute('aria-current')) === 'page' &&
        (await page.evaluate(() => location.hash)) === '#/settings'
      );
    },
  );
  await ok(
    run,
    'settings: the back arrow leads to the list, where Settings is not current',
    async () => {
      await page.locator('.fr-header').getByRole('link', { name: t.nav.back, exact: true }).click();
      await page.waitForSelector('.screen-list');
      const current = await page
        .locator('.fr-header')
        .getByRole('link', { name: t.nav.settings, exact: true })
        .getAttribute('aria-current');
      await page.goto(`${server.origin}/#/settings`);
      await page.waitForSelector('.choice');
      return current === null;
    },
  );

  const auto = page.getByRole('switch', { name: t.settings.autoSync });
  await ok(run, 'settings: Sync automatically is a switch, on at first, 44 px high', async () => {
    const box = await auto.boundingBox();
    return (await auto.isChecked()) && box.height >= 44 && box.width >= 44;
  });
  await auto.click();
  await ok(run, 'settings: turning Sync automatically off is kept on this device', async () => {
    const kept = await page.evaluate(() => localStorage.getItem('emptio.autoSync'));
    return !(await auto.isChecked()) && kept === 'off';
  });
  await auto.click();

  const root = page.locator('html');
  // Language and theme are the frame's segmented buttons (design D2).
  const choice = (name, value) => page.locator(`.fr-segmented [data-focus="${name}-${value}"]`);
  await ok(
    run,
    'settings: the theme reads the shared words, the kept one pressed',
    async () =>
      (await page.locator('.fr-segmented').last().locator('button').allInnerTexts()).join(' / ') ===
        (run.lang === 'de' ? 'Wie das Gerät / Hell / Dunkel' : 'Follow device / Light / Dark') &&
      (await choice('theme', 'system').getAttribute('aria-pressed')) === 'true',
  );
  await choice('theme', 'dark').click();
  await ok(
    run,
    'settings: the theme choice sets data-theme on the root element',
    async () => (await root.getAttribute('data-theme')) === 'dark',
  );
  await page.reload();
  await page.waitForSelector('.choice');
  await ok(
    run,
    'settings: the theme survives a reload (and is still the selected option)',
    async () =>
      (await root.getAttribute('data-theme')) === 'dark' &&
      (await choice('theme', 'dark').getAttribute('aria-pressed')) === 'true',
  );
  await choice('theme', 'light').click();
  await ok(
    run,
    'settings: another theme replaces it',
    async () => (await root.getAttribute('data-theme')) === 'light',
  );
  await choice('theme', 'system').click();
  await ok(
    run,
    'settings: "Follow device" removes data-theme',
    async () => (await root.getAttribute('data-theme')) === null,
  );

  const reloaded = page.waitForEvent('load');
  await choice('lang', other.code).click();
  await reloaded;
  await page.waitForFunction((l) => document.documentElement.lang === l, other.code);
  await page.waitForSelector('.choice');
  await ok(
    run,
    `settings: switching the language reloads with the ${other.code} texts`,
    async () =>
      (await page.locator('h1').innerText()) === other.t.settings.title &&
      (await page.locator('.choice-name').innerText()) === t.space.home,
  );
  await page.locator('.fr-segmented [data-focus="lang-device"]').click();
  await page.waitForFunction((l) => document.documentElement.lang === l, run.lang);
  await ok(
    run,
    'settings: "as the device" brings the device language back',
    async () => (await page.locator('h1').innerText()) === t.settings.title,
  );
}

/** With the service worker active, the context goes offline: the list is there and usable. */
export async function offlineStage(run, { page, context }) {
  const { t, server } = run;
  await openApp(page, server.origin);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); // the worker controls the page from this load on
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.waitForSelector('.entry'); // the list is drawn after the page: count it then
  const before = (await rows(page)).length;
  await context.setOffline(true);
  try {
    await page.reload();
    await page.waitForSelector('.entry');
    await ok(
      run,
      'offline: after a reload the list is still there',
      async () => (await rows(page)).length === before && before > 0,
    );
    await add(page, t, 'Eggs', { amount: '10' });
    await ok(run, 'offline: an entry can be added', async () =>
      (await rows(page)).some((r) => r.name === 'Eggs'),
    );
    await page.reload();
    await page.waitForSelector('.entry');
    await ok(run, 'offline: the entry added offline is kept over a reload', async () =>
      (await rows(page)).some((r) => r.name === 'Eggs'),
    );
    await goTo(page, '#/settings', t.settings.title);
    await ok(run, 'offline: the settings screen opens', () => page.locator('.choice').count());
  } finally {
    await context.setOffline(false);
  }
}
