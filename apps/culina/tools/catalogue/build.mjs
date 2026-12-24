// Generates the ingredient catalogue from USDA FoodData Central, SR Legacy (JSON).
//
//   node tools/catalogue/build.mjs <unzipped dataset folder or .json file> --refuse <FOOD_DES.txt>
//     [--out <file>]
//
// The output is rebuilt, never edited: the same dataset gives the same bytes (no clock, rows
// sorted by id). The rules are in derive.mjs and stated in docs/ingredient-catalogue.md. Not
// part of the app bundle; it needs only Node.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveDensity, deriveUnitWeight, isBasic, nameOf } from './derive.mjs';
import { mergeEnglishNames } from './english-names.mjs';
import { groupRows } from './group.mjs';
import { nutritionOf } from './nutrition.mjs';
import { mergeOwnNames, ownNamesDataset } from './own-names.mjs';
import { germanNames } from './wikidata.mjs';
import { applyUsual } from './usual.mjs';
import { deriveYields, readRefuse, REFUSE_SOURCE } from './yields.mjs';

const extrasFile = fileURLToPath(new URL('./extras.json', import.meta.url));
/** The named foods by FDC id (extras.json). */
export const EXTRAS = new Map(
  JSON.parse(readFileSync(extrasFile, 'utf8')).foods.map((e) => [e.id, e]),
);
/** Whether the food is a row of the catalogue: selected by the rule or named in extras.json. */
export const isSelected = (food) => isBasic(food) || EXTRAS.has(food.fdcId);

const usualFile = fileURLToPath(new URL('./usual.json', import.meta.url));
/** The usual member of a parent whose rows do not agree (usual.json, a judgement). */
export const USUAL = JSON.parse(readFileSync(usualFile, 'utf8'));

const snapshotFile = fileURLToPath(new URL('./wikidata-de.json', import.meta.url));
const ownNamesFile = fileURLToPath(new URL('./names-de-own.json', import.meta.url));
const englishNamesFile = fileURLToPath(new URL('./names-en-own.json', import.meta.url));
const kitchenNamesFile = fileURLToPath(new URL('./kitchen-names.json', import.meta.url));
const unitsFile = fileURLToPath(new URL('../../packages/engine/data/units.json', import.meta.url));
const defaultOut = fileURLToPath(
  new URL('../../packages/app/data/ingredient-catalogue.json', import.meta.url),
);

const DATASET = 'USDA FoodData Central, SR Legacy';
const LICENCE =
  'CC0 1.0 Universal (public domain), as stated on https://fdc.nal.usda.gov/ (section Licensing)';

const jsonFileOf = (path) => {
  if (!statSync(path).isDirectory()) return path;
  const found = readdirSync(path).filter((f) => f.endsWith('.json'));
  if (found.length !== 1) throw new Error(`expected exactly one .json file in ${path}`);
  return join(path, found[0]);
};

/** The release in the file name, FoodData_Central_sr_legacy_food_json_2018-04.json. */
const releaseOf = (file) => {
  const match = /^FoodData_Central_sr_legacy_food_json_(\d{4}-\d{2}(?:-\d{2})?)\.json$/.exec(
    basename(file),
  );
  if (match === null) throw new Error(`not an SR Legacy JSON file name: ${basename(file)}`);
  return match[1];
};

const units = JSON.parse(readFileSync(unitsFile, 'utf8'));
const mlOf = (unit) => units[unit].toBase;

/**
 * Rows for every selected food that has a density or a unit weight (and for every named food of
 * extras.json, which may have neither), sorted by id. `refuse` (from
 * readRefuse) adds the yields; without it the rows have none. `wikidata` (the parsed snapshot) adds
 * the German names; without it the rows have none.
 */
export const buildRows = (foods, release, refuse = new Map(), wikidata = undefined) => {
  const german =
    wikidata === undefined ? new Map() : germanNames(foods.filter(isSelected), wikidata).found;
  const where = `${DATASET}, release ${release}`;
  const rows = [];
  for (const food of foods) {
    if (!isSelected(food)) continue;
    const extra = EXTRAS.get(food.fdcId);
    const portions = food.foodPortions ?? [];
    const density = deriveDensity(portions, mlOf, extra);
    const piece = deriveUnitWeight(portions, extra);
    if (density === undefined && piece === undefined && extra === undefined) continue;
    const row = { id: `fdc-${food.fdcId}`, name: nameOf(food.description) };
    const named = german.get(food.fdcId);
    if (named !== undefined) row.names = named.names;
    if (density !== undefined) {
      row.densityGPerMl = {
        value: density.value,
        source: `${where}, FDC ID ${food.fdcId}, portion: ${density.portion}${density.equals === undefined ? '' : `; ${density.equals}`}; 1 ${density.unit} = ${mlOf(density.unit)} ml (US customary, engine units table)`,
      };
    }
    if (piece !== undefined) {
      row.unitWeightG = {
        value: piece.value,
        source: `${where}, FDC ID ${food.fdcId}, portion: ${piece.portion}`,
      };
    }
    const yields = deriveYields(food, refuse);
    if (yields !== undefined) row.yields = yields;
    const nutrition = nutritionOf(food);
    if (nutrition !== undefined) row['x-nutrition'] = nutrition;
    row['x-fdc'] = {
      id: food.fdcId,
      description: food.description,
      ...(food.foodCategory?.description !== undefined
        ? { category: food.foodCategory.description }
        : {}),
    };
    rows.push(row);
  }
  // A name that two rows share is made unique by its full description, then by its id.
  const byName = new Map();
  for (const row of rows) byName.set(row.name, (byName.get(row.name) ?? 0) + 1);
  for (const row of rows) {
    if (byName.get(row.name) > 1) row.name = row['x-fdc'].description.slice(0, 120);
  }
  const byFull = new Map();
  for (const row of rows) byFull.set(row.name, (byFull.get(row.name) ?? 0) + 1);
  for (const row of rows) {
    if (byFull.get(row.name) > 1) row.name = `${row.name.slice(0, 100)} (FDC ${row['x-fdc'].id})`;
  }
  return rows.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
};

/**
 * Entries with the kitchen names added as `x-kitchen` (kitchen-names.json: the name a cook writes,
 * in English and German, and `piece`, what it is called when counted, where the file has one).
 * The entry's `name` and `names` stay; an id the catalogue lacks is
 * reported. The input is not changed.
 */
export const mergeKitchenNames = (ingredients, kitchen) => {
  const known = new Set(ingredients.map((row) => row.id));
  const unknown = Object.keys(kitchen.names).filter((id) => !known.has(id));
  const rows = ingredients.map((row) => {
    const own = kitchen.names[row.id];
    if (own === undefined) return row;
    return {
      ...row,
      'x-kitchen': {
        en: own.en,
        de: own.de,
        ...(own.piece === undefined ? {} : { piece: own.piece }),
      },
    };
  });
  return { ingredients: rows, unknown };
};

/** The catalogue entries: the food rows with their parent links, and the parents. */
export const buildCatalogue = (foods, release, refuse = new Map(), wikidata = undefined) =>
  groupRows(buildRows(foods, release, refuse, wikidata));

/** The file's text: the envelope with one ingredient per line, so diffs stay readable. */
export const serialise = (envelope) => {
  const { ingredients, ...head } = envelope;
  const lines = ingredients.map((row) => `    ${JSON.stringify(row)}`);
  const top = JSON.stringify(head, null, 2).slice(0, -2);
  return `${top},\n  "ingredients": [\n${lines.join(',\n')}\n  ]\n}\n`;
};

const main = () => {
  const args = process.argv.slice(2);
  const outAt = args.indexOf('--out');
  const out = outAt === -1 ? defaultOut : args[outAt + 1];
  const refuseAt = args.indexOf('--refuse');
  const refuseFile = refuseAt === -1 ? undefined : args[refuseAt + 1];
  const input = args.find(
    (a, i) => !a.startsWith('--') && args[i - 1] !== '--out' && args[i - 1] !== '--refuse',
  );
  if (input === undefined || out === undefined || refuseFile === undefined) {
    console.error(
      'usage: node tools/catalogue/build.mjs <dataset folder or .json> --refuse <FOOD_DES.txt> [--out <file>]',
    );
    process.exit(2);
  }
  const refuseText = readFileSync(refuseFile);
  const file = jsonFileOf(input);
  const text = readFileSync(file);
  const release = releaseOf(file);
  const foods = JSON.parse(text.toString('utf8')).SRLegacyFoods;
  if (!Array.isArray(foods)) throw new Error('no SRLegacyFoods list in the file');
  const snapshotText = readFileSync(snapshotFile);
  const wikidata = JSON.parse(snapshotText.toString('utf8'));
  const generated = buildCatalogue(
    foods,
    release,
    readRefuse(refuseText.toString('latin1')),
    wikidata,
  );
  // The hand-kept German names fill what Wikidata left; a Wikidata name is never replaced.
  const ownNamesText = readFileSync(ownNamesFile);
  const ownNames = JSON.parse(ownNamesText.toString('utf8'));
  const own = mergeOwnNames(generated, ownNames);
  if (own.unknown.length > 0)
    throw new Error(`names-de-own.json: unknown ids ${own.unknown.join(', ')}`);
  // The everyday English words the catalogue's names do not hold, as aliases.
  const englishText = readFileSync(englishNamesFile);
  const englishNames = JSON.parse(englishText.toString('utf8'));
  const english = mergeEnglishNames(own.ingredients, englishNames);
  if (english.unknown.length > 0)
    throw new Error(`names-en-own.json: unknown ids ${english.unknown.join(', ')}`);
  // The usual member of a parent whose rows do not agree (a judgement, usual.json).
  const usual = applyUsual(english.ingredients, USUAL);
  // The name a cook writes, beside the catalogue's own (a judgement, kitchen-names.json).
  const kitchenText = readFileSync(kitchenNamesFile);
  const kitchen = mergeKitchenNames(usual, JSON.parse(kitchenText.toString('utf8')));
  if (kitchen.unknown.length > 0)
    throw new Error(`kitchen-names.json: unknown ids ${kitchen.unknown.join(', ')}`);
  const ingredients = kitchen.ingredients;
  const envelope = {
    format: 'culina-ingredient-catalogue',
    formatVersion: 1,
    dataset: {
      name: DATASET,
      release,
      file: basename(file),
      sha256: createHash('sha256').update(text).digest('hex'),
      licence: LICENCE,
    },
    refuseDataset: {
      name: REFUSE_SOURCE,
      file: basename(refuseFile),
      sha256: createHash('sha256').update(refuseText).digest('hex'),
      licence: LICENCE,
    },
    namesDataset: {
      name: 'Wikidata, German labels and aliases by USDA NDB number (P1978)',
      file: 'tools/catalogue/wikidata-de.json',
      sha256: createHash('sha256').update(snapshotText).digest('hex'),
      retrieved: wikidata.retrieved,
      licence:
        'CC0 1.0 Universal (public domain), as stated on https://www.wikidata.org/wiki/Wikidata:Licensing',
    },
    ownNamesDataset: ownNamesDataset(
      ownNames,
      createHash('sha256').update(ownNamesText).digest('hex'),
    ),
    englishNamesDataset: ownNamesDataset(
      englishNames,
      createHash('sha256').update(englishText).digest('hex'),
    ),
    kitchenNamesDataset: {
      name: 'Kitchen names for catalogue entries, written for the project by an AI model',
      file: 'tools/catalogue/kitchen-names.json',
      sha256: createHash('sha256').update(kitchenText).digest('hex'),
      licence: 'AGPL-3.0-or-later (the licence of this repository)',
    },
    generatedBy: 'tools/catalogue/build.mjs',
    ingredients,
  };
  writeFileSync(out, serialise(envelope));
  const foodRows = ingredients.filter((r) => r['x-fdc'] !== undefined);
  const groups = ingredients.filter((r) => r['x-group'] !== undefined);
  const count = (list, field) => list.filter((r) => r[field]).length;
  console.log(
    `${ingredients.length} entries: ${foodRows.length} foods (${count(foodRows, 'densityGPerMl')} density, ${count(foodRows, 'unitWeightG')} unit weight, ${count(foodRows, 'yields')} yields, ${count(foodRows, 'x-nutrition')} nutrition), ${groups.length} parents (${count(groups, 'densityGPerMl')} density, ${count(groups, 'unitWeightG')} unit weight, ${count(groups, 'x-nutrition')} nutrition); German names: ${count(foodRows, 'names')} foods, ${count(groups, 'names')} parents -> ${out}`,
  );
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
