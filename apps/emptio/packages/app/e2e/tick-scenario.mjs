// Stage 1c of a run (issue 227): ticking says what was bought and offers Undo, and the Undo on the
// screen always belongs to the last action. Leaves the entries of the list stage as they were and
// one bought entry of its own.
import { newDevice } from '@nexumia-de/hospes/testing/browser';
import { add, ok, openApp, rowOf, rows, said } from './driver.mjs';

const toastOf = (page) => page.locator('.fr-toast');
const undoIn = (page, t) => toastOf(page).getByRole('button', { name: t.list.undo, exact: true });
const openNames = async (page) => (await rows(page)).filter((r) => !r.bought).map((r) => r.name);

/** Taps the tick box of an entry and waits until its row is drawn as (not) bought. */
async function tap(page, name, bought) {
  // (A plain click: `check()` would look at a box that the redraw has already replaced.)
  await rowOf(page, name).locator('.tick').click();
  await untilBought(page, name, bought);
}
const untilBought = (page, name, bought) =>
  page.waitForFunction(
    ([want, state]) =>
      [...document.querySelectorAll('.entry')].some(
        (row) =>
          row.querySelector('.entry-name').firstChild.textContent === want &&
          row.classList.contains('entry-bought') === state,
      ),
    [name, bought],
  );

export async function tickStage(run, { page }) {
  const { t, server } = run;
  await page.goto(`${server.origin}/#/`);
  await page.waitForSelector('.entry');

  await add(page, t, 'Soap');
  const before = await openNames(page);
  await ok(run, 'ticking right after an add: the toast is about the tick, with Undo', async () => {
    await tap(page, 'Milk', true);
    await said(page, t.list.ticked('Milk'));
    return (
      !(await toastOf(page).innerText()).includes(t.list.added('Soap')) &&
      (await undoIn(page, t).count()) === 1
    );
  });
  await ok(
    run,
    'Undo opens the ticked entry again at its place and keeps the added one',
    async () => {
      await undoIn(page, t).click();
      await untilBought(page, 'Milk', false);
      const after = await openNames(page);
      return after.includes('Soap') && after.join('|') === before.join('|');
    },
  );
  await ok(run, 'a second tick replaces the message: Undo is for the last one', async () => {
    await tap(page, 'Milk', true);
    await said(page, t.list.ticked('Milk'));
    await tap(page, 'Soap', true);
    await said(page, t.list.ticked('Soap'));
    await undoIn(page, t).click();
    await untilBought(page, 'Soap', false);
    return (await rows(page)).find((r) => r.name === 'Milk')?.bought === true;
  });
  await ok(run, 'unticking says that the entry is back, without Undo', async () => {
    await tap(page, 'Milk', false);
    await said(page, t.list.unticked('Milk'));
    return (await undoIn(page, t).count()) === 0;
  });
  await ok(run, 'an empty add field is no action: the Undo stays', async () => {
    await tap(page, 'Soap', true);
    await said(page, t.list.ticked('Soap'));
    await page.getByRole('button', { name: t.list.add, exact: true }).click();
    await page.waitForTimeout(300);
    return (await undoIn(page, t).count()) === 1;
  });
  await ok(run, 'an action without a message (Save) takes the older toast away', async () => {
    await rowOf(page, 'Soap').locator('.entry-text').click();
    const form = page.locator('.entry-form');
    await form.waitFor();
    const there = (await undoIn(page, t).count()) === 1;
    await form.getByRole('button', { name: t.entry.save, exact: true }).click();
    await page.waitForSelector('.entry');
    return there && (await toastOf(page).innerText()) === '';
  });
}

/**
 * An Undo works on the space shown, so showing another space's list takes the toast away: by the
 * header's list and by the choice in Settings. A device of its own with two spaces.
 */
export async function switchStage(run) {
  const { t, server, fake } = run;
  const { context, page } = await newDevice(run.browser, {
    origin: server.origin,
    allowed: [server.origin, fake.origin],
    locale: run.locale,
    width: run.width,
    height: run.height,
    problems: run.problems,
  });
  page.setDefaultTimeout(8_000);
  try {
    // The spaces are put into the database before the app starts, as the Household app would.
    await page.goto(`${server.origin}/manifest.webmanifest`);
    await page.addScriptTag({ content: run.seed });
    for (const name of ['Flat', 'Garden']) {
      await page.evaluate(async (name) => {
        const secret = globalThis.__seed.makeSecret();
        const address = 'family/household';
        await globalThis.__seed.putShared({ secret, name, address, token: 'none' });
      }, name);
    }
    await openApp(page, server.origin);
    const shown = () =>
      page.locator('.space-select').evaluate((s) => s.selectedOptions[0].textContent);
    const other = async () => ((await shown()) === 'Flat' ? 'Garden' : 'Flat');

    await add(page, t, 'Rope');
    await ok(run, "the header's list: showing another space takes the toast away", async () => {
      const there = (await undoIn(page, t).count()) === 1;
      const to = await other();
      await page.locator('.space-select').selectOption({ label: to });
      await page.waitForFunction(() => document.querySelectorAll('.entry').length === 0);
      return there && (await shown()) === to && (await toastOf(page).innerText()) === '';
    });
    await add(page, t, 'Seeds');
    await ok(run, 'Settings: showing another space takes the toast away', async () => {
      const to = await other();
      await page.locator('a[href="#/settings"]').first().click();
      const choice = page.locator('.choice-label', { hasText: to });
      await choice.waitFor();
      const there = (await undoIn(page, t).count()) === 1;
      await choice.click();
      await page.waitForFunction(
        (want) =>
          document.querySelector('.choice-label:has(input:checked) .choice-name')?.textContent ===
          want,
        to,
      );
      return there && (await toastOf(page).innerText()) === '';
    });
  } finally {
    await context.close();
  }
}
