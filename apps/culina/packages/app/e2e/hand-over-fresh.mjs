// From a dish to the shopping list without setting anything up (issue 226, docs/behaviour.md, The
// offer on a dish's page), at 360 x 720 in English and German on the real shipped files and an
// empty device: the burrito offers its ingredients, the confirmation has what most kitchens have
// apart and unticked, what is ticked goes on the list, Undo takes it back, the stock stays empty.
// Then an own dish (the grain salad saved as a variation) at the portions shown, with the amounts
// its page shows. Last the burrito handed over twice at other portions, with a reload in between
// (issue 246), and in a device of its own the burrito and the white sauce, which share the salt,
// each handed over again in the other language (issue 295). Not proved here: a real phone, a screen reader; an own dish with a filling
// swapped or a batch in stock (test/hand-over-own.test.ts).
import { check, watch } from './harness.mjs';
import { layout, listStore, open } from './editor-helpers.mjs';
import { listEntries } from './hand-over.mjs';
import { stockItems } from './stock-helpers.mjs';

const TEXT = {
  en: {
    locale: 'en-US',
    needs: (n) => `This needs ${n} ingredients.`,
    some: (n, k) => `This needs ${n} ingredients; ${k} of them on the shopping list as needed now.`,
    open: 'Put on the shopping list',
    untick: 'Untick what you have.',
    usual: 'Usually in the kitchen: tick what you need',
    put: (n) => `Put ${n} on the list`,
    said: (n) => `Put ${n} on the shopping list.`,
    undo: 'Undo',
    took: 'Taken off the list: ',
    salt: 'Salt',
    oil: 'Canola oil',
    lard: 'Lard',
    water: /\bwater\b/i,
    save: 'Save as my variation',
    confirm: 'Save',
    more: 'More portions',
  },
  de: {
    locale: 'de-DE',
    needs: (n) => `Dafür braucht es ${n} Zutaten.`,
    some: (n, k) =>
      `Dafür braucht es ${n} Zutaten, ${k} davon wie jetzt gebraucht auf der Einkaufsliste.`,
    open: 'Auf die Einkaufsliste',
    untick: 'Nimm den Haken weg, wo du etwas schon hast.',
    usual: 'Meist schon in der Küche: hake an, was du brauchst',
    put: (n) => `${n} auf die Liste setzen`,
    said: (n) => `${n} auf die Einkaufsliste gesetzt.`,
    undo: 'Rückgängig',
    took: 'Von der Liste genommen: ',
    salt: 'Salz',
    oil: 'Rapsöl',
    lard: 'Schweineschmalz',
    water: /\bwasser\b/i,
    save: 'Als meine Variante speichern',
    confirm: 'Speichern',
    more: 'Mehr Portionen',
  },
};

/** The lines of a group: name, amount and whether ticked. */
const linesOf = (page, selector) =>
  page.locator(`.handover-confirm ${selector} .handover-line`).evaluateAll((rows) =>
    rows.map((row) => ({
      name: row.querySelector('.handover-name')?.textContent ?? '',
      amount: row.querySelector('.handover-amount')?.textContent ?? '',
      ticked: row.querySelector('input').checked,
    })),
  );
const ASKED = '.handover-lines:not(.handover-usual):not(.handover-free)';
const waitText = (page, selector, start) =>
  page.waitForFunction(
    ([s, want]) => document.querySelector(s)?.textContent?.startsWith(want),
    [selector, start],
  );

/** Opens the offer of the dish on the page, puts what is ticked on the list and takes it back. */
const handOverOnce = async (page, t, label, dishKey) => {
  await page.getByRole('button', { name: t.open }).click();
  await page.locator('.handover-confirm').waitFor();
  const asked = await linesOf(page, ASKED);
  const usual = await linesOf(page, '.handover-usual');
  const total = asked.length + usual.length;
  check(
    (await page.locator('.handover-count').innerText()) === t.needs(total),
    `${label}: with nothing in stock the offer says what the dish needs (${total})`,
  );
  check(
    asked.length > 0 &&
      asked.every((l) => l.ticked) &&
      usual.length > 0 &&
      usual.every((l) => !l.ticked) &&
      usual.some((l) => l.name === t.salt),
    `${label}: ticked ${asked.map((l) => l.name).join(', ')}; apart and unticked ${usual.map((l) => l.name).join(', ')}`,
  );
  const words = await page.locator('.handover-confirm .handover-group').allInnerTexts();
  check(
    words[0] === t.untick && words[1] === t.usual,
    `${label}: both groups say what to do (${words.join(' | ')})`,
  );
  check(
    ![...asked, ...usual].some((l) => t.water.test(l.name)),
    `${label}: water is not among the lines`,
  );
  await layout(page, `${label}, the confirmation open`);
  await page.getByRole('button', { name: t.put(asked.length) }).click();
  await waitText(page, '.handover-said p', t.said(asked.length));
  const entries = await listEntries(page);
  check(
    entries.length === asked.length &&
      asked.every((l) =>
        entries.some((e) => e.value.name === l.name && (e.value.amount ?? '') === l.amount),
      ) &&
      entries.every((e) => e.value.origins?.some((o) => o.dish === dishKey)),
    `${label}: the list holds exactly the ticked lines with their amounts, from ${dishKey}`,
  );
  check(
    (await page.locator('.handover-count').innerText()) === t.some(total, asked.length),
    `${label}: the offer counts them`,
  );
  await page.getByRole('button', { name: t.undo }).click();
  await waitText(page, '.handover-said p', t.took);
  check((await listEntries(page)).length === 0, `${label}: Undo empties the list again`);
  return { asked, usual };
};

/**
 * The dish handed over at one portion more, then again after a reload at its own portions (issue
 * 246): the list keeps its amounts, so only the lines whose amount is the same count.
 */
const otherAmounts = async (page, origin, t, label) => {
  const section = page.locator('.handover-confirm');
  const count = page.locator('.handover-count');
  const put = async () => {
    await page.getByRole('button', { name: t.open }).click();
    await section.waitFor();
    const all = [...(await linesOf(page, ASKED)), ...(await linesOf(page, '.handover-usual'))];
    await section.locator('.handover-put').click();
    await page.locator('.handover-said').waitFor();
    return { total: all.length, ticked: all.filter((l) => l.ticked) };
  };
  await open(page, origin, 'classic/burrito');
  await page.locator('.handover-offer').waitFor();
  await page.getByRole('button', { name: t.more }).click();
  const first = await put();
  const before = JSON.stringify(await listEntries(page));
  await open(page, origin, 'classic/burrito');
  await page.locator('.handover-offer').waitFor();
  const again = await put();
  const same = again.ticked.filter((l) =>
    first.ticked.some((f) => f.name === l.name && f.amount === l.amount),
  ).length;
  const differ = await page.locator('.handover-differences li').count();
  const want = same === 0 ? t.needs(again.total) : t.some(again.total, same);
  check(
    differ > 0 &&
      differ === again.ticked.length - same &&
      JSON.stringify(await listEntries(page)) === before,
    `${label}: handed again at fewer portions, ${differ} amounts differ and the list is unchanged`,
  );
  check(
    (await count.innerText()) === want &&
      (await page.getByRole('button', { name: t.open }).count()) === 1,
    `${label}: the offer does not count the lines held at another amount (${await count.innerText()})`,
  );
  await page.getByRole('button', { name: t.more }).click();
  await page.waitForFunction(
    (was) => document.querySelector('.handover-count')?.textContent !== was,
    want,
  );
  check(
    (await count.innerText()) === t.some(first.total, first.ticked.length),
    `${label}: at the portions the list was written for, all of them count (${await count.innerText()})`,
  );
};

/**
 * Two dishes that share an entry (the salt), every line ticked; then each again after a reload in
 * the other language, at the same portions (issue 295): the list covers both, so nothing differs,
 * every line counts and the list stays as it is.
 */
const sharedEntry = async (page, origin, lang, label) => {
  const putAll = async (dish, t) => {
    await open(page, origin, `classic/${dish}`);
    await page.locator('.handover-offer').waitFor();
    await page.getByRole('button', { name: t.open }).click();
    const section = page.locator('.handover-confirm');
    await section.waitFor();
    const ticks = section.locator('.handover-lines:not(.handover-free) input');
    for (let i = 0; i < (await ticks.count()); i++) await ticks.nth(i).check();
    await section.locator('.handover-put').click();
    await page.locator('.handover-said').waitFor();
  };
  const dishes = ['burrito', 'sauce-blanche'];
  for (const dish of dishes) await putAll(dish, TEXT[lang]);
  const written = await listEntries(page);
  const salt = written.find((e) => e.value.name === TEXT[lang].salt)?.value;
  check(
    salt?.origins.length === 2 && / \+ /.test(salt.amount ?? ''),
    `${label}: both dishes are on the entry of the salt (${salt?.amount})`,
  );
  const other = lang === 'en' ? 'de' : 'en';
  await page.evaluate((l) => localStorage.setItem('culina.lang', l), other);
  for (const dish of dishes) {
    await putAll(dish, TEXT[other]);
    const differ = await page.locator('.handover-differences li').allInnerTexts();
    check(
      differ.length === 0 &&
        (await page.getByRole('button', { name: TEXT[other].open }).count()) === 0,
      `${label}: ${dish} again in ${other}: on the list as needed now, no amount differs (${differ.join(' | ')})`,
    );
  }
  check(
    JSON.stringify(await listEntries(page)) === JSON.stringify(written),
    `${label}: the list is unchanged`,
  );
};

export const handOverFresh = async (browser, server) => {
  for (const lang of ['en', 'de']) {
    const t = TEXT[lang];
    const label = `360px ${lang} hand-over, nothing set up`;
    const context = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: t.locale,
      serviceWorkers: 'block',
    });
    const problems = watch(context, server.origin);
    const page = await context.newPage();
    await open(page, server.origin, 'classic/burrito');
    await page.locator('.handover-offer').waitFor();
    const { asked, usual } = await handOverOnce(page, t, `${label}, burrito`, 'shipped:burrito');
    check(
      usual.some((l) => l.name === t.oil) && asked.some((l) => l.name === t.lard),
      `${label}: the plain oil counts as usual, the lard does not (butter is no lard)`,
    );
    check((await stockItems(page)).length === 0, `${label}: the stock is still empty`);

    // An own dish: the grain salad kept as a variation, one portion more than it is stored for.
    await open(page, server.origin, 'classic/grain-salad');
    await page.getByRole('button', { name: t.save, exact: true }).click();
    await page
      .locator('.variation-form')
      .getByRole('button', { name: t.confirm, exact: true })
      .click();
    await page.waitForURL(/#\/dishes\//);
    await page.locator('.handover-offer').waitFor();
    await page.getByRole('button', { name: t.more }).click();
    const [dish] = await listStore(page, 'dishes');
    const own = await handOverOnce(page, t, `${label}, own dish`, `own:${dish.version.family}`);
    const shown = await page.locator('.recipe-block').first().innerText();
    const grams = own.asked.filter((l) => / g$/.test(l.amount));
    check(
      grams.length > 0 && grams.every((l) => shown.includes(l.amount)),
      `${label}: an own dish asks for the grams its page shows (${grams.map((l) => `${l.name} ${l.amount}`).join(', ')})`,
    );

    await otherAmounts(page, server.origin, t, `${label}, other portions after a reload`);
    check(problems.length === 0, `${label}: no console errors or foreign requests ${problems}`);
    await context.close();

    const second = await browser.newContext({
      viewport: { width: 360, height: 720 },
      locale: t.locale,
      serviceWorkers: 'block',
    });
    const more = watch(second, server.origin);
    await sharedEntry(await second.newPage(), server.origin, lang, `${label}, a shared entry`);
    check(more.length === 0, `${label}: no console errors or foreign requests ${more}`);
    await second.close();
  }
};
