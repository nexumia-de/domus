// Merges the hand-kept German names (tools/catalogue/names-de-own.json) and English aliases
// (names-en-own.json) into an existing catalogue file, offline: no dataset, no network. Idempotent.
// build.mjs does the same steps when it regenerates the file, so this script is only needed when an
// overlay changes and the USDA dataset is not at hand.
//
//   node tools/catalogue/merge-own-names.mjs [catalogue file] [German overlay] [English overlay]
//
// Defaults: packages/app/data/ingredient-catalogue.json and the two overlays named above.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serialise } from './build.mjs';
import { mergeEnglishNames } from './english-names.mjs';
import { mergeOwnNames, ownNamesDataset } from './own-names.mjs';

const catalogueFile = fileURLToPath(
  new URL('../../packages/app/data/ingredient-catalogue.json', import.meta.url),
);
const germanFile = fileURLToPath(new URL('./names-de-own.json', import.meta.url));
const englishFile = fileURLToPath(new URL('./names-en-own.json', import.meta.url));

/** An overlay file and its description for the envelope. */
const readOverlay = (file) => {
  const text = readFileSync(file);
  const overlay = JSON.parse(text.toString('utf8'));
  const dataset = ownNamesDataset(overlay, createHash('sha256').update(text).digest('hex'));
  return { overlay, dataset };
};

const main = () => {
  const [catalogueArg, germanArg, englishArg] = process.argv.slice(2);
  const out = catalogueArg ?? catalogueFile;
  const german = readOverlay(germanArg ?? germanFile);
  const english = readOverlay(englishArg ?? englishFile);
  const envelope = JSON.parse(readFileSync(out, 'utf8'));
  const own = mergeOwnNames(envelope.ingredients, german.overlay);
  const result = mergeEnglishNames(own.ingredients, english.overlay);
  const unknown = [...own.unknown, ...result.unknown];
  if (unknown.length > 0) {
    console.error(`overlay ids not in the catalogue: ${unknown.join(', ')}`);
    process.exit(1);
  }
  const head = {};
  for (const [key, value] of Object.entries(envelope)) {
    if (key === 'ownNamesDataset' || key === 'englishNamesDataset') continue;
    if (key === 'kitchenNamesDataset') {
      head.ownNamesDataset = german.dataset;
      head.englishNamesDataset = english.dataset;
    }
    head[key] = value;
  }
  head.ingredients = result.ingredients;
  writeFileSync(out, serialise(head));
  console.log(
    `${own.merged} own German names merged, ${own.keptOther} entries keep their Wikidata name; English aliases for ${result.merged} entries -> ${out}`,
  );
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
