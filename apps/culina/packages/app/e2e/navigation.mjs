// The navigation: three destinations (Today, Dishes, Mine; docs/decisions/useful-first.md) in the
// bottom bar, Settings as a gear in the header, in English and German, at 320 and 360 px (and, with
// E2E_WIDE_FONT=1, in the wide font the CI runner has). Each label is on one line and nothing is cut
// off. The Notebook carries its two parts at the top; Cook is one screen with no parts and no views,
// with the way to the stock. Every address of Cook marks Cook; a dish screen (own or shipped) keeps
// the destination it was opened from, a reload and the way back included (see `opened`); by address
// a shipped dish marks Cook. The old addresses #/start, #/cook/use-up and #/classics land on Cook without a new
// history entry. Every former destination is reachable from Cook in at most two taps, the stock
// from anywhere in two.
import { check, watch } from './harness.mjs';
import { brokenWords, overflow } from './measure.mjs';

const LANGS = {
  en: {
    names: ['Today', 'Dishes', 'Mine'],
    tools: 'Tools',
    settings: 'Settings',
    stockLink: 'Stock',
    notebookParts: ['My dishes', 'Components', 'Variety'],
    titles: {
      cook: 'Today',
      browse: 'Dishes',
      stock: 'Stock',
      components: 'Mine',
      dishes: 'Mine',
      variety: 'Mine',
      ratios: 'Ratios',
      settings: 'Settings',
    },
  },
  de: {
    names: ['Heute', 'Gerichte', 'Meins'],
    tools: 'Werkzeuge',
    settings: 'Einstellungen',
    stockLink: 'Vorrat',
    notebookParts: ['Eigene', 'Komponenten', 'Vielfalt'],
    titles: {
      cook: 'Heute',
      browse: 'Gerichte',
      stock: 'Vorrat',
      components: 'Meins',
      dishes: 'Meins',
      variety: 'Meins',
      ratios: 'Verhältnisse',
      settings: 'Einstellungen',
    },
  },
};

const open = async (browser, origin, lang, width, height = 700) => {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: lang,
  });
  await context.addInitScript((l) => {
    try {
      localStorage.setItem('culina.lang', l);
    } catch {
      // about:blank has no storage
    }
  }, lang);
  const problems = watch(context, origin);
  const page = await context.newPage();
  return { context, page, problems };
};
const go = async (page, origin, hash, title) => {
  await page.goto(`${origin}/?no-sw#/${hash}`);
  await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor();
};
const hashOf = (page) => new URL(page.url()).hash;
/** Opens an address whose heading is not fixed here and waits for its first heading. */
const goAny = async (page, origin, hash) => {
  await page.goto(`${origin}/?no-sw#/${hash}`);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
};

/** The bottom bar as laid out: names in order, one line each, inside the screen, 44 px targets. */
const bar = async (browser, origin, lang, width) => {
  const L = LANGS[lang];
  const label = `${lang} ${width}px`;
  const { context, page, problems } = await open(browser, origin, lang, width);
  for (const [route, title] of [
    ['cook', L.titles.cook],
    ['components', L.titles.components],
    ['ratios', L.titles.ratios],
  ]) {
    await go(page, origin, route, title);
    const links = await page.evaluate(() =>
      [...document.querySelectorAll('.fr-nav-link')]
        .filter((a) => a.getBoundingClientRect().width > 0)
        .map((a) => {
          const text = a.querySelector('.fr-nav-label');
          const box = a.getBoundingClientRect();
          const lineHeight = parseFloat(getComputedStyle(text).lineHeight) || 16;
          return {
            name: text.textContent,
            w: box.width,
            h: box.height,
            left: box.left,
            right: box.right,
            lines: Math.round(text.getBoundingClientRect().height / lineHeight),
            clipped:
              text.scrollWidth > text.clientWidth ||
              text.getBoundingClientRect().right > box.right + 0.5,
            aria: a.getAttribute('aria-label'),
          };
        }),
    );
    check(
      links.map((l) => l.name).join() === L.names.join(),
      `${label} #/${route}: the bar has ${L.names.join(', ')} in that order (${links.map((l) => l.name)})`,
    );
    check(
      links.every((l) => l.lines === 1 && !l.clipped),
      `${label} #/${route}: every label is on one line and not cut off ${JSON.stringify(links.map((l) => [l.name, l.lines, l.clipped]))}`,
    );
    check(
      links.every((l) => l.w >= 44 && l.h >= 44 && l.left >= -0.5 && l.right <= width + 0.5),
      `${label} #/${route}: every entry is a 44 px target inside the screen ${JSON.stringify(links.map((l) => [l.name, Math.round(l.w), Math.round(l.h)]))}`,
    );
    const o = await overflow(page);
    check(o.scroll <= 0, `${label} #/${route}: no horizontal scroll (${o.scroll})`);
  }
  // Only three entries on a phone: Settings is the gear.
  const visible = await page.locator('.fr-nav-link:visible').count();
  check(visible === 3, `${label}: the bar has three entries on a phone (${visible})`);
  check(problems.length === 0, `${label}: no console errors ${problems.join('; ')}`);
  await context.close();
};

/** The gear: in the header at the right, 44 px, named for assistive technology, on every screen. */
const gear = async (browser, origin, lang, width) => {
  const L = LANGS[lang];
  const label = `${lang} ${width}px`;
  const { context, page } = await open(browser, origin, lang, width);
  for (const [route, title] of [
    ['cook', L.titles.cook],
    // The old address of the start screen lands on Today, the classics on the one list of dishes.
    ['start', L.titles.cook],
    ['classics', L.titles.browse],
    ['browse', L.titles.browse],
    ['stock', L.titles.stock],
    ['components', L.titles.components],
    ['dishes', L.titles.dishes],
    ['ratios', L.titles.ratios],
    ['settings', L.titles.settings],
  ]) {
    await go(page, origin, route, title);
    const link = page.locator('header .settings-link');
    const box = await link.boundingBox();
    check(
      box !== null &&
        box.width >= 44 &&
        box.height >= 44 &&
        box.x + box.width <= width + 0.5 &&
        box.x > width / 2,
      `${label} #/${route}: the settings gear is in the header, right, at least 44 x 44 (${JSON.stringify(box)})`,
    );
    const name = await link.getAttribute('aria-label');
    check(name === L.settings, `${label} #/${route}: the gear is named "${L.settings}" (${name})`);
    const current = await link.getAttribute('aria-current');
    check(
      (current === 'page') === (route === 'settings'),
      `${label} #/${route}: the gear is marked current only on Settings (${current})`,
    );
  }
  // Keyboard: the gear is the first stop after the skip link, Enter opens Settings.
  await page.goto('about:blank');
  // Components, not Ratios: Ratios has a way back before the gear since 2026-12-20.
  await go(page, origin, 'components', L.titles.components);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  const onGear = await page.evaluate(() => document.activeElement.className);
  check(
    onGear.split(' ').includes('settings-link'),
    `${label}: Tab reaches the gear after the skip link (${onGear})`,
  );
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { level: 1, name: L.titles.settings, exact: true }).waitFor();
  check(hashOf(page) === '#/settings', `${label}: Enter on the gear opens Settings`);
  await context.close();
};

/** Parts at the top of the Notebook; Cook is one screen; the old routes keep working and mark their destination. */
const parts = async (browser, origin, lang, width) => {
  const L = LANGS[lang];
  const label = `${lang} ${width}px`;
  const { context, page } = await open(browser, origin, lang, width);
  const current = () =>
    page
      .locator('nav .fr-nav-link[aria-current="page"]:visible')
      .evaluateAll((n) => n.map((x) => x.textContent));
  const tabs = () => page.locator('.section-tabs').first().getByRole('link').allTextContents();
  const marked = () => page.locator('.section-tabs [aria-current="page"]').allTextContents();
  // Cook, and every old address of it, is the one screen: no parts and no views at the top, the
  // way to the stock, the address replaced by #/cook without a new history entry.
  for (const route of ['cook', 'start', 'cook/use-up', 'classics', 'classics/it']) {
    const old = route.startsWith('classics') || route === 'cook/use-up';
    const landing = old ? '#/browse' : '#/cook';
    const entry = old ? L.names[1] : L.names[0];
    await page.goto('about:blank');
    const before = await page.evaluate(() => history.length);
    await go(page, origin, route, old ? L.titles.browse : L.titles.cook);
    const added = (await page.evaluate(() => history.length)) - before;
    check(
      hashOf(page) === landing && added === 1,
      `${label} #/${route}: lands on ${landing}, the address replaced, no entry of its own (${hashOf(page)}, ${added} added)`,
    );
    check(
      (await current()).join() === entry,
      `${label} #/${route}: the bar marks ${entry} (${await current()})`,
    );
    check(
      (await page.locator('.section-tabs, .cook-tab').count()) === 0 &&
        (await page.locator('main a', { hasText: new RegExp(`^${L.stockLink}$`) }).count()) ===
          (old ? 0 : 1),
      `${label} #/${route}: no parts or views at the top, the way to the stock only on Today`,
    );
  }
  await go(page, origin, 'stock', L.titles.stock);
  check(
    (await current()).join() === L.names[2] && (await page.locator('.cook-tab').count()) === 0,
    `${label} #/stock: the stock is its own screen under ${L.names[2]} (${await current()})`,
  );
  // The other addresses of Cook mark Cook, a shipped dish and its cooking mode opened by address
  // too (the list its back link leads to).
  for (const [route, name] of [
    ['cook/not-an-ingredient/with', L.names[0]],
    ['stock/add', L.names[2]],
    ['stock/not-an-item/edit', L.names[2]],
    ['classic/sauerbraten', L.names[1]],
    ['classic/sauerbraten/cook', L.names[1]],
  ]) {
    // A fresh page: a dish screen opened from another screen would keep that one's destination.
    await page.goto('about:blank');
    await goAny(page, origin, route);
    check(
      (await current()).join() === name,
      `${label} #/${route}: the bar marks ${name} (${await current()})`,
    );
  }
  const CASES = [
    ['dishes', L.titles.dishes, L.notebookParts, L.notebookParts[0]],
    ['components', L.titles.components, L.notebookParts, L.notebookParts[1]],
    ['variety', L.titles.variety, L.notebookParts, L.notebookParts[2]],
  ];
  for (const [route, title, names, now] of CASES) {
    await go(page, origin, route, title);
    const name = L.names[2];
    check(
      (await current()).join() === name,
      `${label} #/${route}: the bar marks ${name} (${await current()})`,
    );
    check(
      (await tabs()).join() === names.join() && (await marked()).join() === now,
      `${label} #/${route}: the top has ${names.join(' | ')}, the current is ${now} (${await tabs()} / ${await marked()})`,
    );
    const small = await page
      .locator('.section-tab')
      .evaluateAll((n) => n.filter((x) => x.getBoundingClientRect().height < 44).length);
    check(small === 0, `${label} #/${route}: the tabs are at least 44 px high`);
    const docTitle = await page.title();
    check(
      docTitle.startsWith(`${now} - ${title} - `),
      `${label} #/${route}: the document's title names the part too (${docTitle})`,
    );
  }
  await context.close();
};

/**
 * A dish screen keeps the destination it was opened from: from Cook's list (a shipped or an own
 * dish) Cook stays marked, from the Notebook's Dishes (own dishes) the Notebook, also through the
 * cooking mode, a reload, the browser's back and a trip to another destination and back. Opened by
 * address, a shipped dish is under Cook and an own dish under the Notebook.
 */
const opened = async (browser, origin, lang) => {
  const L = LANGS[lang];
  const label = `${lang} opened from`;
  const { context, page } = await open(browser, origin, lang, 360);
  const query = '?no-sw&e2e-store';
  const current = async () =>
    (
      await page
        .locator('nav .fr-nav-link[aria-current="page"]:visible')
        .evaluateAll((n) => n.map((x) => x.textContent))
    ).join();
  const marks = async (prefix, want, name) => {
    // The shell marks the history entry (culinaScreen) and the bar once the screen is drawn.
    await page.waitForFunction(
      (p) =>
        location.hash.startsWith(p) &&
        history.state?.culinaScreen !== undefined &&
        document.querySelector('nav .fr-nav-link[aria-current="page"]') !== null,
      prefix,
    );
    const got = await current();
    check(got === want, `${label} ${name}: ${hashOf(page)} marks ${got}, expected ${want}`);
  };
  // An own dish, kept in the notebook of this page's store.
  await page.goto(`${origin}/${query}#/ratios`);
  await page.getByRole('heading', { level: 1 }).first().waitFor();
  const put = await page.evaluate(async () => {
    const opened = await globalThis.__culinaStore;
    await opened.store.put('ingredients', {
      id: 'e2e-butter',
      name: 'Farm butter',
      names: { de: { name: 'Bauernbutter', source: 'e2e' } },
      parentId: 'fdc-173410',
    });
    const done = await opened.store.put('dishes', {
      id: 'e2e-own-dish',
      name: 'Own dish',
      portions: 2,
      version: { family: 'e2e-own-dish', date: '2026-05-01' },
      slots: [
        {
          key: 's1',
          role: 'main',
          ref: { kind: 'ingredient', id: 'e2e-butter' },
          amount: { value: 60, unit: 'g' },
        },
      ],
    });
    return done.ok ? 'ok' : JSON.stringify(done.error);
  });
  check(put === 'ok', `${label}: an own dish is stored (${put})`);
  for (const [list, listName, row, prefix, want, other] of [
    [
      'browse',
      L.titles.browse,
      'a.dish-row[href^="#/classic/"]',
      '#/classic/',
      L.names[1],
      L.names[0],
    ],
    [
      'browse',
      L.titles.browse,
      'a.dish-row[href="#/dishes/e2e-own-dish"]',
      '#/dishes/',
      L.names[1],
      L.names[0],
    ],
    [
      'dishes',
      L.titles.dishes,
      'a[href="#/dishes/e2e-own-dish"]',
      '#/dishes/',
      L.names[2],
      L.names[0],
    ],
  ]) {
    const name = `from ${list}, ${prefix}`;
    await page.goto(`${origin}/${query}#/${list}`);
    await page.getByRole('heading', { level: 1, name: listName, exact: true }).waitFor();
    const link = page.locator(row).first();
    await link.waitFor();
    await link.click();
    await marks(prefix, want, name);
    const dishHash = hashOf(page);
    await page.reload();
    await marks(prefix, want, `${name}, after a reload`);
    // The cooking mode, reached from the dish: the same destination.
    await page.evaluate((hash) => (location.hash = `${hash}/cook`), dishHash);
    await page.waitForFunction((hash) => location.hash === `${hash}/cook`, dishHash);
    await marks(prefix, want, `${name}, cooking mode`);
    await page.goBack();
    await page.waitForFunction((hash) => location.hash === hash, dishHash);
    await marks(prefix, want, `${name}, back from the cooking mode`);
    // Another destination, then the browser's back to the dish: it still marks where it came from.
    await page.locator('nav .fr-nav-link:visible', { hasText: new RegExp(`^${other}$`) }).click();
    await page.waitForFunction((hash) => location.hash !== hash, dishHash);
    await page.waitForFunction(
      (text) =>
        document.querySelector('nav .fr-nav-link[aria-current="page"]:not([hidden])')
          ?.textContent === text,
      other,
    );
    await page.goBack();
    await marks(prefix, want, `${name}, after the navigation and back`);
    check(hashOf(page) === dishHash, `${label} ${name}: back is the dish (${hashOf(page)})`);
  }
  // By address: no note, the list the back link leads to; also after a trip to Ratios and back.
  for (const [hash, prefix, want] of [
    ['classic/sauerbraten', '#/classic/', L.names[1]],
    ['dishes/e2e-own-dish', '#/dishes/', L.names[2]],
  ]) {
    await page.goto('about:blank');
    await page.goto(`${origin}/${query}#/${hash}`);
    await marks(prefix, want, `by address ${hash}`);
    await page
      .locator('nav .fr-nav-link:visible', { hasText: new RegExp(`^${L.names[0]}$`) })
      .click();
    await page.waitForFunction(
      (text) =>
        document.querySelector('nav .fr-nav-link[aria-current="page"]:not([hidden])')
          ?.textContent === text,
      L.names[0],
    );
    await page.goBack();
    await marks(prefix, want, `by address ${hash}, after the navigation and back`);
  }
  await context.close();
};

/**
 * The tabs of Mine: no word breaks and nothing is cut off, on the phone and in the list column
 * beside a page (from 720 px), alone and with a detail open.
 */
const tabWords = async (browser, origin, lang) => {
  const L = LANGS[lang];
  const { context, page } = await open(browser, origin, lang, 320, 820);
  for (const route of ['dishes', 'components', 'variety', 'components/oeufs-a-la-neige.custard']) {
    await goAny(page, origin, route);
    for (const width of [320, 360, 720, 1000, 1280]) {
      await page.setViewportSize({ width, height: 820 });
      const found = await page.evaluate(() => {
        const list = document.querySelector('.section-tab-list');
        return {
          over: list.scrollWidth - list.clientWidth,
          names: [...list.querySelectorAll('.section-tab')].map((a) => a.textContent),
        };
      });
      const broken = await brokenWords(page, '.section-tab');
      check(
        broken.length === 0 && found.over <= 0 && found.names.join() === L.notebookParts.join(),
        `${lang} ${width}px #/${route}: no tab breaks inside a word or is cut off (${broken.join()}, ${found.over}, ${found.names})`,
      );
    }
  }
  await context.close();
};

/** Every former destination is reachable from Cook in at most two taps. */
const taps = async (browser, origin, lang) => {
  const L = LANGS[lang];
  const label = `${lang} taps`;
  const { context, page } = await open(browser, origin, lang, 360);
  const nav = (name) =>
    page.locator('nav .fr-nav-link:visible', { hasText: new RegExp(`^${name}$`) });
  const tab = (name) => page.locator('.section-tab', { hasText: new RegExp(`^${name}$`) });
  const stock = () => page.locator('main a', { hasText: new RegExp(`^${L.stockLink}$`) });
  const [cook, dishes, notebook] = L.names;
  const tools = () => page.locator('.mine-more a', { hasText: new RegExp(`^${L.tools}$`) });
  const CASES = [
    ['Today', '#/cook', [() => nav(cook)]],
    ['Dishes', '#/browse', [() => nav(dishes)]],
    ['Ratios', '#/ratios', [() => nav(notebook), tools]],
    ['My dishes', '#/dishes', [() => nav(notebook)]],
    ['Components', '#/components', [() => nav(notebook), () => tab(L.notebookParts[1])]],
    ['Stock', '#/stock', [stock]],
    ['Settings', '#/settings', [() => page.locator('header .settings-link')]],
  ];
  for (const [name, hash, clicks] of CASES) {
    await go(page, origin, 'cook', L.titles.cook);
    for (const target of clicks) await target().click();
    await page.waitForFunction((h) => location.hash === h, hash);
    check(
      clicks.length <= 2 && hashOf(page) === hash,
      `${label}: ${name} is ${clicks.length} tap(s) from Today (${hashOf(page)})`,
    );
  }
  // The stock from anywhere: two taps through Today.
  for (const [route, title] of [
    ['ratios', L.titles.ratios],
    ['dishes', L.titles.dishes],
    ['settings', L.titles.settings],
  ]) {
    await go(page, origin, route, title);
    await nav(cook).click();
    await stock().click();
    await page.waitForFunction(() => location.hash === '#/stock');
    check(true, `${label}: the stock is two taps from #/${route}`);
  }
  await context.close();
};

/** From 720 px: the same three destinations in the frame's rail; Settings stays the gear in the header. */
const rail = async (browser, origin, lang) => {
  const L = LANGS[lang];
  const label = `${lang} 1000px`;
  const { context, page } = await open(browser, origin, lang, 1000, 700);
  await go(page, origin, 'cook', L.titles.cook);
  const names = await page.locator('.fr-nav-link:visible .fr-nav-label').allTextContents();
  check(names.join() === L.names.join(), `${label}: the rail has ${L.names.join(', ')} (${names})`);
  const navBox = await page.locator('.app-nav').boundingBox();
  check(
    navBox !== null && navBox.x === 0 && navBox.width >= 88 && navBox.width < 160,
    `${label}: the rail is the frame's, at least 88 px at the left edge (${JSON.stringify(navBox)})`,
  );
  check(
    (await page.locator('header .settings-link:visible').count()) === 1,
    `${label}: the gear is in the header`,
  );
  await go(page, origin, 'settings', L.titles.settings);
  check(
    (await page.locator('.fr-nav-link[aria-current="page"]').count()) === 0 &&
      (await page.locator('header .settings-link').getAttribute('aria-current')) === 'page',
    `${label}: on Settings the gear is marked, no entry of the rail`,
  );
  await context.close();
};

export const navigation = async (browser, server) => {
  const origin = server.origin;
  for (const lang of ['en', 'de']) {
    for (const width of [320, 360]) {
      await bar(browser, origin, lang, width);
      await gear(browser, origin, lang, width);
      await parts(browser, origin, lang, width);
    }
    await opened(browser, origin, lang);
    await taps(browser, origin, lang);
    await tabWords(browser, origin, lang);
    await rail(browser, origin, lang);
  }
};
