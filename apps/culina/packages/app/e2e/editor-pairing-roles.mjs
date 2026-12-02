// "Goes with" in the dish editor, grouped by role, in English and German at 360 px: the offers
// stand under the headings of the roles a cook looks for, in the table's order; a tap puts an
// offer in a slot of its role (an open slot of the role is filled, else a new slot of it), and
// where the role is taken the offer is a garnish, as before. Whether the groups help a cook is
// tested nowhere.
import { check, watch } from './harness.mjs';
import { rowNamed } from './catalogue-helpers.mjs';
import { formReady, layout, open } from './editor-helpers.mjs';

const HEADINGS = {
  en: [
    'Another vegetable',
    'A protein',
    'A spice or aromatic',
    'Something for the sauce',
    'To finish',
    'Something else',
  ],
  de: [
    'Noch ein Gemüse',
    'Ein Eiweißträger',
    'Ein Gewürz oder Aroma',
    'Etwas für die Soße',
    'Zum Abschluss',
    'Etwas anderes',
  ],
};

export const editorPairingRoles = async (browser, server) => {
  for (const [lang, addSlot, searchLabel, search, oil] of [
    ['en', 'Add an ingredient or component', 'Search your notebook', 'tomatoes', /oil/i],
    ['de', 'Zutat oder Komponente hinzufügen', 'Im Notizbuch suchen', 'Tomaten', /öl/i],
  ]) {
    const label = `360px editor goes with by role (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: lang === 'de' ? 'de-DE' : 'en-GB',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await open(page, server.origin, 'dishes/new');
    await formReady(page);
    await page.getByRole('button', { name: addSlot }).click();
    await page.getByLabel(searchLabel).fill(search);
    await page.locator('.picker-catalogue .picker-choice').first().click();
    const section = page.locator('.pairing-suggest');
    await section.locator('.pairing-proven button.pairing-add').first().waitFor();

    const headings = (await section.locator('.pairing-role').allInnerTexts()).map((h) => h.trim());
    const order = headings.map((h) => HEADINGS[lang].indexOf(h));
    check(
      headings.length >= 2 &&
        order.every((i) => i >= 0) &&
        order.every((i, n) => n === 0 || i !== order[n - 1]),
      `${label}: the offers stand under role headings, none twice in a row (${headings.join(' | ')})`,
    );
    const stray = await section.evaluate(
      (s) =>
        [...s.querySelectorAll('.pairing-group')].filter(
          (g) => g.querySelectorAll('button.pairing-add').length === 0 || !g.dataset.role,
        ).length,
    );
    check(stray === 0, `${label}: every group holds offers and names its role (${stray})`);
    check(
      (await section.locator('.pairing-role-basis').first().innerText()).length > 20,
      `${label}: the grouping is said to be the app's judgement`,
    );
    await layout(page, label);

    // The draft opened again while the catalogue comes in late: the offers are grouped again
    // once it is there, not left under "Something else".
    if (lang === 'en') {
      const grouped = await section
        .locator('.pairing-proven')
        .first()
        .evaluate((l) => l.closest('.pairing-groups').innerText);
      // The draft is kept after a pause of 300 ms in the editing.
      await page.waitForTimeout(1000);
      let release;
      const held = new Promise((r) => (release = r));
      await page.route('**/catalogue.json', async (route) => {
        await held;
        await route.continue();
      });
      await page.reload();
      await formReady(page);
      await section.locator('.pairing-proven button.pairing-add').first().waitFor();
      await page.waitForTimeout(500);
      release();
      await page.waitForTimeout(1000);
      const later = await section
        .locator('.pairing-proven')
        .first()
        .evaluate((l) => l.closest('.pairing-groups').innerText);
      await page.unroute('**/catalogue.json');
      check(
        later === grouped,
        `${label}: with the catalogue late, the offers are grouped as before once it is there (${later.replace(/\s+/g, ' ').slice(0, 160)})`,
      );
    }

    const slotRole = (n) =>
      page.locator('.slot-edit').nth(n).locator('select').first().inputValue();
    const names = async () =>
      (await page.locator('.slot-edit .pick-name').allInnerTexts()).map((s) => s.trim());
    const offer = (id) => section.locator(`.pairing-proven li[data-ingredient="${id}"] button`);

    // Tomatoes fill the main element. An empty slot is added: its role is the next open one, the
    // sauce. Olive oil is a sauce, so a tap fills that slot and adds none.
    await page.getByRole('button', { name: addSlot }).click();
    check((await page.locator('.slot-edit').count()) === 2, `${label}: an empty second slot`);
    check((await slotRole(1)) === 'sauce', `${label}: the empty slot is a sauce`);
    await offer(rowNamed('Oil, olive, salad or cooking').id).click();
    // The catalogue ingredient is copied into the notebook first and lands a moment later.
    await page.waitForFunction(
      (source) =>
        new RegExp(source, 'i').test(
          document.querySelectorAll('.slot-edit .pick-name')[1]?.textContent ?? '',
        ),
      oil.source,
    );
    check(
      (await page.locator('.slot-edit').count()) === 2 && (await slotRole(1)) === 'sauce',
      `${label}: olive oil fills the open sauce slot (${(await names()).join(' | ')})`,
    );
    // Basil is a herb to finish: a new garnish slot, none being open.
    await offer(rowNamed('Basil, fresh').id).click();
    await page.waitForFunction(() => document.querySelectorAll('.slot-edit').length === 3);
    check((await slotRole(2)) === 'garnish', `${label}: basil is added as a garnish`);
    // Control: garlic is an aromatic and the sauce slot is filled by the olive oil, so it is a
    // garnish, as before.
    const garlic = rowNamed('Garlic').id;
    check(
      (await section
        .locator(
          `.pairing-group[data-role="spice"] .pairing-proven li[data-ingredient="${garlic}"]`,
        )
        .count()) === 1,
      `${label}: garlic stands under the aromatics`,
    );
    await offer(garlic).click();
    await page.waitForFunction(() => document.querySelectorAll('.slot-edit').length === 4);
    check(
      (await slotRole(3)) === 'garnish' && (await slotRole(1)) === 'sauce',
      `${label}: garlic finds no open sauce slot and is added as a garnish`,
    );
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
