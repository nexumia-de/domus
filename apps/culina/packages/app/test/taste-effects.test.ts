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
import { preparePairings, readLinks, readPairings } from '../src/pairing/load';
import { stringsDe, stringsEn } from '../src/strings';
import { HINT_CANDIDATES, TASTE_EFFECTS_TABLE, TASTE_ROWS } from '../src/taste/table';
import { knownWithoutMeatAndFish, tasteView } from '../src/taste/view';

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

const pairingData = readPairings(read('../data/flavour-pairings.json'));
const linkMap = readLinks(read('../data/flavour-links.json'));
if (!pairingData || !linkMap) throw new Error('the shipped pairing files cannot be read');
const loaded = preparePairings(pairingData, linkMap);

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
  expect(HINT_CANDIDATES.length).toBeGreaterThan(40);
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
  const view = tasteView(owners, loaded, names, AFFINITIES);
  expect(view.needs.map((n) => n.effect)).toEqual(['sour', 'salty', 'fresh']);
  expect(view.unknown).toEqual([]);
  for (const need of view.needs) {
    expect(need.offers.length, need.effect).toBeGreaterThan(0);
    expect(need.offers.length, need.effect).toBeLessThanOrEqual(3);
    for (const offer of need.offers) {
      // It brings the effect, and is neither in the pan nor named as meat or fish by the table.
      expect(
        tasteOf(offer.ingredient, TASTE_EFFECTS_TABLE, parentOf)?.effects[need.effect],
        `${need.effect}: ${offer.name}`,
      ).toBeDefined();
      expect(owners.map((l) => l.ingredient)).not.toContain(offer.ingredient);
      expect(offer.with.length, offer.name).toBeLessThanOrEqual(3);
    }
  }
});

test('control: a pan with something sour, salty, savoury and fresh gets no hint', () => {
  const covered = pan(
    ['fdc-group-tomatoes', 'Tomatoes'],
    ['fdc-174277', 'Soy sauce'],
    ['fdc-170416', 'Parsley'],
    ['fdc-group-mushrooms', 'Mushrooms'],
  );
  expect(tasteView(covered, loaded, names, AFFINITIES)).toEqual({
    needs: [],
    unknown: [],
    measured: ['Tomatoes', 'Mushrooms'],
  });
  // And the same without the soy sauce: salty is missing and nothing else.
  const without = tasteView(
    covered.filter((l) => l.ingredient !== 'fdc-174277'),
    loaded,
    names,
    AFFINITIES,
  );
  expect(without.needs.map((n) => n.effect)).toEqual(['salty']);
});

test('an ingredient the table does not name is said to be unknown, not counted as bringing nothing', () => {
  const view = tasteView(
    [...owners, { ingredient: 'u-00000000-0000-0000-0000-000000000000', name: 'My paste' }],
    loaded,
    names,
    AFFINITIES,
  );
  expect(view.unknown).toEqual(['My paste']);
});

const lookup = (id: string): IngredientRecord | undefined => byId.get(id);
const below = belowOf(catalogue);

test('"Without meat and fish" set: no meat or fish is suggested, and what the catalogue cannot tell is left out', () => {
  const allowed = (id: string) => knownWithoutMeatAndFish(id, lookup, below);
  const offered = (filtered: boolean) =>
    tasteView(owners, loaded, names, AFFINITIES, filtered ? allowed : undefined).needs.flatMap(
      (n) => n.offers.map((o) => o.ingredient),
    );
  // The control: without the filter the salty hint names bacon and salt pork, as the table says.
  expect(offered(false)).toContain('fdc-168277');
  const kept = offered(true);
  expect(kept.length).toBeGreaterThan(3);
  for (const id of kept) expect(allowed(id), id).toBe(true);
  for (const id of ['fdc-168277', 'fdc-168287']) expect(kept).not.toContain(id);
  // Judged as the filter judges a line.
  expect(allowed('fdc-168277')).toBe(false);
  expect(allowed('fdc-group-beef')).toBe(false);
  expect(allowed('fdc-174182')).toBe(false);
  expect(allowed('fdc-167747')).toBe(true);
  // Every suggestion the table can make is judged one way or the other, never thrown.
  const judged = HINT_CANDIDATES.map((id) => allowed(id));
  expect(judged.some(Boolean) && judged.some((j) => !j)).toBe(true);
});

test('the words, in English and German', () => {
  const need = (strings: typeof stringsEn, effect: 'sour' | 'umami') => {
    const t = strings.taste;
    const { none, when } = t.words[effect];
    return t.hint(none, when, `lime, rice vinegar ${t.or} yogurt`);
  };
  expect(need(stringsEn, 'sour')).toBe(
    'Nothing sour yet. If it tastes flat or heavy, try lime, rice vinegar or yogurt.',
  );
  expect(need(stringsDe, 'umami')).toBe(
    'Noch nichts Herzhaftes (Umami). Wenn es dünn schmeckt, probiere lime, rice vinegar oder yogurt.',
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
