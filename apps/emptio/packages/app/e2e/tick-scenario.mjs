// Stage 1c of a run (issue 227): ticking says what was bought and offers Undo, and the Undo on the
// screen always belongs to the last action. Leaves the entries of the list stage as they were and
// one bought entry of its own.
import { add, ok, rowOf, rows, said } from './driver.mjs';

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
