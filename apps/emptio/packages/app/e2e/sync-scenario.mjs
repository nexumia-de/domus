// Stage 4 of a run: two devices of one household against the fake GitHub. A adds an entry and
// the fake receives a sealed file; B (opened afterwards) shows the entry; B ticks it, A does not
// read by itself and shows the tick when its list is pulled down (touch events dispatched by the
// script, not a real finger). What this does not prove: the real GitHub
// (its rate limits, its latency), two real devices, or a clock that differs between them.
import { MAIN } from '@nexumia-de/hospes/testing/fake-github';
import { everything, newDevice } from '@nexumia-de/hospes/testing/browser';
import { add, goTo, ok, openApp, rowOf, rows } from './driver.mjs';

const ADDRESS = 'me/household';
const SYNC_WAIT_MS = 15_000;

/**
 * Pulls the list down from its top with touch events, as a finger would (src/pull.ts). Returns
 * what the indicator showed on the way: a short pull, the pull that syncs, and after letting go.
 */
async function pullDown(page) {
  return page.evaluate(async () => {
    const main = document.querySelector('.app-main');
    const touch = (y) => new Touch({ identifier: 1, target: main, clientX: 180, clientY: y });
    const fire = (type, y) =>
      main.dispatchEvent(
        new TouchEvent(type, {
          bubbles: true,
          touches: type === 'touchend' ? [] : [touch(y)],
          changedTouches: [touch(y)],
        }),
      );
    const hint = document.querySelector('.pull-hint');
    const sign = hint.querySelector('.pull-sign');
    const seen = () => ({
      state: hint.dataset.pull,
      height: hint.getBoundingClientRect().height,
      text: hint.textContent,
      turn: sign.style.getPropertyValue('--pull-turn'),
      // The sign is inside the part of the hint that is out, so it is what the finger drags.
      signShown: sign.getBoundingClientRect().top >= hint.getBoundingClientRect().top - 12,
      spinning: getComputedStyle(sign).animationName,
    });
    fire('touchstart', 120);
    fire('touchmove', 180);
    const short = seen();
    for (let y = 200; y <= 320; y += 30) fire('touchmove', y);
    const armed = seen();
    await new Promise((r) => setTimeout(r, 50));
    fire('touchend', 320);
    return { short, armed, released: seen() };
  });
}

async function device(run, secret) {
  const { browser, server, fake, width, height, locale, problems } = run;
  const made = await newDevice(browser, {
    origin: server.origin,
    allowed: [server.origin, fake.origin],
    locale,
    width,
    height,
    problems,
  });
  made.page.setDefaultTimeout(8_000);
  const leaks = [];
  made.context.on('request', (r) => {
    if (new URL(r.url()).origin === server.origin && r.headers().authorization) leaks.push(r.url());
  });
  // The shared space is put into the database before the app starts, as the Household app would.
  await made.page.goto(`${server.origin}/manifest.webmanifest`);
  await made.page.addScriptTag({ content: run.seed });
  const id = await made.page.evaluate((args) => globalThis.__seed.putShared(args), {
    secret,
    name: 'Family',
    address: ADDRESS,
    token: MAIN,
  });
  await openApp(made.page, server.origin);
  return { ...made, id, leaks };
}

const inStep = (run, text) => text.startsWith(run.t.status.inStep('').split('·')[0].trim());
const statusOf = (page) => page.locator('.fr-sync').getAttribute('aria-label');
const waitInStep = (run, page) =>
  page.waitForFunction(
    (prefix) => document.querySelector('.fr-sync')?.getAttribute('aria-label')?.startsWith(prefix),
    run.t.status.inStep('').split('·')[0].trim(),
    { timeout: 15_000 },
  );

export async function syncStage(run) {
  const { t, fake } = run;
  const logFrom = fake.log.length;
  const probe = await run.browser.newContext();
  const page0 = await probe.newPage();
  await page0.goto(`${run.server.origin}/manifest.webmanifest`);
  await page0.addScriptTag({ content: run.seed });
  const secret = await page0.evaluate(() => globalThis.__seed.makeSecret());
  await probe.close();

  const a = await device(run, secret);
  await ok(
    run,
    'sync: device A shows the shared space by its name',
    async () => (await a.page.locator('.space-name').innerText()) === 'Family',
  );
  await add(a.page, t, 'Oat milk', { amount: '1 l' });
  const key = `${ADDRESS}:${a.id}/list.json`;
  // The first cycle of A already writes an empty file; the one that carries the entry follows
  // about 2 s after the add, so the file is opened (with the secret) until the entry is in it.
  const reader = await run.browser.newContext();
  const readerPage = await reader.newPage();
  await readerPage.goto(`${run.server.origin}/manifest.webmanifest`);
  await readerPage.addScriptTag({ content: run.seed });
  const names = async () =>
    fake.files.has(key)
      ? readerPage.evaluate((args) => globalThis.__seed.openFile(args), {
          secret,
          collection: 'list',
          content: fake.files.get(key).content,
        })
      : { names: [] };
  await ok(
    run,
    'sync: the fake receives the sealed file <space id>/list.json with the entry in it',
    async () => {
      for (let i = 0; i < 60 && !(await names()).names?.includes('Oat milk'); i += 1) {
        await a.page.waitForTimeout(250);
      }
      return (await names()).names?.includes('Oat milk');
    },
  );
  await ok(
    run,
    'sync: the stored text does not contain the entry name (plain or as base64)',
    async () => {
      // The whole name, with its space: a few letters alone turn up in sealed text by chance. The
      // sealed bytes are base64 inside the file, and GitHub gives the file as base64 again.
      const decoded = (base64) => Buffer.from(base64, 'base64').toString('latin1');
      const stored = fake.files.get(key)?.content ?? '';
      const file = decoded(stored);
      const data = decoded(JSON.parse(file).data ?? '');
      return [stored, file, data].every((text) => text !== '' && !text.includes('Oat milk'));
    },
  );
  await ok(run, 'sync: A reaches "In step"', async () => {
    await waitInStep(run, a.page);
    return inStep(run, await statusOf(a.page));
  });

  const b = await device(run, secret);
  await ok(run, 'sync: device B, opened afterwards, shows the entry', async () => {
    await rowOf(b.page, 'Oat milk').waitFor({ timeout: 15_000 });
    return (await rows(b.page)).find((r) => r.name === 'Oat milk')?.amount === '1 l';
  });
  await ok(run, 'sync: B reaches "In step"', async () => {
    await waitInStep(run, b.page);
    return inStep(run, await statusOf(b.page));
  });
  await ok(
    run,
    `sync: with a storage the icon's toast offers "${t.settings.syncNow}" and nothing else (issue 97)`,
    async () => {
      await b.page.locator('.fr-sync').click();
      const actions = b.page.locator('.fr-toast .fr-toast-action');
      await actions.first().waitFor();
      return (await actions.allInnerTexts()).join('|') === t.settings.syncNow;
    },
  );

  await rowOf(b.page, 'Oat milk').locator('.tick').check();
  // B syncs 2 s after its change; A has no timer and sees it when the list is pulled down.
  await b.page.waitForTimeout(3_000);
  await waitInStep(run, b.page);
  await ok(run, 'sync: without a pull, A does not read on its own', async () => {
    await a.page.waitForTimeout(3_000);
    return (await a.page.locator('.entry-bought').count()) === 0;
  });
  let pulled;
  await ok(run, "sync: pulling A's list down shows B's tick without a reload", async () => {
    pulled = await pullDown(a.page);
    await a.page.waitForSelector('.entry-bought', { timeout: SYNC_WAIT_MS });
    return (await rows(a.page)).find((r) => r.name === 'Oat milk')?.bought === true;
  });
  await ok(run, 'sync: the pull indicator follows the finger and turns', async () => {
    const { short, armed } = pulled;
    const follows = short.state === 'pulling' && short.height === 30 && armed.height === 88;
    const turns = short.turn === '127deg' && armed.turn === '270deg' && armed.state === 'armed';
    const words = short.text === run.t.list.pull && armed.text === run.t.list.release;
    return follows && turns && words && armed.signShown && short.spinning === 'none';
  });
  await ok(run, 'sync: let go, the indicator spins while the run lasts and then goes', async () => {
    const { released } = pulled;
    const spins = released.state === 'syncing' && released.spinning === 'pull-spin';
    await a.page.waitForSelector('.pull-hint[data-pull="idle"]', {
      state: 'attached',
      timeout: SYNC_WAIT_MS,
    });
    await a.page.waitForFunction(
      () => document.querySelector('.pull-hint').getBoundingClientRect().height === 0,
    );
    // The arrow spins on from where the finger left it, it does not jump back.
    return spins && released.turn === '270deg' && released.text === run.t.status.syncing;
  });
  await ok(run, 'sync: after that, A is in step again', async () => {
    await waitInStep(run, a.page);
    return true;
  });

  // Issue 125: B's Categories screen is drawn again by a cycle that brings A's change; the
  // control that had the keyboard focus keeps it (a new node, the same category and part).
  await goTo(b.page, '#/settings', t.settings.title);
  await goTo(b.page, '#/categories', t.categories.title);
  const held = b.page.locator('.categories [data-part="shown"]').first();
  await held.focus();
  const heldLabel = await held.getAttribute('aria-label');
  await b.page.evaluate(() => {
    document.activeElement.dataset.before = 'yes';
  });
  await add(a.page, t, 'Rye bread');
  await a.page.waitForTimeout(3_000);
  await waitInStep(run, a.page);
  await ok(
    run,
    'sync: a cycle that redraws Categories keeps the focus on the same switch',
    async () => {
      await b.page.evaluate(() => window.dispatchEvent(new Event('online')));
      await b.page.waitForFunction(() => !document.querySelector('[data-before]'), null, {
        timeout: SYNC_WAIT_MS,
      });
      await waitInStep(run, b.page);
      return b.page.evaluate(
        (label) =>
          document.activeElement?.getAttribute('data-part') === 'shown' &&
          document.activeElement.getAttribute('aria-label') === label,
        heldLabel,
      );
    },
  );

  // An error: the header icon says so and a slim banner offers Retry; nothing else changes.
  fake.fail.status = 500;
  await add(a.page, t, 'Honey');
  await ok(
    run,
    'sync error: the header icon turns to the error state and the banner offers Retry',
    async () => {
      await a.page.locator('.fr-banner:not([hidden])').waitFor({ timeout: 15_000 });
      const retry = a.page
        .locator('.fr-banner')
        .getByRole('button', { name: t.status.retry, exact: true });
      return (
        (await a.page.locator('.fr-sync').getAttribute('data-sync')) === 'failed' &&
        (await a.page.locator('.fr-banner').getAttribute('role')) === 'alert' &&
        (await retry.boundingBox()).height >= 44 &&
        (await a.page.locator('.fr-banner').boundingBox()).height < 70
      );
    },
  );
  fake.fail.status = undefined;
  await a.page
    .locator('.fr-banner')
    .getByRole('button', { name: t.status.retry, exact: true })
    .click();
  await ok(
    run,
    'sync error: Retry brings the icon back to synced and the banner goes',
    async () => {
      await a.page.locator('.fr-banner').waitFor({ state: 'hidden', timeout: 15_000 });
      await waitInStep(run, a.page);
      return (await a.page.locator('.fr-sync').getAttribute('data-sync')) === 'synced';
    },
  );

  await ok(run, 'sync: the token went to the fake only, with every request to it', () => {
    const mine = fake.log.slice(logFrom).filter((r) => r.method !== 'OPTIONS');
    return (
      mine.length > 0 &&
      mine.every((r) => r.token === MAIN) &&
      a.leaks.length + b.leaks.length === 0
    );
  });
  await ok(run, 'sync: no screen of either device shows the token', async () => {
    const text = (await everything(a.page)) + (await everything(b.page));
    return !text.includes(MAIN) && !text.includes(secret);
  });
  await reader.close();
  await a.context.close();
  await b.context.close();
}
