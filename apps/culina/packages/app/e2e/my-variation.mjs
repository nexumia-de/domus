// "Save as my variation" on a shipped frame (docs/behaviour.md#my-variation, issue 70), at 360 x 720
// in English and German on the real shipped files and an empty notebook: the grain salad with
// bulgur chosen offers "Grain salad (Bulgur)" as the name, a name typed stays while the portions
// change, saving opens the own dish, which says "Based on" with the way back; the frame lists it
// under "My variations" with its verdict after a reload; Delete takes the row away and Undo brings
// it back; an empty name saves nothing; Today offers the frame with another option once the
// variation went well, and the tap opens it chosen. Control: before a save there is no list.
// What it does not prove: a real phone, a screen reader, two tabs, the export (test/my-variation.test.ts).
import { check, watch } from './harness.mjs';
import { layout, listStore, open } from './editor-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    bulgur: 'Bulgur',
    save: 'Save as my variation',
    label: 'Name of your variation',
    offered: 'Grain salad (Bulgur)',
    mine: 'Sunday salad',
    confirm: 'Save',
    needsName: 'Give it a name to save it.',
    basedOn: 'Based on: Grain salad',
    frame: 'Grain salad',
    heading: 'My variations',
    good: 'Good',
    verdict: 'Last time: good',
    remove: 'Delete',
    undo: 'Undo',
    reason: '“Sunday salad” went well. This time with: ',
    other: 'Other ideas',
  },
  de: {
    locale: 'de-DE',
    bulgur: 'Bulgur',
    save: 'Als meine Variante speichern',
    label: 'Name deiner Variante',
    offered: 'Getreidesalat (Bulgur)',
    mine: 'Sonntagssalat',
    confirm: 'Speichern',
    needsName: 'Gib ihr einen Namen, um sie zu speichern.',
    basedOn: 'Beruht auf: Getreidesalat',
    frame: 'Getreidesalat',
    heading: 'Meine Varianten',
    good: 'Gut',
    verdict: 'Letztes Mal: gut',
    remove: 'Löschen',
    undo: 'Rückgängig',
    reason: '„Sonntagssalat“ ist gelungen. Diesmal mit: ',
    other: 'Andere Ideen',
  },
};

export const myVariation = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const x = TEXT[lang];
    const label = `360px my variation (${lang})`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: x.locale,
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    const go = (hash) => open(page, server.origin, hash);
    const list = page.locator('.my-variations li');

    await go('classic/grain-salad');
    const saveButton = page.getByRole('button', { name: x.save, exact: true });
    await saveButton.waitFor();
    check((await list.count()) === 0, `${label}: control, no list before a save`);
    await page.locator('.filling-choice select').first().selectOption({ label: x.bulgur });
    await saveButton.click();
    const name = page.getByLabel(x.label, { exact: true });
    check(
      (await name.inputValue()) === x.offered,
      `${label}: the name offered has the option chosen (${await name.inputValue()})`,
    );
    check(
      await name.evaluate((n) => n === document.activeElement),
      `${label}: the name has the focus`,
    );
    await layout(page, `${label}, the name open`);
    const [saveBox, barBox] = await Promise.all([
      page.locator('.variation-form .keep-button').boundingBox(),
      page.locator('.dish-cook-bar').boundingBox(),
    ]);
    check(
      saveBox.y > 0 && saveBox.y + saveBox.height <= barBox.y,
      `${label}: Save stands above the bar of "Cook step by step"`,
    );

    const confirm = page.locator('.variation-form').getByRole('button', { name: x.confirm });
    await name.fill('  ');
    await confirm.click();
    check(
      (await page.locator('.variation-save [role="status"]').innerText()) === x.needsName &&
        (await listStore(page, 'dishes')).length === 0,
      `${label}: an empty name says so and saves nothing`,
    );
    await name.fill(x.mine);
    await page.locator('.dish-card .stepper button').last().click();
    check(
      (await name.isVisible()) && (await name.inputValue()) === x.mine,
      `${label}: a change of the portions keeps the name typed`,
    );
    await confirm.click();
    await page.getByRole('heading', { level: 1, name: x.mine }).waitFor();
    const [dish] = await listStore(page, 'dishes');
    check(
      dish.basedOn === 'grain-salad' && dish.name === x.mine && dish.portions === 3,
      `${label}: one own dish, linked to the frame, for the portions shown (${dish.portions})`,
    );
    check(
      (await page.locator('.recipe-block').first().innerText()).includes(x.bulgur),
      `${label}: the own dish has the bulgur`,
    );
    check(
      (await page.locator('.based-on').innerText()) === x.basedOn,
      `${label}: the own dish says "${await page.locator('.based-on').innerText()}"`,
    );
    await layout(page, `${label}, the own dish`);

    // It went well: the frame lists it with the verdict, also after a fresh load.
    await page.locator('.dish-verdict-change').click();
    await page.getByRole('button', { name: x.good, exact: true }).click();
    await page.locator('.verdict-prompt').waitFor({ state: 'detached' });
    await page.locator('.based-on a').click();
    await page.getByRole('heading', { level: 1, name: x.frame, exact: true }).waitFor();
    await go('classic/grain-salad');
    await list.first().waitFor();
    check(
      (await page.getByRole('heading', { level: 2, name: x.heading }).isVisible()) &&
        (await list.locator('.entry-name').allInnerTexts()).join('|') === x.mine &&
        (await list.locator('.entry-meta').innerText()) === x.verdict,
      `${label}: "${x.heading}" lists it with "${x.verdict}"`,
    );
    await layout(page, `${label}, the frame with its variation`);

    // Today: the frame with another option, somewhere on the walk; the tap chooses it.
    await go('cook');
    const idea = page.locator('.cook-ideas a.idea-row, .cook-ideas .idea-main', {
      hasText: x.reason,
    });
    await page.locator('.cook-ideas[data-drawn]').waitFor();
    for (let i = 0; i < 60 && (await idea.count()) === 0; i += 1)
      await page.getByRole('button', { name: x.other }).first().click();
    const reason = await idea.first().locator('.idea-reason').innerText();
    check(reason.startsWith(x.reason), `${label}: Today says "${reason}"`);
    await layout(page, `${label}, Today`);
    const link = idea.first();
    if ((await link.evaluate((n) => n.tagName)) === 'A') await link.click();
    else await link.locator('.idea-cook').click();
    await page.getByRole('heading', { level: 1, name: x.frame, exact: true }).waitFor();
    const chosen = await page
      .locator('.filling-choice select')
      .evaluateAll((all) => all.map((s) => s.selectedOptions[0].textContent));
    check(
      chosen.includes(reason.slice(x.reason.length)),
      `${label}: the frame opens with that option chosen (${chosen.join('|')})`,
    );

    // Delete and Undo.
    await list.locator('a').first().click();
    await page.getByRole('heading', { level: 1, name: x.mine }).waitFor();
    await page.getByRole('button', { name: x.remove, exact: true }).click();
    const undo = page.getByRole('button', { name: x.undo, exact: true });
    await undo.waitFor();
    await page.evaluate(() => (window.location.hash = '#/classic/grain-salad'));
    await page.getByRole('heading', { level: 1, name: x.frame, exact: true }).waitFor();
    check((await list.count()) === 0, `${label}: deleted, the row is gone from the frame`);
    await undo.click();
    await list.first().waitFor();
    check((await list.count()) === 1, `${label}: Undo brings the row back`);
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();
  }
};
