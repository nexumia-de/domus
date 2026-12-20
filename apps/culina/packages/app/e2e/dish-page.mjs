// The page of a shipped dish in a browser (issue 55): the amounts of the pieces read like a cook
// writes them ("¼ Onion", not "½ pcs (0.2)"); the star and the copy button say what each does; from
// 720 px the dish is one reading column beside Cook's list, the star in the header with the name;
// on a phone the list is hidden. Real shipped content and catalogue, English and German.
// What it does not prove: a real phone or desktop, a screen reader, a cook reading the nouns.
import { check, watch } from './harness.mjs';
import { layout } from './editor-helpers.mjs';

const DISH = 'risotto-alla-milanese';
const TEXT = {
  en: {
    locale: 'en-US',
    onion: /^Onions?$/,
    copy: 'Copy to my notebook to change it',
    hint: 'The star marks a favourite.',
    back: 'Back to the list',
  },
  de: {
    locale: 'de-DE',
    onion: /^Zwiebeln?$/,
    copy: 'In mein Notizbuch kopieren, um es zu ändern',
    hint: 'Der Stern markiert einen Favoriten.',
    back: 'Zurück zur Liste',
  },
};

const open = async (page, origin) => {
  await page.goto('about:blank');
  await page.goto(`${origin}/?no-sw&e2e-store#/classic/${DISH}`);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.locator('.recipe-line').first().waitFor();
};

export const dishPage = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    for (const [width, height] of [
      [360, 720],
      [1280, 800],
    ]) {
      const label = `${width}px dish page (${lang})`;
      const context = await browser.newContext({
        viewport: { width, height },
        locale: t.locale,
        serviceWorkers: 'block',
      });
      const problems = watch(context, server.origin);
      const page = await context.newPage();
      await open(page, server.origin);

      const onion = await page
        .locator('.recipe-line')
        .evaluateAll((rows) =>
          rows
            .map((r) => [
              r.querySelector('.recipe-amount')?.textContent,
              r.querySelector('.recipe-name')?.textContent,
            ])
            .filter(([, name]) => /^(Onions?|Zwiebeln?)$/.test(name ?? '')),
        );
      check(
        onion.length === 1 && /^[¼½¾1]$/.test(onion[0][0]) && t.onion.test(onion[0][1]),
        `${label}: the onion is a figure and its noun (${JSON.stringify(onion)})`,
      );
      check(
        !(await page.locator('.recipe-amount').allInnerTexts()).some((a) =>
          /pcs|Stück|\(\d/.test(a),
        ),
        `${label}: no amount says pcs or an exact count in brackets`,
      );
      check(
        (await page.locator('.favourite-status').innerText()) === '' &&
          (await page.locator('.source-block').textContent()).includes(t.hint) &&
          (await page.getByRole('button', { name: t.copy }).count()) === 1,
        `${label}: the star says what it is for, the button says it copies`,
      );
      check(
        (await page.locator('header .favourite-toggle').count()) === 1,
        `${label}: the star stands in the header with the name`,
      );

      const box = async (selector) => page.locator(selector).first().boundingBox();
      const card = await box('.dish-card');
      const back = page.locator(`header a[aria-label="${t.back}"]`);
      const pane = page.locator('.cook-pane');
      if (width >= 720) {
        const side = await box('.cook-pane');
        check(
          card.width <= 720 &&
            side !== null &&
            side.x + side.width <= card.x &&
            (await pane.isVisible()),
          `${label}: one reading column of at most 720 px (${Math.round(card.width)}) beside Cook's list`,
        );
        check(
          (await pane.locator('a[aria-current="page"]').count()) === 1 &&
            (await back.isVisible()) === false,
          `${label}: the list marks the dish shown and the way back is hidden`,
        );
      } else {
        check(
          !(await pane.isVisible()) && (await back.isVisible()),
          `${label}: the list is hidden and "Back to the list" shows`,
        );
        await layout(page, label);
      }
      check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
      await context.close();
    }
  }
};
