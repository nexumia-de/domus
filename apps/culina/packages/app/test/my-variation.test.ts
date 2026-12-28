// "Save as my variation" (docs/behaviour.md#my-variation, issue 70): the name offered, what is
// stored, the link in both directions, that it survives an edit, a restore and an export, that a
// file of the version before still imports, that delete and Undo take the row away and bring it
// back, and "New, but close" offering another option after a variation went well. On the real
// shipped files and catalogue, a fake IndexedDB. Not proved here: the page in a browser
// (e2e/my-variation.mjs), a real device, two tabs.
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildExport, parseExport, serializeExport } from '@culina/engine';
import type { Classic } from '@culina/engine';
import { dishEntriesByKey } from '../src/browse/entries';
import { resetCatalogue } from '../src/catalogue/load';
import { chooseFilling, resetChoices, withChoices } from '../src/classics/choices';
import { classicOf, loadContent, resetContent } from '../src/classics/content';
import { keepClassic } from '../src/classics/keep';
import { loadNames } from '../src/classics/names';
import { chosenOptions, variationName, variationsOn } from '../src/classics/variation';
import { dishOf } from '../src/dishes/ideas';
import type { Idea } from '../src/dishes/ideas';
import { fillingOf } from '../src/dishes/variation-option';
import { applyFillings } from '../src/dishes/without-shopping';
import { dishFormFromRecord, dishFormToRecord } from '../src/editor/dish-form';
import { asNextVersion } from '../src/editor/version-save';
import { liveRecords } from '../src/exchange/export-file';
import { applyMerge, applyReplace } from '../src/exchange/json-apply';
import { setupMerge } from '../src/exchange/merge-model';
import { recordValidators } from '../src/exchange/validators';
import {
  giveVerdict,
  headOfFamily,
  listDishes,
  makeVariation,
  removeFamily,
  restoreFamily,
  restoreVersion,
  saveRecord,
  startNotebook,
  versionRecord,
} from '../src/notebook';
import { reset } from '../src/notebook/state';
import type { DishRecord } from '../src/records';
import { ideasNow } from '../src/screens/cook/idea-data';
import { fullSets } from '../src/screens/import/summary';
import { shippedContent } from '../make-classics.mjs';
import { freshFactory } from './store-helpers';
import { must } from './must';

const NOW = '2026-12-22T08:00:00.000Z';
const FRAME = 'grain-salad';
const content = shippedContent();
const catalogueFile = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../data/ingredient-catalogue.json', import.meta.url)),
    'utf8',
  ),
) as unknown;

const fresh = async (): Promise<void> => {
  reset();
  resetChoices();
  await startNotebook({ indexedDB: freshFactory(), now: () => NOW });
};
beforeAll(async () => {
  resetCatalogue();
  resetContent();
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve(catalogueFile) })),
  );
  await loadNames();
  await loadContent(() => Promise.resolve({ ok: true, json: () => Promise.resolve(content) }));
});
beforeEach(fresh);
afterAll(() => {
  reset();
  resetChoices();
  resetContent();
  resetCatalogue();
  vi.unstubAllGlobals();
});

const frame = (id = FRAME): Classic => must(classicOf(id));
/** The component of the frame with this English name. */
const optionId = (name: string): string =>
  must((frame().components ?? []).find((c) => (c.name as { en: string }).en === name)).id;
const slotOf = (role: string): number => frame().slots.findIndex((s) => s.role === role);
const chooseGrain = (name: string): void => {
  expect(chooseFilling(frame(), slotOf('starch'), optionId(name))).toBe(true);
};
/** Saves the frame as chosen now and gives the stored dish. */
const save = async (name: string, id = FRAME): Promise<DishRecord> => {
  const done = await keepClassic(withChoices(frame(id)), 2, 'en', { name });
  if (!done.ok) throw new Error(done.reason);
  return must(versionRecord('dishes', done.dishId));
};
const mine = (id = FRAME): string[] => variationsOn(listDishes(), id).map((d) => d.name);

describe('saving', () => {
  test('the name offered is the dish alone, then with the options chosen', () => {
    expect(chosenOptions(frame(), 'en')).toEqual([]);
    expect(variationName(frame(), 'en')).toBe('Grain salad');
    chooseGrain('Bulgur');
    expect(variationName(frame(), 'en')).toBe('Grain salad (Bulgur)');
    expect(variationName(frame(), 'de')).toBe('Getreidesalat (Bulgur)');
  });

  test('the dish is stored with the choice, the name and the link; the frame lists it', async () => {
    chooseGrain('Bulgur');
    const dish = await save('My bulgur salad');
    expect(dish).toMatchObject({ name: 'My bulgur salad', basedOn: FRAME, portions: 2 });
    const filled = fillingOf(frame(), dish, (id) => versionRecord('components', id));
    expect(filled.get(slotOf('starch'))).toBe(optionId('Bulgur'));
    expect(mine()).toEqual(['My bulgur salad']);
    // Control: another frame lists nothing.
    expect(mine('rice-bowl')).toEqual([]);
  });

  test('control: a dish kept as before has no link and is no variation', async () => {
    const done = await keepClassic(withChoices(frame()), 2, 'en');
    expect(done.ok).toBe(true);
    expect(listDishes()[0]).not.toHaveProperty('basedOn');
    expect(mine()).toEqual([]);
  });

  test('a dish without a choice can be saved too', async () => {
    await save('My onion gravy', 'onion-gravy');
    expect(mine('onion-gravy')).toEqual(['My onion gravy']);
  });
});

describe('the link stays with the dish', () => {
  test('through an edit, a restore and "Make a variation"', async () => {
    const first = await save('Mine');
    const form = dishFormToRecord(
      { ...dishFormFromRecord(first), name: 'Mine, edited' },
      '2026-12-22',
    );
    if (!form.ok) throw new Error('form');
    const id = 'u-00000000-0000-4000-8000-0000000000aa';
    const next = asNextVersion(form.record, false, {}, id, '2026-12-22');
    expect((await saveRecord('dishes', next)).ok).toBe(true);
    expect(headOfFamily('dishes', first.id)).toMatchObject({ id, basedOn: FRAME });
    // One row per dish, not per version.
    expect(mine()).toEqual(['Mine, edited']);
    expect((await restoreVersion('dishes', first.id, 'back')).ok).toBe(true);
    expect(mine()).toEqual(['Mine']);
    expect((await makeVariation('dishes', first.id, 'Another')).ok).toBe(true);
    expect(mine()).toEqual(['Another', 'Mine']);
  });

  test('delete takes the row from the frame, Undo brings it back', async () => {
    const dish = await save('Mine');
    const gone = await removeFamily('dishes', dish.id);
    if (!gone.ok) throw new Error(gone.error.code);
    expect(mine()).toEqual([]);
    expect((await restoreFamily(gone.removed)).ok).toBe(true);
    expect(mine()).toEqual(['Mine']);
    expect(headOfFamily('dishes', dish.id)?.basedOn).toBe(FRAME);
  });
});

describe('export and import', () => {
  const live = async () => {
    const done = await liveRecords();
    if (!done.ok) throw new Error(done.error.code);
    return done.records;
  };
  const read = (text: string) => {
    const parsed = parseExport(text, recordValidators);
    if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
    return parsed.content;
  };

  test('the file carries the link: merged into an empty notebook, and replacing one', async () => {
    const dish = await save('Mine');
    const text = serializeExport(buildExport(await live(), NOW));
    expect(JSON.parse(text)).toMatchObject({ formatVersion: 7 });
    await fresh();
    expect(mine()).toEqual([]);
    const before = fullSets(await live());
    const { plan } = setupMerge(read(text).records, before, new Map());
    expect((await applyMerge(plan, new Map(), before)).ok).toBe(true);
    expect(versionRecord('dishes', dish.id)?.basedOn).toBe(FRAME);
    expect(mine()).toEqual(['Mine']);
    await fresh();
    const file = read(text);
    expect((await applyReplace(file.records, fullSets(await live()), file.fileVersion)).ok).toBe(
      true,
    );
    expect(mine()).toEqual(['Mine']);
  });

  test('a file of version 6 still imports; its dishes are no variation', async () => {
    const kept = await keepClassic(withChoices(frame()), 2, 'en');
    expect(kept.ok).toBe(true);
    const text = serializeExport({ ...buildExport(await live(), NOW), formatVersion: 6 });
    await fresh();
    const file = read(text);
    expect(file.fileVersion).toBe(6);
    expect((await applyReplace(file.records, fullSets(await live()), file.fileVersion)).ok).toBe(
      true,
    );
    expect(listDishes()).toHaveLength(1);
    expect(mine()).toEqual([]);
  });
});

describe('today’s ideas', () => {
  const all = (cravings: string[] = []): Idea[] => ideasNow(0, 1000, cravings).ideas;
  const offered = (): Extract<Idea, { kind: 'close' }> | undefined => {
    const idea = all().find((i) => i.entry.key === `shipped:${FRAME}`);
    return idea?.kind === 'close' ? idea : undefined;
  };

  test('a variation is a dish of its own: "Not for me" on it leaves the frame', async () => {
    const dish = await save('Mine');
    const entry = must(dishEntriesByKey().get(`own:${dish.id}`));
    expect(entry).toMatchObject({ basedOn: FRAME, copyOf: FRAME, frame: true });
    expect(dishOf(entry)).toBe(`own:${dish.id}`);
    expect((await giveVerdict('own', dish.id, 'not-for-me')).ok).toBe(true);
    const keys = all().map((i) => i.entry.key);
    expect(keys).toContain(`shipped:${FRAME}`);
    expect(keys).not.toContain(`own:${dish.id}`);
  });

  test('a variation that went well: the frame with one other option, chosen by the tap', async () => {
    chooseGrain('Bulgur');
    const dish = await save('Mine');
    resetChoices();
    // Control: before the verdict no option is offered.
    expect(offered()?.option).toBeUndefined();
    await giveVerdict('own', dish.id, 'good');
    const idea = must(offered());
    expect(idea.like.key).toBe(`own:${dish.id}`);
    const option = must(idea.option);
    const had = fillingOf(frame(), dish, (id) => versionRecord('components', id));
    const changed = [...option.filling].filter(
      ([slot, id]) => had.has(slot) && had.get(slot) !== id,
    );
    expect(changed).toHaveLength(1);
    applyFillings(new Map([[FRAME, option.filling]]));
    expect(chosenOptions(frame(), 'en')).toContain(option.name);
    // The same day, the same offer.
    expect(must(offered()).option).toEqual(option);
  });

  test('control: every option of the frame cooked, none is left to offer', async () => {
    const slots = frame().slots.map((slot, index) => ({ slot, index }));
    const most = 6;
    for (let n = 0; n < most; n++) {
      resetChoices();
      for (const { slot, index } of slots) {
        const options = (frame().components ?? []).filter((c) => c.role === slot.role);
        const pick = options[Math.min(n, options.length - 1)];
        if (pick !== undefined) chooseFilling(frame(), index, pick.id);
      }
      const dish = await save(`Mine ${n}`);
      await giveVerdict('own', dish.id, 'good');
    }
    resetChoices();
    expect(offered()?.option).toBeUndefined();
  });
});
