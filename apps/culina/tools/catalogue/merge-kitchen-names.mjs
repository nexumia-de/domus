// Merges the kitchen names (tools/catalogue/kitchen-names.json) into an existing catalogue file,
// offline: no dataset, no network. Idempotent. build.mjs does the same step when it regenerates the
// file, so this script is only needed when the overlay changes and the USDA dataset is not at hand.
//
//   node tools/catalogue/merge-kitchen-names.mjs [catalogue file] [overlay file]
//
// Defaults: packages/app/data/ingredient-catalogue.json and tools/catalogue/kitchen-names.json.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { mergeKitchenNames, serialise } from './build.mjs';

const catalogueFile = fileURLToPath(
  new URL('../../packages/app/data/ingredient-catalogue.json', import.meta.url),
);
const overlayFile = fileURLToPath(new URL('./kitchen-names.json', import.meta.url));

const main = () => {
  const [catalogueArg, overlayArg] = process.argv.slice(2);
  const out = catalogueArg ?? catalogueFile;
  const overlayText = readFileSync(overlayArg ?? overlayFile);
  const envelope = JSON.parse(readFileSync(out, 'utf8'));
  // Without its own `x-kitchen` an entry is as the generator made it: the step starts from there.
  const plain = envelope.ingredients.map((row) => {
    const rest = { ...row };
    delete rest['x-kitchen'];
    return rest;
  });
  const result = mergeKitchenNames(plain, JSON.parse(overlayText.toString('utf8')));
  if (result.unknown.length > 0) {
    console.error(`overlay ids not in the catalogue: ${result.unknown.join(', ')}`);
    process.exit(1);
  }
  envelope.kitchenNamesDataset.sha256 = createHash('sha256').update(overlayText).digest('hex');
  envelope.ingredients = result.ingredients;
  writeFileSync(out, serialise(envelope));
  const named = result.ingredients.filter((row) => row['x-kitchen'] !== undefined);
  const counted = named.filter((row) => row['x-kitchen'].piece !== undefined);
  console.log(
    `${named.length} kitchen names merged, ${counted.length} with a piece name -> ${out}`,
  );
};

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
