// What a counted ingredient is called on the dish page: "½ Onion" instead of "½ pcs (0.2)"
// (docs/behaviour.md, "Pieces and spoons"). On the shipped catalogue, the shipped recipes and the
// real dish view. Not proved: that a cook reads each noun as meant (written by one model, read by
// another), the drawing (e2e/classics.mjs), a real phone.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { Classic, Lang } from '@culina/engine';
import { countedLine } from '../src/classics/amounts';
import { CLASSICS, FRAMES } from '../src/classics/index';
import { dishView } from '../src/classics/dish-view';
import type { IngredientRecord } from '../src/records';
import { displayName, pieceName } from '../src/shared/names';
import { must } from './must';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const catalogue = (read('../data/ingredient-catalogue.json') as { ingredients: IngredientRecord[] })
  .ingredients;
const byId = new Map(catalogue.map((r) => [r.id, r]));
const nounOf =
  (lang: Lang) =>
  (id: string, many: boolean): string | undefined => {
    const record = byId.get(id);
    return record === undefined ? undefined : pieceName(record, lang, many);
  };
const nameOf = (lang: Lang) => (id: string) => displayName(must(byId.get(id)), lang);

const lines = (classic: Classic, lang: Lang, portions: number): [string, string][] => {
  const found = dishView(classic, portions, lang, nameOf(lang), nounOf(lang));
  if (!found.ok) throw new Error(found.code);
  return [...found.view.components.flatMap((c) => c.lines), ...found.view.slots].map((l) => [
    l.amount ?? '',
    l.name,
  ]);
};
const classic = (id: string): Classic => must(CLASSICS.find((c) => c.id === id));

test('a counted line reads "amount noun": the risotto onion, half of one, in both languages', () => {
  const en = lines(classic('risotto-alla-milanese'), 'en', 5);
  expect(en).toContainEqual(['½', 'Onion']);
  expect(lines(classic('risotto-alla-milanese'), 'de', 5)).toContainEqual(['½', 'Zwiebel']);
});

test('the noun follows the shown amount: one or less singular, more plural; a range by its top', () => {
  const at = (portions: number) => lines(classic('risotto-alla-milanese'), 'en', portions);
  // 0.5 onion for 5 persons: 1 at 10 portions, 1.5 at 15 (a half rounds to 1½ pieces).
  expect(at(10)).toContainEqual(['1', 'Onion']);
  expect(at(15)).toContainEqual(['1½', 'Onions']);
  // 0.5 at 1 portion is 0.1 of an onion: "a little", singular.
  expect(at(1)).toContainEqual(['a little', 'Onion']);
  const bay = (portions: number) =>
    lines(classic('sauerbraten'), 'en', portions).find(([, name]) =>
      /^Bay leaf|^Bay leaves/.test(name),
    );
  // The range is shown figure by figure and the noun follows its top: up to 1 is singular.
  expect(bay(4)).toEqual(['¾ to 1', 'Bay leaf']);
  expect(bay(8)).toEqual(['1½ to 2½', 'Bay leaves']);
});

test('a line without a noun keeps "pcs"; a line that is not counted is as before', () => {
  const clove = lines(classic('pot-au-feu'), 'en', 4).find(([, name]) => /clove/i.test(name));
  expect(clove).toEqual(['1 pcs', 'Ground cloves']);
  const grams = lines(classic('risotto-alla-milanese'), 'en', 5).find(
    ([, name]) => name === 'Butter',
  );
  expect(grams?.[0]).toMatch(/ g$/);
  // Without a noun function (a caller that has none) nothing changes but the rounding.
  const bare = dishView(classic('risotto-alla-milanese'), 5, 'en', nameOf('en'));
  expect(
    bare.ok && bare.view.components.flatMap((c) => c.lines).map((l) => [l.amount, l.name]),
  ).toContainEqual(['½ pcs', 'Onions']);
});

test('countedLine: pieces only, for an ingredient only', () => {
  const noun = () => 'Egg';
  const ingredient = { kind: 'ingredient', id: 'x' } as const;
  expect(
    countedLine({ amount: { value: 2, unit: 'count' }, ref: ingredient }, undefined, noun),
  ).toEqual({
    amount: '2',
    name: 'Egg',
  });
  expect(countedLine({ amount: { value: 2, unit: 'g' }, ref: ingredient }, undefined, noun)).toBe(
    undefined,
  );
  expect(
    countedLine(
      { amount: { value: 2, unit: 'count' }, ref: { kind: 'component', id: 'x' } },
      undefined,
      noun,
    ),
  ).toBe(undefined);
  expect(
    countedLine({ amount: { value: 2, unit: 'count' }, ref: ingredient }, undefined, undefined),
  ).toBe(undefined);
});

test('the shipped file carries the piece names of the overlay, in both languages, one and many', () => {
  const overlay = (
    read('../../../tools/catalogue/kitchen-names.json') as {
      names: Record<string, { piece?: Record<string, { one: string; many: string }> }>;
    }
  ).names;
  for (const [id, own] of Object.entries(overlay)) {
    expect(byId.get(id)?.['x-kitchen']?.piece, id).toEqual(own.piece);
    for (const lang of ['en', 'de']) {
      for (const text of Object.values(own.piece?.[lang] ?? {})) {
        expect(text.trim(), id).toBe(text);
        expect(text.length, id).toBeGreaterThan(0);
        expect(text.length, id).toBeLessThanOrEqual(40);
      }
    }
  }
});

// The one counted ingredient that has no noun: the catalogue only has ground cloves, the source
// means whole ones, and a noun "clove" would claim the other food.
const WITHOUT_NOUN = new Set(['fdc-171321']);

test('every ingredient a shipped recipe counts in pieces has a noun, except the ones named here', () => {
  const counted = [...CLASSICS, ...FRAMES]
    .flatMap((c) => [...(c.components ?? []).flatMap((k) => k.lines), ...c.slots])
    .flatMap((l) => (l.ref?.kind === 'ingredient' && l.amount?.unit === 'count' ? [l.ref.id] : []));
  const missing = [...new Set(counted)].filter(
    (id) => !WITHOUT_NOUN.has(id) && byId.get(id)?.['x-kitchen']?.piece === undefined,
  );
  expect(missing).toEqual([]);
  expect(WITHOUT_NOUN.size).toBe(1);
  for (const id of WITHOUT_NOUN) expect(byId.get(id)?.['x-kitchen']?.piece).toBe(undefined);
});
