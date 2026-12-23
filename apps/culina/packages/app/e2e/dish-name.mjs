// The name of a dish in full on its page (docs/behaviour.md, "The name of the dish"; issue 258), at
// 360 x 720 and 1000 x 700, English and German: the first line of the page has the whole name, on
// one or more lines and nothing cut off, where the header alone cut it (the control at 360 px);
// while that line is in view the header does not paint the name a second time, scrolled away it
// does, and it stays the page's h1; the next screen has its title. The text of the name comes from
// the recipe's file. What it does not prove: a real phone, a screen reader.
import { readFileSync } from 'node:fs';
import { check, watch } from './harness.mjs';
import { layout } from './editor-helpers.mjs';

const DISHES = [
  { file: 'es/cocido-ordinario', cut: ['en', 'de'] },
  { file: 'th/kaeng-phet-kai', cut: ['de'] },
  { file: 'fr/ratatouille', cut: [] },
].map(({ file, cut }) => ({
  cut,
  dish: JSON.parse(readFileSync(new URL(`../data/classics/${file}.json`, import.meta.url), 'utf8')),
}));

const painted = (page, wanted) =>
  page
    .waitForFunction(
      (want) => getComputedStyle(document.querySelector('header h1')).opacity === want,
      wanted ? '1' : '0',
      { timeout: 5000 },
    )
    .then(() => true)
    .catch(() => false);

export const dishName = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    for (const [width, height] of [
      [360, 720],
      [1000, 700],
    ]) {
      const context = await browser.newContext({
        viewport: { width, height },
        locale: lang === 'de' ? 'de-DE' : 'en-US',
        serviceWorkers: 'block',
      });
      const problems = watch(context, server.origin);
      const page = await context.newPage();
      for (const { dish, cut } of DISHES) {
        const label = `${width}px name of ${dish.id} (${lang})`;
        await page.goto('about:blank');
        await page.goto(`${server.origin}/?no-sw&e2e-store#/classic/${dish.id}`);
        await page.locator('.recipe-line').first().waitFor();
        const line = page.locator('.dish-card > .dish-name');
        const seen = await line.evaluate((node) => ({
          text: node.textContent,
          whole: node.scrollHeight <= node.clientHeight && node.scrollWidth <= node.clientWidth,
          first: node === node.parentElement.firstElementChild,
        }));
        check(
          seen.text === dish.name[lang] && seen.whole && seen.first,
          `${label}: the first line of the page has it in full (${JSON.stringify(seen)})`,
        );
        const heading = page.getByRole('heading', { level: 1 });
        const clipped = await heading.evaluate((n) => n.scrollHeight > n.clientHeight + 1);
        if (width === 360 && cut.includes(lang))
          check(clipped, `${label}: control: the header alone cuts it off after two lines`);
        check(
          (await painted(page, false)) && (await heading.textContent()) === dish.name[lang],
          `${label}: the header does not repeat it above, and it is still the page's h1`,
        );
        if (width === 360) await layout(page, label);
        await page.evaluate(() => window.scrollTo(0, 600));
        check(await painted(page, true), `${label}: scrolled away, the header names the dish`);
        await page.evaluate(() => window.scrollTo(0, 0));
        check(await painted(page, false), `${label}: back at the top it stands there once again`);
      }
      await page.evaluate(() => (window.location.hash = '#/settings'));
      await page.locator('.dish-card').waitFor({ state: 'detached' });
      check(await painted(page, true), `${width}px (${lang}): the next screen has its title`);
      check(problems.length === 0, `${width}px names (${lang}): no console errors ${problems}`);
      await context.close();
    }
  }
};
