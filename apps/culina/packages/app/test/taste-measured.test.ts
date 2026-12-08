// The measured taste values (data/taste-measured.json) and what the app makes of them: valid
// against their schema, under the dataset's licence with its attribution and changes, built from
// the project's matches, every food an entry of the judged table and named as the catalogue names
// it; in the shipped table the panel decides the five basic tastes of those entries and nothing
// else; the section names the measured foods. What it does not prove: that a match is the same
// food in a German or any other kitchen, or that the bounds 13 and 33 suit every taste
// (docs/taste-effects.md#measured-values).
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { MEASURED_TASTES, measuredLevel } from '@culina/engine';
import { expect, test } from 'vitest';
import type { IngredientRecord } from '../src/records';
import { AFFINITIES } from '../src/pairing/affinity';
import { preparePairings, readLinks, readPairings } from '../src/pairing/load';
import { stringsDe, stringsEn } from '../src/strings';
import {
  HINT_CANDIDATES,
  JUDGED_TABLE,
  MEASURED_IDS,
  MEASURED_ROWS,
  TASTE_EFFECTS_TABLE,
} from '../src/taste/table';
import { tasteView } from '../src/taste/view';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const file = read('../data/taste-measured.json') as Record<string, unknown>;
const matches = (
  read('../../../tools/wageningen/matches.json') as {
    matches: { foodCode: string; id: string }[];
  }
).matches;
const catalogue = (
  read('../data/ingredient-catalogue.json') as {
    ingredients: (IngredientRecord & { name: string })[];
  }
).ingredients;
const byId = new Map(catalogue.map((e) => [e.id, e]));
const parentOf = (id: string): string | undefined => byId.get(id)?.parentId;
const names = { parentOf, nameOf: (id: string) => byId.get(id)?.name ?? id };

test('the file validates against its schema', () => {
  const schema = (name: string): object =>
    read(`../../engine/schemas/${name}.schema.json`) as object;
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  ajv.addSchema(schema('common'));
  const validate = ajv.compile(schema('taste-measured'));
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
});

test('the file is an adaptation under the dataset licence, with attribution and changes', () => {
  const dataset = file['dataset'] as Record<string, string>;
  expect(dataset['doi']).toBe('10.17026/dans-xst-ughm');
  expect(dataset['licence']).toBe('CC-BY-SA-4.0');
  expect(file['licence']).toBe('CC-BY-SA-4.0');
  expect(file['attribution']).toContain('Mars M');
  expect(file['attribution']).toContain('doi:10.17026/dans-xst-ughm');
  expect(file['changes']).toContain(`${MEASURED_ROWS.length} of its 627 rows`);
});

test('built from the matches: the same foods in the same order, each id and food code once', () => {
  expect(MEASURED_ROWS.map((r) => [r.foodCode, r.id])).toEqual(
    matches.map((m) => [m.foodCode, m.id]),
  );
  expect(MEASURED_IDS.size).toBe(MEASURED_ROWS.length);
  expect(new Set(MEASURED_ROWS.map((r) => r.foodCode)).size).toBe(MEASURED_ROWS.length);
});

test('every food is an entry of the judged table, named as the catalogue names it', () => {
  for (const row of MEASURED_ROWS) {
    expect(JUDGED_TABLE.has(row.id), row.id).toBe(true);
    expect(byId.get(row.id)?.name, row.id).toBe(row.name);
  }
});

test('the panel decides the five basic tastes of its foods, and nothing else', () => {
  for (const row of MEASURED_ROWS) {
    const judged = JUDGED_TABLE.get(row.id);
    const shipped = TASTE_EFFECTS_TABLE.get(row.id);
    for (const taste of MEASURED_TASTES) {
      const mean = taste === 'salty' ? row.means.salt : row.means[taste];
      expect(shipped?.effects[taste], `${row.name}: ${taste}`).toBe(measuredLevel(mean));
    }
    // Fat sensation is not read: the panel rates honey and bananas above the bound.
    expect(shipped?.effects.fat, row.name).toBe(judged?.effects.fat);
    for (const effect of ['hot', 'fresh', 'crunchy', 'creamy', 'colour'] as const)
      expect(shipped?.effects[effect], `${row.name}: ${effect}`).toBe(judged?.effects[effect]);
    expect(shipped?.offer, row.name).toBe(judged?.offer);
  }
  // Entries without a measurement are as the judgement has them.
  for (const [id, entry] of JUDGED_TABLE)
    if (!MEASURED_IDS.has(id)) expect(TASTE_EFFECTS_TABLE.get(id), id).toBe(entry);
});

test('what changes, by example: raw tomatoes, yogurt and onions as the panel rated them', () => {
  const effects = (id: string) => TASTE_EFFECTS_TABLE.get(id)?.effects;
  // Raw tomatoes: sour 19 (low), umami 12 and sweet 10 below the bound; colour stays judged.
  expect(effects('fdc-group-tomatoes')).toEqual({ sour: 'low', colour: 'high', fresh: 'low' });
  expect(JUDGED_TABLE.get('fdc-group-tomatoes')?.effects.umami).toBe('high');
  // Yogurt: sour 71, as judged.
  expect(effects('fdc-group-yogurt')).toEqual({ sour: 'high', creamy: 'high' });
  // Raw onions: bitter 31, nothing sweet or savoury.
  expect(effects('fdc-170000')).toEqual({ bitter: 'low' });
  // Measured foods that bring a hint's effect may be offered; shrimp stays a main item.
  expect(HINT_CANDIDATES).toContain('fdc-group-yogurt');
  expect(HINT_CANDIDATES).not.toContain('fdc-174210');
});

test('a row cooked with something added stays out: the panel’s brown shrimp were boiled in brine', () => {
  // The catalogue's shrimp are raw; the panel's (food code 348) were sold boiled in salted water
  // and rate salty 33, so the shrimp keep the judgement.
  expect(MEASURED_ROWS.map((row) => row.foodCode)).not.toContain('348');
  expect(MEASURED_IDS.has('fdc-174210')).toBe(false);
  expect(TASTE_EFFECTS_TABLE.get('fdc-174210')).toBe(JUDGED_TABLE.get('fdc-174210'));
});

test('23 of the 42 measured foods change in one of the five tastes, 19 keep them', () => {
  const changed = MEASURED_ROWS.filter((row) =>
    MEASURED_TASTES.some(
      (taste) =>
        TASTE_EFFECTS_TABLE.get(row.id)?.effects[taste] !==
        JUDGED_TABLE.get(row.id)?.effects[taste],
    ),
  );
  expect([MEASURED_ROWS.length, changed.length]).toEqual([42, 23]);
});

const pairingData = readPairings(read('../data/flavour-pairings.json'));
const linkMap = readLinks(read('../data/flavour-links.json'));
if (!pairingData || !linkMap) throw new Error('the shipped pairing files cannot be read');
const loaded = preparePairings(pairingData, linkMap);

test('the section names the measured foods of the pan first, then of the offers', () => {
  const view = tasteView(
    [
      { ingredient: 'fdc-170393', name: 'Carrots' },
      { ingredient: 'fdc-168568', name: 'Baby carrots' },
      { ingredient: 'fdc-171412', name: 'Coconut oil' },
    ],
    loaded,
    names,
    AFFINITIES,
  );
  // Baby carrots stand for the carrots' entry; coconut oil was not measured.
  expect(view.measured.slice(0, 2)).toEqual(['Carrots', 'Baby carrots']);
  expect(view.measured).not.toContain('Coconut oil');
  const offered = view.needs.flatMap((n) => n.offers);
  for (const name of view.measured.slice(2))
    expect(
      offered.map((o) => o.name),
      name,
    ).toContain(name);
  // A control: a pan of nothing measured names no food when no offer was measured.
  const none = tasteView(
    [{ ingredient: 'fdc-171412', name: 'Coconut oil' }],
    loaded,
    names,
    AFFINITIES,
    () => false,
  );
  expect(none.measured).toEqual([]);
});

test('the words name the panel, the dataset and its licence, in English and German', () => {
  for (const strings of [stringsEn, stringsDe]) {
    const line = strings.taste.measured('X');
    expect(line).toContain('X');
    expect(line).toContain('Wageningen');
    expect(line).toContain('CC BY-SA 4.0');
  }
  expect(stringsEn.taste.basisRest).toContain('written by an AI model');
  expect(stringsDe.taste.basisRest).toContain('KI-Modell');
});
