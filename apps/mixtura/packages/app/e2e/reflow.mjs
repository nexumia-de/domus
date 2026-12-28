// Reflow and text size (WCAG 2.2 SC 1.4.4 and 1.4.10, docs/design.md): on
// every route the page does not scroll sideways and no essential text is cut
// off, with the text at 200 % at the phone's 360 px, and at 320 px wide with
// the text at 100 % and at 200 %, in English and in German. No word of a
// header title (issue 152) or of a button in the action bar (issue 271) is
// broken without a hyphen, at 100 % also with a system font wider than this
// computer's.
//
//   node e2e/reflow.mjs
import { titleFault } from '@nexumia-de/hospes/testing/title';
import { launch } from './browser.mjs';
import { barFaults, findings } from './cut-off.mjs';
import { expect, serve } from './serve.mjs';

const routes = [
  ['drinks', '#/drinks'],
  ['drinks-filters', '#/drinks?sheet=filters'],
  ['spec', '#/drinks/daiquiri'],
  ['spec-batch', '#/drinks/daiquiri?sheet=batch'],
  ['swap', '#/drinks/daiquiri?swap='],
  ['swap-sheet', '#/drinks/daiquiri?swap=&sheet=line-0'],
  ['editor', '#/drinks/new'],
  ['versions', '#/drinks/daiquiri/versions'],
  ['family', '#/drinks/daiquiri/family'],
  ['templates', '#/templates'],
  ['template', '#/templates/daiquiri'],
  ['stock', '#/stock'],
  ['stock-spaces', '#/stock?sheet=spaces'],
  ['buy-next', '#/stock/buy-next'],
  ['settings', '#/settings'],
  ['data', '#/settings/data'],
  ['about', '#/about'],
  ['not-found', '#/nowhere'],
];
// Names the frame has to help with: one no dictionary knows, and one with a no-break
// space. Not at 200 %: the first needs more lines than a title has
// (packages/host/docs/frame.md).
const names = [
  ['long-name', '#/drinks/humuhumunukunukuapuaa'],
  ['no-break-space', '#/drinks/whiskey-peach-smash'],
];
const sizes = [
  ['360 px, text 200 %', 360, 720, true],
  ['320 px, text 100 %', 320, 640, false],
  ['320 px, text 200 %', 320, 640, true],
];

const site = await serve();
const browser = await launch();
const problems = [];
const walk = async (locale, [label, width, height, text]) => {
  const context = await browser.newContext({
    viewport: { width, height },
    bypassCSP: true,
    locale,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  for (const [name, address] of text ? routes : [...routes, ...names]) {
    await page.goto('about:blank');
    await page.goto(`${site.url}${address}`, { waitUntil: 'load' });
    await page.locator('.fr-header h1').last().waitFor({ timeout: 5000 });
    if (text) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.waitForTimeout(400);
    for (const finding of await page.evaluate(findings))
      problems.push(`${locale} ${label} ${name}: ${finding}`);
    for (const wide of text ? [false] : [false, true]) {
      const fault = await titleFault(page, { wide });
      if (fault)
        problems.push(`${locale} ${label} ${name}: title${wide ? ', wide font' : ''} ${fault}`);
      for (const bar of await page.evaluate(barFaults, wide))
        problems.push(`${locale} ${label} ${name}: action bar${wide ? ', wide font' : ''} ${bar}`);
    }
  }
  await context.close();
};
// The two languages side by side; each has its own profile.
for (const size of sizes) await Promise.all(['en-GB', 'de-DE'].map((locale) => walk(locale, size)));
if (problems.length > 0) console.log(problems.join('\n'));
expect(
  problems.length === 0,
  `no sideways scrolling, cut-off text, title or action bar label broken without a hyphen on ${routes.length} routes x ${sizes.length} sizes, English and German`,
);
await browser.close();
await site.close();
