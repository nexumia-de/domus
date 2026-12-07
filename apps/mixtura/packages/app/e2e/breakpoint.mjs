/* global document, getComputedStyle, innerWidth -- in functions the page runs */
// Dark mode and the breakpoints (design D3): a walk through every destination
// at 719 px (bottom bar), 720 px (rail, one pane), 839 px and 840 px (rail,
// two panes), in dark, checking where the navigation is, that the title is the
// destination's and nothing scrolls sideways. Screenshots go to dist/walk/.
//
//   node e2e/breakpoint.mjs
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launch, throttle } from './browser.mjs';
import { expect, serve } from './serve.mjs';

const OUT = resolve('dist', 'walk');
mkdirSync(OUT, { recursive: true });
const site = await serve();
const browser = await launch();

for (const width of [719, 720, 839, 840]) {
  const rail = width >= 720;
  const panes = width >= 840;
  const context = await browser.newContext({
    viewport: { width, height: 720 },
    colorScheme: 'dark',
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await throttle(page, process.argv.slice(2));
  await page.goto(site.url, { waitUntil: 'load' });
  await page.locator('nav.fr-nav').waitFor();
  expect(
    (await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) ===
      'rgb(22, 19, 15)',
    `${width}: the dark tokens are applied`,
  );
  for (const name of ['Drinks', 'Templates', 'Stock', 'Settings']) {
    // Settings is the icon in the header, not an entry of the bar.
    await (
      name === 'Settings'
        ? page.locator('.fr-header').getByRole('link', { name, exact: true })
        : page.locator('nav.fr-nav').getByRole('link', { name, exact: true })
    ).click();
    await page
      .locator('.fr-header h1', { hasText: new RegExp(`^${name}$`) })
      .last()
      .waitFor();
    // A screen may draw the shell again once its data is there, so the bar can be gone for a
    // moment: wait until it is laid out before measuring it.
    // Settings is a pushed page: the bottom bar is hidden there on a phone.
    let box = null;
    for (let tries = 0; box === null && tries < 50 && (rail || name !== 'Settings'); tries++) {
      await page.locator('nav.fr-nav').waitFor();
      box = await page.locator('nav.fr-nav').boundingBox();
    }
    if (rail || name !== 'Settings')
      expect(
        rail ? box.x === 0 && box.width === 88 : box.y > 360 && box.width === width,
        `${width}: ${name} with the ${rail ? 'rail' : 'bottom bar'}`,
      );
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(!wide, `${width}: no sideways scrolling on ${name}`);
    await page.screenshot({ path: join(OUT, `dark-${name.toLowerCase()}-${width}.png`) });
  }
  await page.goto(`${site.url}#/drinks/daiquiri`);
  await page
    .locator('.fr-header h1', { hasText: /Daiquiri/ })
    .last()
    .waitFor();
  const two = await page.locator('.pane:visible').count();
  expect(panes ? two === 2 : two === 1, `${width}: ${two} pane(s) with a drink open`);
  await page.screenshot({ path: join(OUT, `dark-spec-${width}.png`) });
  await context.close();
}
await browser.close();
await site.close();
