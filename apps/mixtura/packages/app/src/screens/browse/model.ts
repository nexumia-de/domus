// The browse model: the catalog read into plain, synchronous structures the
// screens draw from. It is built once per catalog (load.ts) and holds no
// balance figures at first: those are computed per drink the first time a
// row, a filter or the spec screen asks (docs/screens-browse.md#drinks-list).

import {
  ancestors,
  buildFamily,
  buildTree,
  computeBalance,
  getIngredient,
  lineRole,
  type BalanceResult,
  type Family,
  type FamilySpec,
  type IngredientTree,
  type PreparedSpec,
} from '@mixtura/engine';
import { namesOf } from './english-name';
import { searchText } from './search';
import { preparedLookup } from './prepared';
import type { Ingredient, SpecData, Template } from './types';

export interface Vocabulary {
  methods: { id: string; name: string }[];
  glasses: { id: string; name: string }[];
}

export interface ModelInput {
  ingredients: readonly Ingredient[];
  templates: readonly { value: Template; origin: 'seed' | 'user' }[];
  /** All specs, every version, with where each comes from. */
  specs: readonly { value: SpecData; origin: 'seed' | 'user' }[];
  vocabulary: Vocabulary;
  attribution?: { notice: string };
  seedVersion: string;
}

export interface Drink {
  spec: SpecData;
  origin: 'seed' | 'user';
  /** Name, ingredient names (in both languages) and tags as `searchText`, for search. */
  search: string;
}

export interface Option {
  id: string;
  name: string;
  count: number;
}

export interface BrowseModel {
  tree: IngredientTree;
  templates: readonly Template[];
  templateById: ReadonlyMap<string, Template>;
  /** Ids of the user's own templates. */
  userTemplateIds: ReadonlySet<string>;
  /** The newest version of each lineage, retired ones left out, sorted by name. */
  drinks: readonly Drink[];
  /** The same with the retired ones, for the status filter. */
  allDrinks: readonly Drink[];
  /** Parents and riffs of a drink (engine `buildFamily`); the parent of a built-in drink is outside. */
  family(lineageId: string): Family;
  /** Every version of one drink, oldest first; empty for an unknown id. */
  versionsOf(lineageId: string): readonly SpecData[];
  /** Every spec by its id (versions, prepared ingredients' specs). */
  specById: ReadonlyMap<string, SpecData>;
  /** The specs of prepared ingredients as the engine reads them, by spec id. */
  preparedSpecs: ReadonlyMap<string, PreparedSpec>;
  /** Whether a spec is the recipe of a prepared ingredient (it is not listed as a drink). */
  isPreparedSpec(spec: SpecData): boolean;
  byLineage: ReadonlyMap<string, Drink>;
  vocabulary: Vocabulary;
  attribution?: { notice: string };
  seedVersion: string;
  ingredientName(id: string): string | undefined;
  /** The balance of a drink, computed on first use and kept. */
  balanceOf(spec: SpecData): BalanceResult;
  /** ABV after dilution in percent, or undefined when it is not known. */
  abvOf(spec: SpecData): number | undefined;
  /** Ids of the ingredients of a drink's base-role lines. */
  baseIngredientsOf(spec: SpecData): readonly string[];
  /** Methods in use with their number of drinks, most used first. */
  methodOptions(): readonly Option[];
  /** Base families in use (by tree ancestor) with their number of drinks. */
  baseOptions(): readonly Option[];
  /** Number of drinks that follow each template. */
  templateCounts(): ReadonlyMap<string, number>;
  /** Number of drinks without an ABV figure after dilution. */
  withoutAbv(): number;
}

export type ModelResult = { ok: true; model: BrowseModel } | { ok: false; reason: string };

const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });

/** The newest version of each lineage, retired ones included. */
export function newestOfEach<T extends { spec: SpecData }>(all: readonly T[]): T[] {
  const newest = new Map<string, T>();
  for (const entry of all) {
    const known = newest.get(entry.spec.lineageId);
    if (!known || entry.spec.version > known.spec.version) newest.set(entry.spec.lineageId, entry);
  }
  return [...newest.values()];
}

/** The newest version of each lineage that is not retired. */
export function newestVersions<T extends { spec: SpecData }>(all: readonly T[]): T[] {
  return newestOfEach(all).filter((e) => e.spec.status !== 'retired');
}

/**
 * A built-in drink without the status its record carries: the seed says
 * `draft` for every drink because the schema wants a status, but a status is
 * what a person gives a drink of their own. The record itself is not changed.
 */
function withoutStatus(spec: SpecData): SpecData {
  const read = { ...spec };
  delete read.status;
  return read;
}

/** The family a base ingredient belongs to: its ancestor just below the root category. */
export function familyOf(tree: IngredientTree, id: string): string {
  const chain = [id, ...(ancestors(tree, id) ?? [])];
  return chain.length > 1 ? (chain[chain.length - 2] as string) : id;
}

function tally(ids: Iterable<string>, name: (id: string) => string): Option[] {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts]
    .map(([id, count]) => ({ id, name: name(id), count }))
    .sort((a, b) => b.count - a.count || byName(a, b));
}

export function buildModel(input: ModelInput): ModelResult {
  const built = buildTree([...input.ingredients]);
  if (!built.ok) {
    return { ok: false, reason: built.errors[0]?.message ?? 'the ingredient tree is invalid' };
  }
  const tree = built.tree;
  const ingredientName = (id: string): string | undefined => getIngredient(tree, id)?.name;

  const specs = input.specs.map(({ value, origin }) => ({
    value: origin === 'seed' ? withoutStatus(value) : value,
    origin,
  }));
  const specById = new Map(specs.map((s) => [s.value.id, s.value]));
  const preparedLineages = new Set(
    input.ingredients.flatMap((i) => {
      const spec = i.prepared ? specById.get(i.prepared.specId) : undefined;
      return spec ? [spec.lineageId] : [];
    }),
  );
  const preparedSpecs = preparedLookup(tree, input.ingredients, specById);
  const byLineageId = new Map<string, SpecData[]>();
  for (const { value } of specs) {
    const list = byLineageId.get(value.lineageId) ?? [];
    list.push(value);
    byLineageId.set(value.lineageId, list);
  }
  for (const list of byLineageId.values()) list.sort((a, b) => a.version - b.version);
  const familySpecs: FamilySpec[] = specs.map(({ value }) => ({
    id: value.id,
    lineageId: value.lineageId,
    version: value.version,
    ...(value.parentId !== undefined && { parentId: value.parentId }),
    ...(value.createdAt !== undefined && { createdAt: value.createdAt }),
  }));
  const everyDrink: Drink[] = newestOfEach(specs.map((s) => ({ spec: s.value, origin: s.origin })))
    .map(({ spec, origin }) => {
      const words = [spec.name, ...(spec.tags ?? [])];
      for (const line of spec.lines) {
        for (const id of [
          line.ingredientId,
          ...(line.substitutes ?? []).map((s) => s.ingredientId),
        ]) {
          words.push(...namesOf(getIngredient(tree, id)));
        }
      }
      return { spec, origin, search: searchText(words.join(' | ')) };
    })
    .sort((a, b) => byName(a.spec, b.spec));
  // The recipe of a prepared ingredient opens by its address but is not a drink in the list.
  const allDrinks = everyDrink.filter((d) => !preparedLineages.has(d.spec.lineageId));
  const drinks = allDrinks.filter((d) => d.spec.status !== 'retired');

  const balances = new Map<string, BalanceResult>();
  const bases = new Map<string, readonly string[]>();
  const cached: {
    methods?: Option[];
    bases?: Option[];
    templates?: Map<string, number>;
    noAbv?: number;
  } = {};

  const model: BrowseModel = {
    tree,
    templates: input.templates.map((t) => t.value),
    templateById: new Map(input.templates.map((t) => [t.value.id, t.value])),
    userTemplateIds: new Set(
      input.templates.filter((t) => t.origin === 'user').map((t) => t.value.id),
    ),
    drinks,
    allDrinks,
    family: (lineageId) => buildFamily(familySpecs, lineageId),
    versionsOf: (lineageId) => byLineageId.get(lineageId) ?? [],
    specById,
    byLineage: new Map(everyDrink.map((d) => [d.spec.lineageId, d])),
    preparedSpecs,
    isPreparedSpec: (spec) => preparedLineages.has(spec.lineageId),
    vocabulary: input.vocabulary,
    attribution: input.attribution,
    seedVersion: input.seedVersion,
    ingredientName,
    balanceOf(spec) {
      let result = balances.get(spec.id);
      if (!result) {
        result = computeBalance(
          tree,
          { method: spec.method, lines: spec.lines },
          { specs: preparedSpecs },
        );
        balances.set(spec.id, result);
      }
      return result;
    },
    abvOf(spec) {
      const result = model.balanceOf(spec);
      const abv = result.ok ? result.value.after?.abvPct : undefined;
      return abv?.known ? abv.value : undefined;
    },
    baseIngredientsOf(spec) {
      let ids = bases.get(spec.id);
      if (!ids) {
        ids = spec.lines
          .filter((line) => {
            const role = lineRole(tree, line);
            return 'role' in role && role.role === 'base';
          })
          .map((line) => line.ingredientId);
        bases.set(spec.id, ids);
      }
      return ids;
    },
    methodOptions() {
      cached.methods ??= tally(
        drinks.flatMap((d) => (d.spec.method ? [d.spec.method] : [])),
        (id) => input.vocabulary.methods.find((m) => m.id === id)?.name ?? id,
      );
      return cached.methods;
    },
    baseOptions() {
      cached.bases ??= tally(
        drinks.flatMap((d) => [
          ...new Set(model.baseIngredientsOf(d.spec).map((id) => familyOf(tree, id))),
        ]),
        (id) => ingredientName(id) ?? id,
      );
      return cached.bases;
    },
    templateCounts() {
      if (!cached.templates) {
        cached.templates = new Map();
        for (const d of drinks) {
          const id = d.spec.templateId;
          if (id) cached.templates.set(id, (cached.templates.get(id) ?? 0) + 1);
        }
      }
      return cached.templates;
    },
    withoutAbv() {
      cached.noAbv ??= drinks.filter((d) => model.abvOf(d.spec) === undefined).length;
      return cached.noAbv;
    },
  };
  return { ok: true, model };
}
