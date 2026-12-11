/* global document, getComputedStyle -- in functions the page runs */
// The template page at 320 and 360 px and at desktop size (issue 96): on every
// template the parts of a slot stay on one line inside the card, and no text
// above the list of drinks carries a field name or a docs path; every page
// names the source of its ratios (issue 158).
//
//   node e2e/template-page.mjs
import { launch } from './browser.mjs';
import { expect, serve } from './serve.mjs';

const sizes = [
  [320, 640],
  [360, 720],
  [1200, 800],
];

/** Parts cells on more than one line or past the card, and texts that read as code. */
const findings = () => {
  const out = [];
  for (const parts of document.querySelectorAll('.slot-parts')) {
    const r = parts.getBoundingClientRect();
    const line = parseFloat(getComputedStyle(parts).lineHeight);
    const card = parts.closest('.card').getBoundingClientRect();
    if (r.height > line * 1.5)
      out.push(`"${parts.textContent}" wraps (${Math.round(r.height)} px)`);
    if (r.right > card.right) out.push(`"${parts.textContent}" leaves the card`);
  }
  // camelCase, a dotted field path (a web address such as iba-world.com is fine), a docs path.
  const code = /\b[a-z]+[A-Z]\w*\b|\b[a-z]+\.(?!com\b|org\b)[a-z]+\b|docs\/|\bschema\b/;
  for (const card of document.querySelectorAll(
    '.spec > .card:not(.card--flush), .spec > .two-col > .card',
  )) {
    const hit = card.innerText.match(code);
    if (hit) out.push(`code in the text: "${hit[0]}"`);
  }
  const ratios = [...document.querySelectorAll('.slots-card .meta dt')].find(
    (dt) => dt.textContent === 'Ratios from',
  );
  if (!/Cocktail Codex, ch\. [1-6]/.test(ratios?.nextElementSibling?.textContent ?? ''))
    out.push('no source of the ratios');
  return out;
};

const site = await serve();
const browser = await launch();
const problems = [];
let pages = 0;
for (const [width, height] of sizes) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto(`${site.url}#/templates`, { waitUntil: 'load' });
  const links = page.locator('.pane.list a[href^="#/templates/"]');
  await links.first().waitFor();
  const hrefs = await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')));
  for (const href of hrefs) {
    await page.goto(`${site.url}${href}`);
    await page.locator('.slots .slot-parts').first().waitFor();
    for (const finding of await page.evaluate(findings))
      problems.push(`${width} px ${href}: ${finding}`);
    pages++;
  }
  await context.close();
}
if (problems.length > 0) console.log(problems.join('\n'));
expect(pages >= 3 * 10, `all ten templates at ${sizes.length} sizes (${pages} pages)`);
expect(
  problems.length === 0,
  'the parts of every slot stay on one line, no template text reads as code and every page names the source of its ratios',
);
await browser.close();
await site.close();
