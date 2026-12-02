// Today's ideas (docs/behaviour.md, Today's ideas): `todaysIdeas` over entries written by hand, the
// days, verdicts and season answer as arguments (src/dishes/ideas.ts). Not proved here: the section in a
// browser (e2e/cook-ideas.mjs), the real content, a real clock.
import { describe, expect, test } from 'vitest';
import type { Verdict } from '@culina/engine';
import type { DishEntry } from '../src/browse/entry';
import { todaysIdeas, LONG_AGO_DAYS, type Idea, type IdeasInput } from '../src/dishes/ideas';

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
    expect(kinds(ideas)).toEqual(['proven:u-risotto', 'close:paella', 'season:soup']);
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
    expect(todaysIdeas(input({ verdicts }))).toEqual([]);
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

  test('"Other ideas" gives other dishes where there are others, and the same ones again', () => {
    const first = todaysIdeas(input(many()), 0);
    const second = todaysIdeas(input(many()), 1);
    const taken = new Set(first.map((i) => i.entry.key));
    for (const idea of second.filter((i) => i.kind !== 'proven')) {
      expect(taken.has(idea.entry.key)).toBe(false);
    }
    expect(todaysIdeas(input(many()), 1)).toEqual(second);
  });
});
