// The parts of a dish are named once (issue 142; docs/behaviour.md, Classics): in the ingredients
// of a dish page and on "Get ready", in English and German at 360 px, on the real shipped files
// and an empty notebook. The burrito, all of recipes, has no "For the dish"; its optional part
// says so in its heading. Its copy in the notebook the same. Controls: the pizza keeps "For the
// dish" for its plain ingredients, without the dough listed above. Chromium at 360 px; no real phone, no screen reader. Every dish: test/dish-slots.test.ts.
import { check, watch } from './harness.mjs';
import { layout, open } from './editor-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    dish: 'For the dish',
    salsa: 'Fresh tomato salsa',
    optional: 'optional',
    dough: /dough/i,
    cook: 'Cook step by step',
    keep: 'Copy to my notebook to change it',
  },
  de: {
    locale: 'de-DE',
    dish: 'Für das Gericht',
    salsa: 'Frische Tomatensalsa',
    optional: 'optional',
    dough: /teig/i,
    cook: 'Schritt für Schritt kochen',
    keep: 'In mein Notizbuch kopieren, um es zu ändern',
  },
};

const tidy = (texts) => texts.map((s) => s.replace(/\s+/g, ' ').trim());

/** The headings and the names of the lines under a block's selector. */
const listed = async (page, block) => {
  const host = page.locator(block);
  await host.first().waitFor();
  return {
    headings: tidy(await host.locator('h3').allInnerTexts()),
    names: tidy(await host.locator('.recipe-name').allInnerTexts()),
  };
};

const namedOnce = (x, label, { headings, names }) => {
  const parts = headings.map((h) => h.replace(` ${x.optional}`, ''));
  check(
    parts.length === 6 && !parts.includes(x.dish) && !names.some((n) => parts.includes(n)),
    `${label}: no "${x.dish}", and no line repeats a part (${headings.join('|')})`,
  );
  check(
    headings.filter((h) => h.endsWith(x.optional)).join('|') === `${x.salsa} ${x.optional}`,
    `${label}: only the optional part says so, in its heading`,
  );
};

export const dishParts = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const x = TEXT[lang];
    const label = `360px dish parts (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: x.locale,
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const ingredients = '.recipe-block:not(.method-block)';

    await open(page, server.origin, 'classic/burrito');
    const burrito = await listed(page, ingredients);
    namedOnce(x, `${label}, the burrito`, burrito);
    await layout(page, `${label}, the burrito`);
    await page.getByRole('link', { name: x.cook }).click();
    namedOnce(x, `${label}, Get ready`, await listed(page, '.cook-ready'));
    await layout(page, `${label}, Get ready`);

    await open(page, server.origin, 'classic/pizza-margherita');
    const pizza = await listed(page, ingredients);
    const own = tidy(
      await page.locator(`ul.recipe-lines[aria-label="${x.dish}"] .recipe-name`).allInnerTexts(),
    );
    check(
      pizza.headings.at(-1) === x.dish &&
        pizza.headings.some((h) => x.dough.test(h)) &&
        own.length > 0 &&
        !own.some((n) => pizza.headings.includes(n)),
      `${label}: control, the pizza's plain ingredients stay under "${x.dish}" (${own.join('|')})`,
    );

    await open(page, server.origin, 'classic/burrito');
    await page.getByRole('button', { name: x.keep }).click();
    await page.waitForURL(/#\/dishes\//);
    namedOnce(x, `${label}, the kept burrito`, await listed(page, ingredients));
    await layout(page, `${label}, the kept burrito`);
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
