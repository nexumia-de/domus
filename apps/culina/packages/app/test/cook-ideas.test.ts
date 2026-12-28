// Today's ideas (docs/behaviour.md, Today's ideas): `walkIdeas` (src/dishes/walk.ts) over entries written by hand, the
// days, verdicts and season answer as arguments (src/dishes/ideas.ts). Not proved here: the section in a
// browser (e2e/cook-ideas.mjs), the real content (test/idea-dishes.test.ts), a real clock.
import { describe, expect, test } from 'vitest';
import type { Verdict } from '@culina/engine';
import type { DishEntry } from '../src/browse/entry';
import { LONG_AGO_DAYS, type Idea, type IdeasInput } from '../src/dishes/ideas';
import { walkIdeas } from '../src/dishes/walk';
import { CRAVINGS, cravingsOffered } from '../src/dishes/cravings';

/** Every idea of the first cycle, in order. */
const todaysIdeas = (i: IdeasInput, cycle = 0): Idea[] => {
  const all = walkIdeas(i, 0, 1000);
  return cycle === 0 ? all.ideas : walkIdeas(i, all.total * cycle, 1000).ideas;
};

const entry = (
  over: Partial<DishEntry> & Pick<DishEntry, 'origin' | 'id' | 'name'>,
): DishEntry => ({
  key: `${over.origin}:${over.id}`,
  href: over.origin === 'own' ? `#/dishes/${over.id}` : `#/classic/${over.id}`,
  characters: [],
  complete: true,
  ...over,
});

const CREAMY = ['creamy', 'starchy', 'savoury'];
const RISOTTO = entry({
  origin: 'own',
  id: 'u-risotto',
  name: 'Risotto',
  favourite: true,
  characters: CREAMY,
  course: 'main',
});
const PAELLA = entry({
  origin: 'shipped',
  id: 'paella',
  name: 'Paella',
  characters: ['starchy', 'savoury', 'creamy', 'smoky'],
  course: 'main',
});
const SOUP = entry({ origin: 'shipped', id: 'soup', name: 'Pea soup', characters: ['brothy'] });
const STEW = entry({ origin: 'own', id: 'u-stew', name: 'Bean stew', characters: ['hearty'] });
const TART = entry({ origin: 'shipped', id: 'tart', name: 'Leek tart', characters: ['crisp'] });

const TODAY = '2026-12-02';
const WEEKS_5 = '2026-10-28';
const WEEK_1 = '2026-11-25';

const input = (over: Partial<IdeasInput> = {}): IdeasInput => ({
  entries: [RISOTTO, PAELLA, SOUP, STEW, TART],
  filter: {},
  today: TODAY,
  cooked: new Map([[RISOTTO.key, WEEKS_5]]),
  verdicts: new Map<string, Verdict>(),
  inSeason: (e) => (e.id === 'soup' ? ['Peas'] : []),
  ...over,
});

const kinds = (ideas: Idea[]): string[] => ideas.map((i) => `${i.kind}:${i.entry.id}`);

describe('the three ideas', () => {
  test('proven: a favourite cooked long ago, with how long; new but close: a never cooked dish like it; in season', () => {
    const ideas = todaysIdeas(input());
    // On purpose (walk): every other dish follows the three, as new ones.
    expect(kinds(ideas.slice(0, 3))).toEqual(['proven:u-risotto', 'close:paella', 'season:soup']);
    expect(kinds(ideas.slice(3)).sort()).toEqual(['new:tart', 'new:u-stew']);
    const [proven, close, season] = ideas;
    expect(proven).toMatchObject({ why: 'favourite', daysAgo: 35 });
    expect(close).toMatchObject({
      like: { id: 'u-risotto' },
      shared: ['creamy', 'starchy', 'savoury'],
    });
    expect(season).toMatchObject({ names: ['Peas'] });
  });

  test('control: a favourite cooked only a week ago is not proven yet', () => {
    const ideas = todaysIdeas(input({ cooked: new Map([[RISOTTO.key, WEEK_1]]) }));
    expect(ideas.some((i) => i.kind === 'proven')).toBe(false);
    expect(LONG_AGO_DAYS).toBe(28);
  });

  test('proven with no favourite: an own dish not cooked for long', () => {
    const plain = { ...RISOTTO, favourite: undefined } as DishEntry;
    delete (plain as { favourite?: true }).favourite;
    const ideas = todaysIdeas(input({ entries: [plain, PAELLA, SOUP, STEW, TART] }));
    expect(ideas[0]).toMatchObject({ kind: 'proven', why: 'own', entry: { id: 'u-risotto' } });
  });

  test('proven: a shipped dish that went well counts, a shipped dish with no verdict does not', () => {
    const cooked = new Map([[PAELLA.key, WEEKS_5]]);
    expect(kinds(todaysIdeas(input({ entries: [PAELLA, SOUP], cooked })))).not.toContain(
      'proven:paella',
    );
    const good = new Map<string, Verdict>([[PAELLA.key, 'good']]);
    const ideas = todaysIdeas(input({ entries: [PAELLA, SOUP], cooked, verdicts: good }));
    expect(ideas[0]).toMatchObject({ kind: 'proven', why: 'good', entry: { id: 'paella' } });
  });

  test('nothing cooked and no favourite: no proven and no new but close', () => {
    const ideas = todaysIdeas(
      input({
        entries: [{ ...RISOTTO, favourite: undefined } as DishEntry, PAELLA],
        cooked: new Map(),
      }),
    );
    expect(ideas.some((i) => i.kind === 'proven' || i.kind === 'close')).toBe(false);
  });

  test('new but close: a dish already cooked is never offered as new', () => {
    const cooked = new Map([
      [RISOTTO.key, WEEKS_5],
      [PAELLA.key, WEEK_1],
    ]);
    const ideas = todaysIdeas(input({ cooked }));
    expect(ideas.some((i) => i.kind === 'close')).toBe(false);
  });

  test('new but close: a copy in the notebook of a cooked shipped dish counts as cooked', () => {
    const copy = entry({
      origin: 'own',
      id: 'u-paella',
      name: 'Paella (mine)',
      copyOf: 'paella',
      characters: PAELLA.characters,
      course: 'main',
    });
    const ideas = todaysIdeas(
      input({
        entries: [RISOTTO, PAELLA, copy],
        cooked: new Map([
          [RISOTTO.key, WEEKS_5],
          [copy.key, WEEK_1],
        ]),
      }),
    );
    expect(ideas.some((i) => i.kind === 'close')).toBe(false);
  });

  test('"Not for me" keeps a dish out of all three ideas', () => {
    const verdicts = new Map<string, Verdict>([
      [RISOTTO.key, 'not-for-me'],
      [PAELLA.key, 'not-for-me'],
      [SOUP.key, 'not-for-me'],
    ]);
    // The three are out; the two others stay.
    expect(kinds(todaysIdeas(input({ verdicts }))).sort()).toEqual(['new:tart', 'new:u-stew']);
  });

  test('"Not for me" on a shipped dish wins over "Good" on its copy, in either order', () => {
    const copy = entry({ origin: 'own', id: 'u-paella', name: 'Paella (mine)', copyOf: 'paella' });
    const verdicts = new Map<string, Verdict>([
      [PAELLA.key, 'not-for-me'],
      [copy.key, 'good'],
    ]);
    const cooked = new Map([[copy.key, WEEKS_5]]);
    for (const entries of [
      [PAELLA, copy],
      [copy, PAELLA],
    ]) {
      expect(todaysIdeas(input({ entries, cooked, verdicts }))).toEqual([]);
    }
    // Control: with "Good" on both keys the copy is proven.
    const good = new Map<string, Verdict>([
      [PAELLA.key, 'good'],
      [copy.key, 'good'],
    ]);
    const ideas = todaysIdeas(input({ entries: [PAELLA, copy], cooked, verdicts: good }));
    expect(ideas[0]).toMatchObject({ kind: 'proven', why: 'good' });
  });

  test('a dish that is not for me is no model for "like" either', () => {
    const verdicts = new Map<string, Verdict>([[RISOTTO.key, 'not-for-me']]);
    expect(todaysIdeas(input({ verdicts })).some((i) => i.kind === 'close')).toBe(false);
  });

  test('in season: nothing in season leaves the idea out; one dish is not offered twice', () => {
    expect(todaysIdeas(input({ inSeason: () => [] })).some((i) => i.kind === 'season')).toBe(false);
    const everything = todaysIdeas(input({ inSeason: () => ['Peas'] }));
    const keys = everything.map((i) => i.entry.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  test('with no dish at all there is no idea', () => {
    expect(todaysIdeas(input({ entries: [], cooked: new Map() }))).toEqual([]);
  });
});

describe('the filter', () => {
  test('narrows the ideas to dishes that pass it, and not what the cook knows', () => {
    const meatFree = { ...PAELLA, meatFree: true } as DishEntry;
    const ideas = todaysIdeas(
      input({ entries: [RISOTTO, meatFree, SOUP, STEW, TART], filter: { meatFree: true } }),
    );
    // Only the paella passes; the risotto (unknown) is no idea but still the model of the paella.
    expect(kinds(ideas)).toEqual(['close:paella']);
    expect(ideas[0]).toMatchObject({ like: { id: 'u-risotto' } });
  });

  test('control: without the filter the risotto is proven', () => {
    expect(kinds(todaysIdeas(input()))).toContain('proven:u-risotto');
  });

  test('"Without shopping" keeps only the keys the staples allow', () => {
    const ideas = todaysIdeas(
      input({ filter: { noShopping: true }, noShopping: new Set([SOUP.key]) }),
    );
    expect(kinds(ideas)).toEqual(['season:soup']);
  });
});

describe('the seed', () => {
  const many = (): Partial<IdeasInput> => {
    const dishes = Array.from({ length: 12 }, (_, i) =>
      entry({
        origin: 'shipped',
        id: `d${i}`,
        name: `Dish ${i}`,
        characters: CREAMY,
        course: 'main',
      }),
    );
    return {
      entries: [RISOTTO, ...dishes],
      inSeason: (e) => (e.id.startsWith('d') ? ['Peas'] : []),
    };
  };

  test('the same day gives the same ideas', () => {
    expect(todaysIdeas(input(many()))).toEqual(todaysIdeas(input(many())));
  });

  test('another day gives others', () => {
    const days = ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'];
    const today = kinds(todaysIdeas(input(many())));
    const others = days.map((d) =>
      kinds(todaysIdeas(input({ ...many(), today: d, cooked: new Map([[RISOTTO.key, WEEKS_5]]) }))),
    );
    expect(others.some((k) => JSON.stringify(k) !== JSON.stringify(today))).toBe(true);
  });

  test('the walk never repeats a dish until every dish was shown, then wraps with another seed', () => {
    const i = input(many());
    const first = walkIdeas(i, 0, 1);
    const total = first.total;
    expect(total).toBe(13);
    const keys = Array.from({ length: total }, (_, n) => walkIdeas(i, n, 1).ideas[0]?.entry.key);
    expect(new Set(keys).size).toBe(total);
    const again = Array.from(
      { length: total },
      (_, n) => walkIdeas(i, total + n, 1).ideas[0]?.entry.key,
    );
    expect(new Set(again).size).toBe(total);
    expect(again).not.toEqual(keys);
    expect(walkIdeas(i, 3, 3)).toEqual(walkIdeas(i, 3, 3));
  });
});

describe('the walk reaches every eligible dish', () => {
  test('rank: proven, close, season first; a dish that is not for me or against the filter never', () => {
    const w = walkIdeas(input(), 0, 99);
    expect(w.total).toBe(5);
    expect(w.nearest).toBe(false);
    const meatFree = { ...PAELLA, meatFree: true } as DishEntry;
    const f = walkIdeas(
      input({ entries: [RISOTTO, meatFree, SOUP], filter: { meatFree: true } }),
      0,
      9,
    );
    expect(f.ideas.map((x) => x.entry.id)).toEqual(['paella']);
  });

  test('first start: no history, in season first, then a spread over the cuisines', () => {
    const dish = (id: string, cuisine: string, course: DishEntry['course']): DishEntry =>
      entry({ origin: 'shipped', id, name: id, cuisine, course });
    const entries = [
      dish('a1', 'it', 'main'),
      dish('a2', 'it', 'main'),
      dish('a3', 'it', 'main'),
      dish('b1', 'fr', 'main'),
      dish('c1', 'de', 'soup'),
      dish('s1', 'es', 'main'),
    ];
    const w = walkIdeas(
      input({
        entries,
        cooked: new Map(),
        inSeason: (e) => (e.id === 's1' ? ['Peas'] : []),
      }),
      0,
      6,
    );
    expect(w.ideas[0]).toMatchObject({ kind: 'season', entry: { id: 's1' } });
    // The three cuisines come before the second dish of the one with three.
    const firstThree = new Set(w.ideas.slice(1, 4).map((x) => x.entry.cuisine));
    expect(firstThree.size).toBe(3);
    expect(w.ideas.every((x) => x.kind === 'season' || x.kind === 'new')).toBe(true);
  });

  test('a copy and its shipped dish are one dish in the walk', () => {
    const copy = entry({ origin: 'own', id: 'u-paella', name: 'Paella (mine)', copyOf: 'paella' });
    expect(walkIdeas(input({ entries: [PAELLA, copy], cooked: new Map() }), 0, 9).total).toBe(1);
  });
});

describe('dinner on a weekday (2026-12-02 is a Wednesday, 2026-12-05 a Saturday)', () => {
  const dish = (id: string, over: Partial<DishEntry> = {}): DishEntry =>
    entry({ origin: 'shipped', id, name: id, course: 'main', ...over });
  const none = { cooked: new Map<string, string>() };

  test('a side dish, a sauce and a single part are no idea, a favourite neither', () => {
    const entries = [
      dish('salad', { course: 'side', favourite: true }),
      dish('mayonnaise', { course: 'sauce' }),
      dish('hamburger-patties'),
      dish('curry'),
    ];
    const cooked = new Map([['shipped:salad', WEEKS_5]]);
    expect(kinds(todaysIdeas(input({ entries, cooked })))).toEqual(['new:curry']);
    // Control: the filter of Dishes set to side dishes asks for them.
    const sides = todaysIdeas(input({ entries, cooked, filter: { course: 'side' } }));
    expect(kinds(sides)).toEqual(['proven:salad']);
  });

  test('a long dish comes after every other from Monday to Friday, not at the weekend', () => {
    const entries = [
      dish('stew', { time: 'long', favourite: true }),
      dish('curry', { time: 'medium' }),
      dish('own-time'),
    ];
    const cooked = new Map([['shipped:stew', WEEKS_5]]);
    const ids = (today: string): string[] =>
      todaysIdeas(input({ entries, cooked, today })).map((i) => i.entry.id);
    expect(ids(TODAY)[2]).toBe('stew');
    expect(ids('2026-12-05')[0]).toBe('stew');
  });

  test('without history: one in season, one well known, one quick; with the chip Quick no "quick"', () => {
    const entries = [
      dish('leeks', { cuisine: 'fr' }),
      dish('tacos', { cuisine: 'mx' }),
      dish('eggs', { cuisine: 'de', time: 'quick' }),
      dish('other', { cuisine: 'es' }),
    ];
    const inSeason = (e: DishEntry): string[] => (e.id === 'leeks' ? ['Leeks'] : []);
    const ideas = todaysIdeas(input({ entries, ...none, inSeason }));
    expect(kinds(ideas)).toEqual(['season:leeks', 'known:tacos', 'quick:eggs', 'new:other']);
    const quick = todaysIdeas(input({ entries, ...none, inSeason, cravings: ['quick'] }));
    expect(kinds(quick)).toEqual(['new:eggs']);
  });

  test('the first idea is a main course where there is one, not the soup in season', () => {
    const soup = dish('leek-soup', { course: 'soup' });
    const inSeason = (e: DishEntry): string[] => (e.id === 'leek-soup' ? ['Leeks'] : []);
    const ideas = todaysIdeas(input({ entries: [soup, dish('curry')], ...none, inSeason }));
    expect(kinds(ideas)).toEqual(['new:curry', 'season:leek-soup']);
    // Control: with soups alone the soup is it.
    expect(kinds(todaysIdeas(input({ entries: [soup], ...none, inSeason })))).toEqual([
      'season:leek-soup',
    ]);
  });

  test('three in a row share no season food and no course of a cuisine, as long as others are left', () => {
    const entries = [
      ...['l1', 'l2', 'l3'].map((id) => dish(id)),
      ...['i1', 'i2', 'i3'].map((id) => dish(id, { cuisine: 'it' })),
      ...['m1', 'm2', 'm3'].map((id, n) => dish(id, { cuisine: ['de', 'fr', 'es'][n] as string })),
    ];
    const inSeason = (e: DishEntry): string[] => (e.id.startsWith('l') ? ['Leeks'] : []);
    for (const today of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05']) {
      const ids = todaysIdeas(input({ entries, ...none, inSeason, today })).map((i) => i.entry.id);
      expect([...ids].sort()).toEqual(entries.map((e) => e.id).sort());
      const three = ids.slice(0, 3);
      expect(three.filter((id) => id.startsWith('l')).length, ids.join()).toBe(1);
      expect(three.filter((id) => id.startsWith('i')).length, ids.join()).toBeLessThan(2);
    }
  });

  test('a filter no meal passes gives the dishes it keeps, not an empty section', () => {
    const entries = [
      dish('mint-sauce', { course: 'sauce', cuisine: 'gb' }),
      dish('mash', { course: 'side', cuisine: 'gb' }),
      dish('curry', { cuisine: 'th' }),
    ];
    const british = todaysIdeas(input({ entries, ...none, filter: { cuisine: 'gb' } }));
    expect(kinds(british).sort()).toEqual(['new:mash', 'new:mint-sauce']);
    // Control: where the filter keeps a meal, the meal alone.
    const pie = dish('pie', { cuisine: 'gb' });
    const meal = todaysIdeas(
      input({ entries: [...entries, pie], ...none, filter: { cuisine: 'gb' } }),
    );
    expect(kinds(meal)).toEqual(['new:pie']);
  });

  test('a dish cooked last week waits for the new ones, also where it alone would differ', () => {
    const entries = [
      ...['i1', 'i2', 'i3'].map((id) => dish(id, { cuisine: 'it' })),
      dish('beans', { course: 'soup', cuisine: 'it' }),
    ];
    const cooked = new Map([['shipped:beans', WEEK_1]]);
    expect(kinds(todaysIdeas(input({ entries, cooked })))[3]).toBe('again:beans');
  });

  test('a light soup comes after the meals among the soups, in season too', () => {
    const entries = [
      dish('miso-shiru', { course: 'soup', cuisine: 'jp' }),
      dish('lentil-soup', { course: 'soup', cuisine: 'tr' }),
    ];
    const inSeason = (e: DishEntry): string[] => (e.id === 'miso-shiru' ? ['Spring onions'] : []);
    const soups = todaysIdeas(input({ entries, ...none, inSeason, cravings: ['soup'] }));
    expect(kinds(soups)).toEqual(['new:lentil-soup', 'season:miso-shiru']);
  });

  test('no dish is lost when nothing differs', () => {
    const entries = ['l1', 'l2', 'l3'].map((id) => dish(id, { cuisine: 'fr' }));
    const ideas = todaysIdeas(input({ entries, ...none, inSeason: () => ['Leeks'] }));
    expect(ideas).toHaveLength(3);
  });
});

describe('the cravings', () => {
  const COSY = entry({
    origin: 'shipped',
    id: 'cosy',
    name: 'Cosy',
    characters: ['creamy', 'baked'],
  });
  const FRESH = entry({ origin: 'shipped', id: 'fresh', name: 'Fresh', characters: ['light'] });
  const BROTH = entry({ origin: 'shipped', id: 'broth', name: 'Broth', course: 'soup' });
  const base = (cravings: string[]): IdeasInput =>
    input({ entries: [COSY, FRESH, BROTH], cooked: new Map(), cravings });

  test('offers only cravings some dish fits; quick needs a dish of the band quick', () => {
    expect(cravingsOffered([COSY, FRESH, BROTH])).toEqual(['cosy', 'fresh', 'oven', 'soup']);
    expect(CRAVINGS[0]?.id).toBe('quick');
    expect(cravingsOffered([{ ...FRESH, time: 'quick' }])).toEqual(['quick', 'fresh']);
    // A chip only side dishes fit is not offered; Sweet asks for the dessert itself.
    expect(cravingsOffered([{ ...FRESH, course: 'side' }])).toEqual([]);
    expect(cravingsOffered([{ ...FRESH, course: 'dessert' }])).toEqual(['sweet']);
  });

  test('one craving narrows, several combine', () => {
    expect(walkIdeas(base(['cosy']), 0, 9).ideas.map((x) => x.entry.id)).toEqual(['cosy']);
    expect(walkIdeas(base(['cosy', 'oven']), 0, 9).ideas.map((x) => x.entry.id)).toEqual(['cosy']);
    expect(walkIdeas(base(['cosy']), 0, 9).nearest).toBe(false);
  });

  test('nothing fits all: the nearest, flagged, the best fit first; control: none tapped', () => {
    const w = walkIdeas(base(['cosy', 'soup']), 0, 9);
    expect(w.nearest).toBe(true);
    expect(w.ideas.map((x) => x.entry.id).sort()).toEqual(['broth', 'cosy']);
    expect(walkIdeas(base([]), 0, 9).nearest).toBe(false);
    expect(walkIdeas(base(['spicy', 'sweet']), 0, 9).ideas).toHaveLength(3);
  });
});

describe('a page of the walk across the wrap', () => {
  test('never shows one dish twice, whatever the place and however few the dishes', () => {
    for (const entries of [
      [SOUP, STEW],
      [SOUP, STEW, TART],
      [RISOTTO, PAELLA, SOUP, STEW],
    ])
      for (const day of ['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'])
        for (let from = 0; from < 12; from++) {
          const page = walkIdeas(input({ entries, today: day }), from, 3).ideas;
          const keys = page.map((x) => x.entry.key);
          expect(new Set(keys).size, `${day} from ${from}: ${keys.join()}`).toBe(keys.length);
          expect(keys).toHaveLength(Math.min(3, entries.length));
        }
  });
});
