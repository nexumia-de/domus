// Builds packages/app/data/taste-measured.json from the table of the Wageningen taste database and
// the project's matches (matches.json). The table is not committed; fetch it once:
//
//   curl -sSL -o /tmp/wageningen.tab https://lifesciences.datastations.nl/api/access/datafile/14137
//   node tools/wageningen/build.mjs /tmp/wageningen.tab
//
// The output is rebuilt, never edited: the same table and matches give the same bytes. A match
// whose row is missing, is a reference or control food, or lacks a mean ends the run with exit
// code 1 and writes nothing. Needs only Node. docs/taste-effects.md#measured-values says why.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const tab = process.argv[2];
if (tab === undefined) {
  console.error('usage: node tools/wageningen/build.mjs <20170202 Sensory database v004.tab>');
  process.exit(2);
}

/** The rows of the tab-separated table by food code; quoted fields lose their quotes. */
const readTable = (text) => {
  const [head, ...lines] = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter(Boolean);
  const columns = head.split('\t');
  const unquote = (field) => field.replace(/^"(.*)"$/, '$1').trim();
  return new Map(
    lines.map((line) => {
      const fields = line.split('\t').map(unquote);
      const row = Object.fromEntries(columns.map((c, i) => [c, fields[i] ?? '']));
      return [row['Food_code'], row];
    }),
  );
};

/** The panel's means as the table names them; `salt` is the table's `salty`, mapped in the app. */
const MEANS = ['sweet', 'sour', 'bitter', 'umami', 'salt', 'fat'];

const rows = readTable(readFileSync(tab, 'utf8'));
const { matches, fetched } = JSON.parse(readFileSync(here('./matches.json'), 'utf8'));
const catalogue = JSON.parse(
  readFileSync(here('../../packages/app/data/ingredient-catalogue.json'), 'utf8'),
).ingredients;
const nameOf = new Map(catalogue.map((e) => [e.id, e.name]));
const parentOf = new Map(catalogue.map((e) => [e.id, e.parentId]));
const judged = new Set(
  JSON.parse(readFileSync(here('../../packages/app/data/taste-effects.json'), 'utf8')).entries.map(
    (e) => e.id,
  ),
);

/** The judged entry a food finer than the table stands below; undefined for an entry itself. */
const judgedAbove = (id) => {
  let at = id;
  while (at !== undefined && !judged.has(at)) at = parentOf.get(at);
  return at === id ? undefined : at;
};

const problems = [];
const entries = matches.map(({ foodCode, id }) => {
  const row = rows.get(foodCode);
  if (row === undefined) return problems.push(`${foodCode}: no such row`);
  if (row['Reference_control_foods'] !== '')
    problems.push(`${foodCode}: a reference or control food`);
  if (!nameOf.has(id)) problems.push(`${foodCode}: ${id} is not in the catalogue`);
  const below = judgedAbove(id);
  if (below === undefined && !judged.has(id))
    problems.push(`${foodCode}: no entry of the taste-effect table at or above ${id}`);
  const means = {};
  for (const taste of MEANS) {
    const value = row[`m_${taste}`];
    if (!/^\d+$/.test(value)) problems.push(`${foodCode}: no mean for ${taste}`);
    means[taste] = Number(value);
  }
  return {
    id,
    name: nameOf.get(id),
    ...(below === undefined ? {} : { below }),
    foodCode,
    brand: row['Product_brand'],
    product: row['Product_description_EN'],
    ...(row['Preparation_method'] === '' ? {} : { preparation: row['Preparation_method'] }),
    served: row['Serving_methods'],
    means,
  };
});
if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

const data = {
  format: 'culina-taste-measured',
  formatVersion: 1,
  dataset: {
    name: 'Taste, Fat and Texture Database - taste values Dutch Foods',
    creators: 'Monica Mars, Kees de Graaf, Pey Sze Teo, Astrid van Langeveld',
    publisher: 'Wageningen University & Research; DANS Data Station Life Sciences',
    version: '1.0',
    doi: '10.17026/dans-xst-ughm',
    url: 'https://doi.org/10.17026/dans-xst-ughm',
    file: '20170202 Sensory database v004.tab',
    licence: 'CC-BY-SA-4.0',
    fetched,
  },
  licence: 'CC-BY-SA-4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  attribution:
    'Mars M, de Graaf C, Teo PS, van Langeveld A. Taste, Fat and Texture Database - taste values Dutch Foods, version 1.0. Wageningen University & Research, DANS Data Station Life Sciences, 2020. doi:10.17026/dans-xst-ughm. Licence CC BY-SA 4.0.',
  changes: `An adaptation of the dataset, under the same licence: ${entries.length} of its 627 rows, chosen and matched to an ingredient of Culina's catalogue by the project (id and name added). Of each row kept: food code, brand, English description, preparation, serving and the panel's means of sweet, sour, bitter, umami, salt and fat. Left out: the Dutch descriptions, NEVO and food group codes, dates, numbers of panellists, standard deviations and errors, and all other rows. No value was changed.`,
  scale:
    "Each mean is the trained panel's rating on a line scale from 0 (not intense at all) to 100 (extremely intense), relative to other foods, not an amount of anything.",
  entries,
};
const out = here('../../packages/app/data/taste-measured.json');
writeFileSync(out, `${JSON.stringify(data, null, 2)}\n`);
console.log(`${entries.length} entries; ${out}`);
