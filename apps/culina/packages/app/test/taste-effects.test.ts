// The shipped taste-effect table (data/taste-effects.json) and what the app makes of it: valid
// against its schema, every id in the catalogue, covering what the app can offer (every ingredient
// the flavour links reach and every ingredient of the shipped bases and frames); the owner's pan
// of 2026-11-27 and a control; "Without meat and fish" with a control; the words in both
// languages. What it does not prove: that an effect or a level is right. The table is the
// project's own judgement, written by an AI model and read once more by another agent; nobody
// cooked it (docs/taste-effects.md).
import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { EFFECTS, HINT_EFFECTS, panEffects, tasteKey, tasteOf } from '@culina/engine';
import { expect, test } from 'vitest';
import { belowOf } from '../src/characters/classes';
import type { IngredientRecord } from '../src/records';
import { AFFINITIES } from '../src/pairing/affinity';
import { readLinks } from '../src/pairing/load';
import { stringsDe, stringsEn } from '../src/strings';
import { NEED_LISTS, TASTE_EFFECTS_TABLE, TASTE_ROWS } from '../src/taste/table';
import { knownWithoutMeatAndFish, tasteView } from '../src/taste/view';
import { needText, needsSummary } from '../src/taste/words';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const file = read('../data/taste-effects.json') as Record<string, unknown>;
const catalogue = (
  read('../data/ingredient-catalogue.json') as {
    ingredients: (IngredientRecord & { name: string })[];
  }
).ingredients;
const byId = new Map(catalogue.map((e) => [e.id, e]));
const parentOf = (id: string): string | undefined => byId.get(id)?.parentId;
const names = { parentOf, nameOf: (id: string) => byId.get(id)?.name ?? id };
const linkMap = readLinks(read('../data/flavour-links.json'));
if (!linkMap) throw new Error('the shipped link file cannot be read');

const pan = (...lines: [string, string][]) =>
  lines.map(([ingredient, name]) => ({ ingredient, name }));
// The owner's pan of 2026-11-27 (decisions/daily-helper.md).
const owners = pan(
  ['fdc-170393', 'Carrots'],
  ['fdc-group-mushrooms', 'Mushrooms'],
  ['fdc-170000', 'Onions'],
  ['fdc-171412', 'Coconut oil'],
);

test('the file validates against its schema', () => {
  const schema = (name: string): object =>
    read(`../../engine/schemas/${name}.schema.json`) as object;
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  ajv.addSchema(schema('common'));
  const validate = ajv.compile(schema('taste-effects'));
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
});

test('the file says what it is: an AI-written judgement, read by a second agent', () => {
  expect(file['format']).toBe('culina-taste-effects');
  expect(file['basis']).toContain('written by an AI model');
  expect(file['basis']).toContain('Nobody cooked it');
  const review = file['review'] as { by: string; at: string; changed: string[] };
  expect(review.by).toMatch(/second reader/i);
  expect(review.by).not.toBe('pending');
  expect(review.changed.length).toBeGreaterThan(0);
});

test('every entry names a catalogue ingredient once, by its name; it brings effects or says why not', () => {
  const ids = TASTE_ROWS.map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThan(200);
  for (const row of TASTE_ROWS) {
    expect(byId.has(row.id), `${row.id} is not in the catalogue`).toBe(true);
    expect(row.name, row.id).toBe(byId.get(row.id)?.name);
    if (row.effects === undefined) {
      expect(row.why, `${row.id}: no effects need a reason`).toBeTruthy();
      expect(row.offer, row.id).toBeUndefined();
    } else {
      expect(row.why, row.id).toBeUndefined();
      for (const [effect, level] of Object.entries(row.effects)) {
        expect(EFFECTS, `${row.id}: ${effect}`).toContain(effect);
        expect(['low', 'high'], `${row.id}: ${effect}`).toContain(level);
      }
    }
  }
});

/** Every catalogue id an item of a classic or a frame names, by the shape of the files. */
const ingredientsIn = (value: unknown, out: Set<string>): void => {
  if (Array.isArray(value)) for (const v of value) ingredientsIn(v, out);
  else if (typeof value === 'object' && value !== null) {
    for (const [key, v] of Object.entries(value)) {
      if (key === 'ingredient' && typeof v === 'string') out.add(v);
      else if (key === 'ref' && (v as { kind?: string }).kind === 'ingredient')
        out.add((v as { id: string }).id);
      else ingredientsIn(v, out);
    }
  }
};

const shippedBaseAndFrameIngredients = (): Set<string> => {
  const out = new Set<string>();
  const dir = new URL('../data/', import.meta.url);
  for (const country of readdirSync(new URL('classics/', dir))) {
    for (const f of readdirSync(new URL(`classics/${country}/`, dir)).filter((n) =>
      n.endsWith('.json'),
    )) {
      const classic = read(`../data/classics/${country}/${f}`) as { kind?: string };
      if (classic.kind === 'base') ingredientsIn(classic, out);
    }
  }
  for (const f of readdirSync(new URL('frames/', dir)))
    ingredientsIn(read(`../data/frames/${f}`), out);
  return out;
};

test('every ingredient the flavour links reach and every one of the bases and frames has an entry', () => {
  const bases = shippedBaseAndFrameIngredients();
  const linked = [...linkMap.keys()];
  expect(bases.size).toBeGreaterThan(100);
  expect(linked.length).toBeGreaterThan(600);
  const without = [...new Set([...linked, ...bases])].filter(
    (id) => tasteKey(id, TASTE_EFFECTS_TABLE, parentOf) === undefined,
  );
  expect(without.map((id) => `${id} ${byId.get(id)?.name ?? '?'}`)).toEqual([]);
});

test('what brings no effect is listed with its reason, and stops the walk for what stands below it', () => {
  const none = TASTE_ROWS.filter((r) => r.effects === undefined);
  expect(none.length).toBeGreaterThan(30);
  expect(new Set(none.map((r) => r.why)).size).toBeLessThan(15);
  for (const id of ['fdc-group-rice', 'fdc-group-wheat-flour', 'fdc-173647'])
    expect(tasteOf(id, TASTE_EFFECTS_TABLE, parentOf), id).toBeUndefined();
  const below = catalogue.find((e) => e.parentId === 'fdc-group-wheat-flour');
  expect(below).toBeDefined();
  expect(tasteOf(below?.id ?? '', TASTE_EFFECTS_TABLE, parentOf)).toBeUndefined();
});

test('the shipped table: mushrooms bring umami, lemon juice sour, soy sauce salt, parsley freshness', () => {
  const effects = (id: string) => tasteOf(id, TASTE_EFFECTS_TABLE, parentOf)?.effects;
  // Measured: the panel rated boiled white mushrooms 18 for umami, low (taste-measured.test.ts).
  expect(effects('fdc-group-mushrooms')).toMatchObject({ umami: 'low' });
  expect(effects('fdc-167747')).toMatchObject({ sour: 'high' });
  expect(effects('fdc-174277')).toMatchObject({ salty: 'high', umami: 'high' });
  expect(effects('fdc-170416')).toMatchObject({ fresh: 'high' });
  expect(effects('fdc-173468')).toMatchObject({ salty: 'high' });
  // A variety stands for its group: baby carrots take the carrots' effects.
  expect(tasteOf('fdc-168568', TASTE_EFFECTS_TABLE, parentOf)?.entry).toBe('fdc-170393');
});

test('the doubts of the second reading are settled: ham is salty, ricotta is not, buttermilk is sour', () => {
  const effects = (id: string) => tasteOf(id, TASTE_EFFECTS_TABLE, parentOf)?.effects;
  // Ham below "Pork, cured", not below the fresh pork.
  expect(effects('fdc-167875')).toMatchObject({ salty: 'high' });
  expect(effects('fdc-168277')).toMatchObject({ salty: 'high' });
  // Ricotta and cream cheese are mild, not salty like the Cheese group.
  expect(effects('fdc-170851')?.salty).toBeUndefined();
  expect(effects('fdc-170851')).toMatchObject({ creamy: 'high' });
  expect(effects('fdc-172207')?.salty).not.toBe('high');
  expect(effects('fdc-172207')).toMatchObject({ creamy: 'high', sour: 'low' });
  // Cultured buttermilk is sour, unlike the Milk group (measured 37: high); red cabbage brings
  // colour.
  expect(effects('fdc-170874')).toMatchObject({ sour: 'high' });
  expect(effects('fdc-169977')).toMatchObject({ colour: 'high' });
});

test('the produce of issue 91 as the second reading left it: cherries colour, quince is not bitter', () => {
  const effects = (id: string) => tasteOf(id, TASTE_EFFECTS_TABLE, parentOf)?.effects;
  // The group the picker offers ("Kirschen") has its own entry.
  expect(tasteOf('fdc-group-cherries', TASTE_EFFECTS_TABLE, parentOf)?.entry).toBe(
    'fdc-group-cherries',
  );
  expect(effects('fdc-171719')).toMatchObject({ sweet: 'high', colour: 'high' });
  expect(effects('fdc-173954')).toMatchObject({ sour: 'high', colour: 'high' });
  // Raw quince is astringent, which is not the bitterness of chicory.
  expect(effects('fdc-168163')?.bitter).toBeUndefined();
  expect(effects('fdc-168163')).toMatchObject({ sour: 'low', sweet: 'low' });
});

test("the owner's pan: nothing sour, nothing salty named, nothing fresh; umami, sweet and fat covered", () => {
  const found = panEffects(
    owners.map((l) => l.ingredient),
    TASTE_EFFECTS_TABLE,
    parentOf,
  );
  expect(found.unknown).toEqual([]);
  // Umami from the mushrooms, which the panel rated 18 (low); onions bring none of it measured.
  expect(found.covered).toMatchObject({ umami: 'low', sweet: 'low', fat: 'high' });
  for (const effect of HINT_EFFECTS.filter((e) => e !== 'umami'))
    expect(found.missing, effect).toContain(effect);
  // Changed on purpose: the lines come from a curated list per taste (data/taste-needs.json), at
  // most four tastes, with sweet, heat and crunch as well; the flavour data plays no part.
  const view = tasteView(owners, names, AFFINITIES);
  expect(view.needs.map((n) => n.effect)).toEqual(['sour', 'salty', 'fresh', 'hot']);
  expect(view.unknown).toEqual([]);
  for (const need of view.needs) {
    expect(need.offers.length, need.effect).toBeGreaterThan(0);
    expect(need.offers.length, need.effect).toBeLessThanOrEqual(3);
    for (const offer of need.offers) {
      expect(NEED_LISTS[need.effect], `${need.effect}: ${offer.name}`).toContain(offer.ingredient);
      expect(owners.map((l) => l.ingredient)).not.toContain(offer.ingredient);
      expect(offer.with.length, offer.name).toBeLessThanOrEqual(3);
    }
  }
  // Salt is not a staple here; soy sauce, which cooks combine with the pan, leads the salty line.
  expect(view.needs[1]?.offers[0]?.ingredient).toBe('fdc-174277');
  // With salt a staple it comes first, whatever else is paired.
  const staples = tasteView(owners, names, AFFINITIES, { staples: new Set(['fdc-173468']) });
  expect(staples.needs[1]?.offers[0]?.ingredient).toBe('fdc-173468');
});

test('control: what the pan brings is not told; without the soy sauce salty is', () => {
  const covered = pan(
    ['fdc-group-tomatoes', 'Tomatoes'],
    ['fdc-174277', 'Soy sauce'],
    ['fdc-170416', 'Parsley'],
    ['fdc-group-mushrooms', 'Mushrooms'],
  );
  const view = tasteView(covered, names, AFFINITIES);
  for (const effect of ['sour', 'salty', 'umami', 'fresh'])
    expect(view.needs.map((n) => n.effect)).not.toContain(effect);
  expect(view.measured).toEqual(expect.arrayContaining(['Tomatoes', 'Mushrooms']));
  const without = tasteView(
    covered.filter((l) => l.ingredient !== 'fdc-174277'),
    names,
    AFFINITIES,
  );
  expect(without.needs.map((n) => n.effect)).toContain('salty');
});

test('an ingredient the table does not name is said to be unknown, not counted as bringing nothing', () => {
  const view = tasteView(
    [...owners, { ingredient: 'u-00000000-0000-0000-0000-000000000000', name: 'My paste' }],
    names,
    AFFINITIES,
  );
  expect(view.unknown).toEqual(['My paste']);
});

const lookup = (id: string): IngredientRecord | undefined => byId.get(id);
const below = belowOf(catalogue);

test('"Without meat and fish" set: no meat or fish is suggested, and what the catalogue cannot tell is left out', () => {
  const allowed = (id: string) => knownWithoutMeatAndFish(id, lookup, below);
  // A pan of garlic and tomatoes pairs with anchovy; the list is cut to the salty line.
  const gt = pan(['fdc-169230', 'Garlic'], ['fdc-group-tomatoes', 'Tomatoes']);
  const lists = { ...NEED_LISTS, salty: ['fdc-174182', 'fdc-173468', 'fdc-174277'] };
  const salty = (opts: { allowed?: (id: string) => boolean }) =>
    tasteView(gt, names, AFFINITIES, { lists, ...opts })
      .needs.find((n) => n.effect === 'salty')
      ?.offers.map((o) => o.ingredient);
  // The control: without the filter anchovy is offered, first, as cooks combine it with both.
  expect(salty({})?.[0]).toBe('fdc-174182');
  expect(salty({ allowed })).not.toContain('fdc-174182');
  expect(salty({ allowed })).toContain('fdc-173468');
  const kept = tasteView(owners, names, AFFINITIES, { allowed }).needs.flatMap((n) =>
    n.offers.map((o) => o.ingredient),
  );
  expect(kept.length).toBeGreaterThan(3);
  for (const id of kept) expect(allowed(id), id).toBe(true);
  // Judged as the filter judges a line.
  expect(allowed('fdc-168277')).toBe(false);
  expect(allowed('fdc-group-beef')).toBe(false);
  expect(allowed('fdc-174182')).toBe(false);
  expect(allowed('fdc-167747')).toBe(true);
  // Every suggestion the lists can make is judged one way or the other, never thrown.
  const judged = Object.values(NEED_LISTS).flatMap((ids) => ids.map((id) => allowed(id)));
  expect(judged.some(Boolean) && judged.some((j) => !j)).toBe(true);
});

test('the words, in English and German', () => {
  const need = (strings: typeof stringsEn, effect: 'sour' | 'umami') => {
    const t = strings.taste;
    const { ask, add } = t.words[effect];
    return t.hint(ask, add, `lime, rice vinegar ${t.or} yogurt`);
  };
  expect(need(stringsEn, 'sour')).toBe(
    'Flat or heavy? Add something sour: lime, rice vinegar or yogurt.',
  );
  expect(need(stringsDe, 'umami')).toBe(
    'Dünn? Probiere etwas Herzhaftes: lime, rice vinegar oder yogurt.',
  );
  expect(stringsEn.taste.offer('lime', 'carrot, coconut oil')).toBe(
    'lime (goes with carrot, coconut oil)',
  );
  expect(stringsDe.taste.offer('Limette', 'Möhre')).toBe('Limette (passt zu Möhre)');
  expect(stringsEn.taste.offer('salt', '')).toBe('salt');
  expect(stringsEn.taste.basis).toContain('written by an AI model');
  expect(stringsDe.taste.basis).toContain('KI-Modell');
  expect(stringsEn.taste.unknown('My paste')).toContain('My paste');
});

test('a hint and the fold line in words (taste/words.ts, both shells)', () => {
  const t = stringsEn.taste;
  const sour = {
    effect: 'sour' as const,
    offers: [
      { ingredient: 'a', name: 'lime', with: ['carrot', 'coconut oil'] },
      { ingredient: 'b', name: 'rice vinegar', with: [] },
      { ingredient: 'c', name: 'yogurt', with: ['carrot'] },
    ],
  };
  expect(needText(sour, t)).toBe(
    'Flat or heavy? Add something sour: lime (goes with carrot, coconut oil), rice vinegar or yogurt (goes with carrot).',
  );
  expect(needText({ ...sour, offers: sour.offers.slice(0, 1) }, t)).toBe(
    'Flat or heavy? Add something sour: lime (goes with carrot, coconut oil).',
  );
  expect(needText({ effect: 'umami', offers: [] }, stringsDe.taste)).toBe(
    'Dünn? Probiere etwas Herzhaftes.',
  );
  const view = {
    needs: [sour, { effect: 'fresh' as const, offers: [] }],
    unknown: [],
    measured: [],
  };
  expect(needsSummary(view, t)).toBe('sour, fresh');
  expect(needsSummary({ ...view, needs: [] }, t)).toBe(t.short.covered);
});

test('the curated lists of what a pan may still need: every taste, catalogue ingredients, no repeats', () => {
  for (const effect of [
    'sour',
    'salty',
    'umami',
    'fresh',
    'fat',
    'sweet',
    'hot',
    'crunchy',
  ] as const) {
    const ids = NEED_LISTS[effect];
    expect(ids.length, effect).toBeGreaterThanOrEqual(6);
    expect(new Set(ids).size, effect).toBe(ids.length);
    for (const id of ids) expect(byId.has(id), `${effect}: ${id}`).toBe(true);
  }
  const header = read('../data/taste-needs.json') as { basis: string; written: string };
  expect(header.written).toBe('2026-12-20');
  expect(header.basis).toContain('written by an AI model');
  expect(header.basis).toContain('checked by no cook');
});
