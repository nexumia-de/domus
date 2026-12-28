// The header's titles at 320 px (issue 152), English and German: a dish page has three actions in
// the header, which leaves its title about 104 px. No word is broken without a hyphen, neither one
// the browser's dictionary divides nor a capitalised English one it leaves whole, with this
// computer's system font and with a wider one; a title that fits is left as it is, also after the
// window became wide again. What it does not prove: a real phone, a browser other than Chromium.
import { readFileSync } from 'node:fs';
import { titleFault } from '@nexumia-de/hospes/testing/title';
import { check, watch } from './harness.mjs';

const DISHES = ['fr/mayonnaise', 'de/sauerbraten'].map((file) =>
  JSON.parse(readFileSync(new URL(`../data/classics/${file}.json`, import.meta.url), 'utf8')),
);

export const titleWords = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const context = await browser.newContext({
      viewport: { width: 320, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-US',
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const heading = page.locator('.fr-title');
    const noFault = async (what) => {
      for (const wide of [false, true]) {
        const fault = await titleFault(page, { wide });
        check(
          fault === undefined,
          `320px title of ${what} (${lang}${wide ? ', wide font' : ''}): no word broken without a hyphen (${fault ?? 'fine'})`,
        );
      }
    };
    for (const route of ['dishes', 'cook', 'stock', 'techniques', 'settings', 'import']) {
      await page.goto('about:blank');
      await page.goto(`${server.origin}/?no-sw#/${route}`);
      await heading.waitFor();
      await noFault(route);
    }
    for (const dish of DISHES) {
      await page.setViewportSize({ width: 320, height: 720 });
      await page.goto('about:blank');
      await page.goto(`${server.origin}/?no-sw#/classic/${dish.id}`);
      await page.locator('.recipe-line').first().waitFor();
      await noFault(dish.id);
      const hyphens = () => heading.getAttribute('data-wrap');
      check(
        (await hyphens()) !== null,
        `320px title of ${dish.id} (${lang}): control: it needs one`,
      );
      await page.setViewportSize({ width: 600, height: 720 });
      await page.waitForFunction(() => !document.querySelector('.fr-title').dataset.wrap);
      check(
        (await heading.textContent()) === dish.name[lang],
        `600px title of ${dish.id} (${lang}): it fits, so nothing is left in it`,
      );
    }
    check(problems.length === 0, `320px titles (${lang}): no problems ${problems.join('; ')}`);
    await context.close();
  }
};
