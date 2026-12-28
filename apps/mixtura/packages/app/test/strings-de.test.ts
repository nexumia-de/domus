// The German sets have exactly the keys of the English ones, take the same arguments and use the
// same ones, and every built-in word that is shown has a German one. What this does not prove: that
// a text reads well, and that it fits (e2e/german.mjs measures the screens).
import { describe, expect, test } from 'vitest';
import { assembleSeed } from '../seed-assemble.mjs';
import { batchStringsDe } from '../src/de/strings-batches';
import { editorStringsDe } from '../src/de/strings-editor';
import ingredientsDe from '../src/de/ingredients.json';
import {
  glassesDe,
  methodsDe,
  ratioSourceDe,
  specNotesDe,
  templatesDe,
} from '../src/de/strings-seed';
import { seedInGerman } from '../src/de/seed';
import { shareStringsDe } from '../src/de/strings-share';
import { shelfStringsDe } from '../src/de/strings-shelf';
import { shoppingStringsDe } from '../src/de/strings-shopping';
import { stockStringsDe } from '../src/de/strings-stock';
import { stringsDe } from '../src/de/strings-app';
import { swapStringsDe } from '../src/de/strings-swap';
import { variantStringsDe } from '../src/de/strings-variants';
import { versionStringsDe } from '../src/de/strings-versions';
import { editorStringsEn } from '../src/screens/editor/strings';
import { shelfStringsEn } from '../src/screens/spec/shelf-strings';
import { stockStringsEn } from '../src/screens/spec/stock-strings';
import { swapStringsEn } from '../src/screens/spec/swap-strings';
import { variantStringsEn } from '../src/screens/spec/variant-strings';
import { batchStringsEn } from '../src/screens/stock/batch-strings';
import { versionStringsEn } from '../src/screens/versions/strings';
import { shoppingStringsEn } from '../src/shopping/strings';
import { shareStringsEn } from '../src/share/strings';
import { parseSeed } from '../src/store';
import { stringsEn } from '../src/strings';

type Leaf = string | ((...args: never[]) => string);

function walk(value: unknown, path: string, out = new Map<string, Leaf>()): Map<string, Leaf> {
  if (typeof value === 'string' || typeof value === 'function') out.set(path, value as Leaf);
  else if (typeof value === 'object' && value !== null)
    for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`, out);
  return out;
}

const pairs = {
  app: [stringsEn, stringsDe],
  editor: [editorStringsEn, editorStringsDe],
  shelf: [shelfStringsEn, shelfStringsDe],
  stock: [stockStringsEn, stockStringsDe],
  swap: [swapStringsEn, swapStringsDe],
  variants: [variantStringsEn, variantStringsDe],
  batches: [batchStringsEn, batchStringsDe],
  versions: [versionStringsEn, versionStringsDe],
  share: [shareStringsEn, shareStringsDe],
  shopping: [shoppingStringsEn, shoppingStringsDe],
} as const;

const en = new Map<string, Leaf>();
const de = new Map<string, Leaf>();
for (const [name, [english, german]] of Object.entries(pairs)) {
  walk(english, name, en);
  walk(german, name, de);
}

/** Texts whose first argument is a code or an object: called with values of their own below. */
const BY_CODE = new Set([
  'app.amountReason',
  'app.storage.failure',
  'app.settings.alcoholBasis',
  'app.templates.basis',
  'app.balance.noFigureReason',
  'app.balance.failure',
  'app.balance.lacks',
  'app.balance.noFigureNamed',
  'app.balance.dilution',
  'app.batch.failed',
  'app.browse.alcohol.unknownDrink',
  'editor.prepared.reason',
  'variants.evidence',
  'share.summary',
]);

/** Texts whose first argument is a day or a name, never a count. */
const DAY = /\.(lastExport|opened|bestBefore|madeOn|usedUpAria|added|already)$/;

/** Stand for the arguments; each is found in the text when the argument is used. */
const MARKS = ['7001', '7002', '7003', '7004', '7005', '7006'];
const call = (leaf: Leaf, args: unknown[]): string =>
  typeof leaf === 'string' ? leaf : (leaf as (...a: unknown[]) => string)(...args);
const used = (text: string): string[] => MARKS.filter((m) => text.includes(m));

describe('the German texts', () => {
  test('have the keys of the English ones', () => {
    expect([...de.keys()].sort()).toEqual([...en.keys()].sort());
    expect(en.size).toBeGreaterThan(700);
    for (const [path, value] of en) expect(typeof de.get(path), path).toBe(typeof value);
  });

  test('use the same arguments', () => {
    for (const [path, value] of en) {
      if (typeof value !== 'function' || BY_CODE.has(path)) continue;
      const german = de.get(path) as Leaf;
      expect(used(call(german, MARKS)), path).toEqual(used(call(value, MARKS)));
      if (DAY.test(path)) continue;
      for (const first of [1, 0]) {
        expect(String(call(german, [first, ...MARKS.slice(1)])).length, path).toBeGreaterThan(0);
      }
    }
  });

  test('are not empty, trimmed and without a leftover value', () => {
    for (const [path, value] of de) {
      if (BY_CODE.has(path)) continue;
      const text = call(value, MARKS);
      expect(text.length, path).toBeGreaterThan(0);
      expect(text, path).toBe(text.trim());
      expect(text, path).not.toMatch(/undefined|\[object|NaN/);
    }
  });

  test('differ from the English ones, but for words that are the same in both', () => {
    const same = [...en]
      .filter(([path, value]) => typeof value === 'string' && value === de.get(path))
      .map(([, value]) => value as string);
    expect([...new Set(same)].sort()).toEqual([
      'Bitter',
      'Details',
      'Drink Builder',
      'Drinks',
      'Imperial',
      'Link',
      'Modifier',
      'Name',
      'Offline',
      'Optional',
      'Status',
      'US',
      'Version',
      'optional',
    ]);
  });

  test('say a refusal by its code', () => {
    expect(stringsDe.amountReason('no_unit', 'Add a unit.')).toMatch(/Einheit/);
    expect(stringsDe.amountReason('new_code', 'Something else.')).toMatch(/keine Menge/);
    expect(stringsDe.storage.failure('quota', 'full', '')).toBe('Der Speicher des Geräts ist voll');
    expect(stringsDe.storage.failure('referenced', 'in use', 'Daiquiri')).toMatch(/Daiquiri/);
    expect(stringsDe.balance.lacks('Gin', 'acid')).toBe('kein Säurewert für Gin');
    expect(stringsDe.balance.dilution('shake', 25, 'Annahme')).toMatch(/beim Schütteln: 25 %/);
    expect(shareStringsDe.summary({ specs: 2, ingredients: 1, templates: 0 })).toBe(
      'Neu dazu: 2 Versionen, 1 Zutat.',
    );
  });
});

describe('the built-in data in German', () => {
  const seed = parseSeed(assembleSeed());
  const german = seedInGerman(seed);

  test('every method, glass, slot note and note of a template has German words', () => {
    for (const m of seed.vocabulary.methods) expect(methodsDe[m.id], m.id).toBeTruthy();
    for (const g of seed.vocabulary.glasses) expect(glassesDe[g.id], g.id).toBeTruthy();
    for (const t of seed.templates) {
      const words = templatesDe[t.id];
      const slots = t['slots'] as { id: string; note?: string }[];
      expect(Object.keys(words?.slots ?? {}).sort(), t.id).toEqual(slots.map((s) => s.id).sort());
      expect(words?.source, t.id).toBeTruthy();
      if (t['notes']) expect(words?.notes, t.id).toBeTruthy();
      // The six roots are names of drinks and stay; a variant is described in words.
      expect(words?.name !== undefined, t.id).toBe(t['parentId'] !== undefined && !!t['alcohol']);
    }
  });

  test('every ingredient has a German name or is listed as the same in both, never both', () => {
    const names: Record<string, string> = ingredientsDe.names;
    const listed = [...Object.keys(names), ...ingredientsDe.same].sort();
    expect(listed).toEqual(seed.ingredients.map((i) => i.id).sort());
    for (const { id, name } of seed.ingredients) {
      if (id in names) expect(names[id]?.trim(), id).toBeTruthy();
      expect(names[id], `${id} belongs into "same"`).not.toBe(name);
    }
  });

  test('no two ingredients have the same German name', () => {
    const names = german.ingredients.map((i) => i.name.toLowerCase());
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([]);
  });

  test('every built-in drink with notes has them in German', () => {
    const noted = seed.specs.filter((s) => s['notes']).map((s) => s.id);
    expect(Object.keys(specNotesDe).sort()).toEqual(noted.sort());
  });

  test('changes words only: ids, numbers and the names of drinks stay', () => {
    const bare = (templates: readonly object[]): unknown =>
      JSON.parse(
        JSON.stringify(templates, (key, value: unknown) =>
          ['name', 'note', 'notes', 'ratioSource', 'source'].includes(key) ? undefined : value,
        ),
      );
    expect(bare(german.templates)).toEqual(bare(seed.templates));
    const without = (list: readonly object[], keys: string[]): object[] =>
      list.map((item) =>
        Object.fromEntries(Object.entries(item).filter(([k]) => !keys.includes(k))),
      );
    expect(without(german.specs, ['notes'])).toEqual(without(seed.specs, ['notes']));
    expect(without(german.ingredients, ['name', 'nameEn'])).toEqual(
      without(seed.ingredients, ['name']),
    );
    expect(german.ingredients.map((i) => i['nameEn' as 'name'] ?? i.name)).toEqual(
      seed.ingredients.map((i) => i.name),
    );
    expect(german.seedVersion).toBe(seed.seedVersion);
  });

  test('a citation keeps its titles', () => {
    expect(ratioSourceDe('as the Daiquiri, Cocktail Codex, ch. 3')).toBe(
      'wie Daiquiri, Cocktail Codex, Kap. 3',
    );
  });
});
