// The shipped add-stage table (data/add-stages.json): valid against its schema, every id in the
// catalogue, and covering what the app can offer: every ingredient the flavour links reach and
// every ingredient of the shipped bases and frames. What it does not prove: that a stage is
// right. The table is the project's own judgement, written by an AI model and read once more by
// another agent; nobody cooked it (docs/add-stages.md).
import { readdirSync, readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import { addStageKey, addStageOf, ADD_STAGES } from '@culina/engine';
import { expect, test } from 'vitest';
import { stringsDe, stringsEn } from '../src/strings';
import { ADD_STAGE_NOTES, ADD_STAGE_ROWS, ADD_STAGE_TABLE } from '../src/stage/table';
import { stageText } from '../src/stage/view';
import { FORBIDDEN, FORBIDDEN_DE } from './wording';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const file = read('../data/add-stages.json') as Record<string, unknown>;
const catalogue = (
  read('../data/ingredient-catalogue.json') as {
    ingredients: { id: string; name: string; parentId?: string }[];
  }
).ingredients;
const byId = new Map(catalogue.map((e) => [e.id, e]));
const parentOf = (id: string): string | undefined => byId.get(id)?.parentId;

test('the file validates against its schema', () => {
  const schema = (name: string): object =>
    read(`../../engine/schemas/${name}.schema.json`) as object;
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  ajv.addSchema(schema('common'));
  const validate = ajv.compile(schema('add-stages'));
  expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
});

test('the file says what it is: an AI-written judgement, read by a second agent', () => {
  expect(file['format']).toBe('culina-add-stages');
  expect(file['basis']).toContain('written by an AI model');
  expect(file['basis']).toContain('Nobody cooked it');
  const review = file['review'] as { by: string; at: string; changed: string[] };
  expect(review.by).toMatch(/second reader/i);
  expect(review.by).not.toBe('pending');
  expect(Array.isArray(review.changed)).toBe(true);
});

test('every entry names a catalogue ingredient once, by its name', () => {
  const ids = ADD_STAGE_ROWS.map((r) => r.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.length).toBeGreaterThan(200);
  for (const row of ADD_STAGE_ROWS) {
    expect(byId.has(row.id), `${row.id} is not in the catalogue`).toBe(true);
    expect(row.name, row.id).toBe(byId.get(row.id)?.name);
  }
});

test('a stew stage is given only where it differs; an entry has a stage or a reason, not both', () => {
  for (const row of ADD_STAGE_ROWS) {
    if (row.stage === undefined) {
      expect(row.why, `${row.id}: no stage needs a reason`).toBeTruthy();
      expect(row.stew ?? row.note, row.id).toBeUndefined();
    } else {
      expect(row.why, row.id).toBeUndefined();
      expect(ADD_STAGES).toContain(row.stage);
      if (row.stew !== undefined) expect(row.stew, row.id).not.toBe(row.stage);
    }
  }
  expect(ADD_STAGE_NOTES.size).toBeGreaterThan(20);
});

test('the notes are shown text: no word of them judges a dish (test/wording.ts)', () => {
  for (const [id, note] of ADD_STAGE_NOTES) {
    expect(note.en.match(FORBIDDEN), id).toBeNull();
    expect(note.de.match(FORBIDDEN_DE), id).toBeNull();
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

const linked = Object.keys((read('../data/flavour-links.json') as { links: object }).links);

test('every ingredient the flavour links reach and every one of the bases and frames has an entry', () => {
  const bases = shippedBaseAndFrameIngredients();
  expect(bases.size).toBeGreaterThan(100);
  expect(linked.length).toBeGreaterThan(600);
  const without = [...new Set([...linked, ...bases])].filter(
    (id) => addStageKey(id, ADD_STAGE_TABLE, parentOf) === undefined,
  );
  expect(without.map((id) => `${id} ${byId.get(id)?.name ?? '?'}`)).toEqual([]);
});

test('what has no stage is listed in the file with its reason, and the app shows nothing for it', () => {
  const none = ADD_STAGE_ROWS.filter((r) => r.stage === undefined);
  expect(none.length).toBeGreaterThan(50);
  const reasons = new Set(none.map((r) => r.why));
  // Meat and fish, grains and pasta, flours, fruit, raw salad leaves: no moment of their own.
  for (const id of [
    'fdc-group-beef',
    'fdc-group-fish',
    'fdc-group-rice',
    'fdc-group-pasta',
    'fdc-group-wheat-flour',
    'fdc-group-apples',
    'fdc-group-lettuce',
    'fdc-173468',
  ])
    expect(addStageOf(id, ADD_STAGE_TABLE, parentOf), id).toBeUndefined();
  expect(reasons.size).toBeLessThan(15);
  // An entry without a stage stops the walk: a food below it takes nothing from above.
  const below = catalogue.find((e) => e.parentId === 'fdc-group-beef');
  expect(below).toBeDefined();
  expect(addStageOf(below?.id ?? '', ADD_STAGE_TABLE, parentOf)).toBeUndefined();
});

test('the shipped table: ginger at the start, spinach late, sesame oil off the heat', () => {
  const stage = (id: string) => addStageOf(id, ADD_STAGE_TABLE, parentOf);
  expect(stage('fdc-169231')?.stage).toBe('aromatics');
  expect(stage('fdc-169230')?.stage).toBe('aromatics');
  expect(stage('fdc-168462')?.stage).toBe('soft');
  expect(stage('fdc-171413')?.stage).toBe('fat');
  expect(stage('fdc-171016')?.stage).toBe('finish');
  expect(stage('fdc-172232')?.stage).toBe('finish');
  // A variety stands for its group: baby carrots take the carrots' stage.
  expect(stage('fdc-168568')).toEqual({ entry: 'fdc-170393', stage: 'hard' });
  // Tomatoes: a short time in a stir-fry, cooked down in a stew.
  expect(stage('fdc-group-tomatoes')).toMatchObject({ stage: 'soft', stew: 'liquid' });
});

test('the words, in English and German, with the stew stage and the hint', () => {
  const en = (id: string) => stageText(id, parentOf, stringsEn.stages, 'en');
  const de = (id: string) => stageText(id, parentOf, stringsDe.stages, 'de');
  expect(en('fdc-169231')).toEqual({ text: 'At the start, with the onions' });
  expect(de('fdc-169231')).toEqual({ text: 'Am Anfang, zu den Zwiebeln' });
  expect(en('fdc-168462')).toEqual({
    text: 'Late, only for a short time',
    note: 'Wilts in a minute: the last thing in the pan',
  });
  expect(de('fdc-group-tomatoes')?.text).toBe(
    'Spät, nur kurz; im Eintopf: mit der Flüssigkeit, für die Sauce',
  );
  expect(en('fdc-group-tomatoes')?.text).toBe(
    'Late, only for a short time; in a stew: with the liquid, for the sauce',
  );
  // No stage: nothing, never a guess.
  expect(en('fdc-group-beef')).toBeUndefined();
  expect(de('u-00000000-0000-0000-0000-000000000000')).toBeUndefined();
});
