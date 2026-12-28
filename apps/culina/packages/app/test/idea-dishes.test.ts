// Which dishes can be an idea for today (src/dishes/idea-dishes.ts), and today's ideas on the real
// shipped files and catalogue without any history (docs/behaviour.md, Today's ideas): what a new
// cook sees through a year. Not proved here: the section in a browser (e2e/cook-ideas.mjs),
// whether the lists of the project judge a dish as a cook would.
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dishEntries } from '../src/browse/entries';
import type { DishEntry } from '../src/browse/entry';
import { keepDishFilter, offeredBy } from '../src/browse/filter';
import { resetCatalogue } from '../src/catalogue/load';
import { classicOf, loadContent, resetContent } from '../src/classics/content';
import { loadNames } from '../src/classics/names';
import {
  canBeIdea,
  isWellKnown,
  LIGHT_SOUPS,
  SINGLE_PARTS,
  WELL_KNOWN,
} from '../src/dishes/idea-dishes';
import { isWeekday, type Idea } from '../src/dishes/ideas';
import { startNotebook } from '../src/notebook';
import { reset } from '../src/notebook/state';
import { ideasNow } from '../src/screens/cook/idea-data';
import { shippedContent } from '../make-classics.mjs';
import { freshFactory } from './store-helpers';

const content = shippedContent();
const catalogueFile = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../data/ingredient-catalogue.json', import.meta.url)),
    'utf8',
  ),
) as unknown;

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
afterAll(() => {
  reset();
  resetContent();
  resetCatalogue();
  vi.unstubAllGlobals();
});

/** The ideas of a cook who never cooked anything, on a day. */
const on = async (day: string, count = 3, cravings: string[] = []): Promise<Idea[]> => {
  reset();
  await startNotebook({ indexedDB: freshFactory(), now: () => `${day}T10:00:00.000Z` });
  return ideasNow(0, count, cravings).ideas;
};

/** Every fifth day of 2026, as `YYYY-MM-DD`: every month, and each weekday in turn. */
const YEAR = Array.from({ length: 73 }, (_, i) =>
  new Date(Date.UTC(2026, 0, 1 + 5 * i)).toISOString().slice(0, 10),
);

describe('the lists', () => {
  test('name shipped dishes only, and none is in two that contradict', () => {
    for (const id of [...SINGLE_PARTS, ...LIGHT_SOUPS, ...WELL_KNOWN])
      expect(classicOf(id)?.id, id).toBe(id);
    for (const id of LIGHT_SOUPS) expect(classicOf(id)?.course, id).toBe('soup');
    for (const id of WELL_KNOWN) {
      expect(SINGLE_PARTS.has(id) || LIGHT_SOUPS.has(id), id).toBe(false);
      expect(['main', 'soup'], id).toContain(classicOf(id)?.course);
    }
  });
});

describe('what can be an idea', () => {
  const dish = (over: Partial<DishEntry>): DishEntry => ({
    key: 'own:x',
    origin: 'own',
    id: 'x',
    name: 'X',
    href: '#/dishes/x',
    characters: [],
    complete: true,
    ...over,
  });
  const none = new Set<string>();

  test('a main course, a soup, an own dish with no course; nothing else unless asked for', () => {
    expect(canBeIdea(dish({ course: 'main' }), none)).toBe(true);
    expect(canBeIdea(dish({ course: 'soup' }), none)).toBe(true);
    expect(canBeIdea(dish({}), none)).toBe(true);
    for (const course of ['side', 'sauce', 'starter', 'dessert', 'baking', 'snack'] as const) {
      expect(canBeIdea(dish({ course }), none), course).toBe(false);
      expect(canBeIdea(dish({ course }), new Set([course])), course).toBe(true);
    }
  });

  test('a light soup only when a soup is asked for, a single part never, nor their kept copies', () => {
    const miso = dish({ copyOf: 'miso-shiru', course: 'soup' });
    expect(canBeIdea(miso, none)).toBe(false);
    expect(canBeIdea(miso, new Set(['soup']))).toBe(true);
    const patties = dish({ copyOf: 'hamburger-patties', course: 'main' });
    expect(canBeIdea(patties, new Set(['main']))).toBe(false);
  });

  test('a variation the cook saved is a dish of its own, in none of the lists', () => {
    const from = (id: string): DishEntry => dish({ copyOf: id, basedOn: id, course: 'main' });
    expect(canBeIdea(from('hamburger-patties'), none)).toBe(true);
    expect(isWellKnown(from('tacos'))).toBe(false);
    expect(isWellKnown(dish({ copyOf: 'tacos', course: 'main' }))).toBe(true);
  });
});

describe('a new cook, through a year', () => {
  test('the main idea is a main course, and not a long one from Monday to Friday', async () => {
    for (const day of YEAR) {
      const main = (await on(day, 1))[0]?.entry;
      expect(main?.course, `${day} ${main?.id}`).toBe('main');
      if (isWeekday(day)) expect(main?.time, `${day} ${main?.id}`).not.toBe('long');
    }
  });

  test('the three name no season food twice and are no course of a cuisine twice; on a weekday three reasons', async () => {
    for (const day of YEAR) {
      const three = await on(day);
      const at = `${day} ${three.map((i) => `${i.kind}:${i.entry.id}`).join()}`;
      if (isWeekday(day))
        expect(three.map((i) => i.kind).sort(), at).toEqual(['known', 'quick', 'season']);
      const foods = three.flatMap((i) => (i.kind === 'season' ? i.names : []));
      expect(new Set(foods).size, at).toBe(foods.length);
      const kinds = three.map((i) => `${i.entry.course} ${i.entry.cuisine}`);
      expect(new Set(kinds).size, at).toBe(3);
    }
  });

  test('every cuisine and character of the filter gives an idea, though no meal has it', async () => {
    await on('2026-12-23');
    const { cuisines, characters } = offeredBy(dishEntries(), {
      characters: [],
      courses: [],
      cuisines: [],
    });
    try {
      for (const filter of [
        ...cuisines.map((cuisine) => ({ cuisine })),
        ...characters.map((character) => ({ character })),
      ]) {
        keepDishFilter(filter);
        expect(ideasNow(0, 3, []).ideas.length, JSON.stringify(filter)).toBeGreaterThan(0);
      }
    } finally {
      keepDishFilter({});
    }
  });

  test('Quick offers main courses, each under 30 minutes', async () => {
    for (const day of ['2026-12-23', '2026-12-26', '2026-06-10']) {
      const quick = await on(day, 99, ['quick']);
      expect(quick.length).toBeGreaterThanOrEqual(6);
      expect(quick.map((i) => `${i.entry.course} ${i.entry.time}`)).toEqual(
        quick.map(() => 'main quick'),
      );
    }
  });

  test('Sweet offers sweet dishes; Soup a soup that is a meal first, a light one later', async () => {
    const sweet = await on('2026-12-23', 99, ['sweet']);
    expect(sweet.length).toBeGreaterThan(3);
    expect(sweet.every((i) => ['dessert', 'baking'].includes(i.entry.course ?? ''))).toBe(true);
    // In June spring onions and parsley put two of the light ones in season.
    for (const day of ['2026-12-23', '2026-06-10', '2026-08-10']) {
      const soups = (await on(day, 99, ['soup'])).map((i) => i.entry);
      const short = soups.filter((e) => e.time !== 'long').map((e) => LIGHT_SOUPS.has(e.id));
      expect(short, `${day} ${soups.map((e) => e.id).join()}`).toEqual([...short].sort());
      expect(short.filter(Boolean)).toHaveLength(LIGHT_SOUPS.size);
    }
  });
});
