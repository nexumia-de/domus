// Stage 1d of a run (issue 232): an amount typed before the name goes into the amount field, where
// it can be seen and changed before Add, and the thing joins the one on the list. On a device of
// its own, so the entries of the other stages stay as they are.
import { newDevice } from '@nexumia-de/hospes/testing/browser';
import { ok, openApp, rows, said } from './driver.mjs';

export async function amountStage(run) {
  const { t, server } = run;
  const { context, page } = await newDevice(run.browser, {
    origin: server.origin,
    allowed: [server.origin],
    locale: run.locale,
    width: run.width,
    height: run.height,
    problems: run.problems,
  });
  page.setDefaultTimeout(8_000);
  try {
    await openApp(page, server.origin);
    const form = page.locator('.add-form');
    const name = form.getByLabel(t.list.addLabel, { exact: true });
    const amount = form.getByLabel(t.list.amountLabel, { exact: true });
    const add = async (toast) => {
      await name.press('Enter');
      await said(page, toast);
    };
    const entry = async (wanted) => (await rows(page)).find((r) => r.name === wanted);

    await name.pressSequentially('2 kg Potatoes');
    await ok(run, 'typed amount: it shows in the amount field before Add', async () => {
      return (await amount.isVisible()) && (await amount.inputValue()) === '2 kg';
    });
    await add(t.list.added('Potatoes'));
    await ok(run, 'typed amount: the entry has the name and the amount', async () => {
      return (await entry('Potatoes'))?.amount === '2 kg' && (await amount.inputValue()) === '';
    });
    await name.fill('potatoes');
    await add(t.list.raised('Potatoes'));
    await ok(run, 'typed amount: the same thing without one joins the entry', async () => {
      return (await rows(page)).length === 1;
    });

    await name.fill('3x Lemons');
    await amount.fill('4');
    await add(t.list.added('Lemons'));
    await ok(run, 'typed amount: one changed in the field wins', async () => {
      return (await entry('Lemons'))?.amount === '4';
    });

    await name.fill('6 Eggs');
    const read = await amount.inputValue();
    await amount.fill('');
    await add(t.list.added('6 Eggs'));
    await ok(run, 'typed amount: clearing it keeps the name as typed', async () => {
      return read === '6' && (await entry('6 Eggs'))?.amount === '';
    });
    await name.fill('7 Up');
    await ok(run, 'typed amount: a number in a name is none', async () => {
      return (await amount.inputValue()) === '';
    });
  } finally {
    await context.close();
  }
}
