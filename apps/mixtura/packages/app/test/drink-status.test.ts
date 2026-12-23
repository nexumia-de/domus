// The status is what a person gives a drink of their own (issue 260): a
// built-in drink has none, whatever its record says, and a stored status is
// read as it is. Not proved here: the look of the sheet (e2e/browse.mjs,
// e2e/versions.mjs).
import { describe, expect, test } from 'vitest';
import {
  applyFilters,
  parseFilters,
  statusCounts,
  type Filters,
} from '../src/screens/browse/filters';
import { buildModel, type BrowseModel } from '../src/screens/browse/model';
import type { SpecData } from '../src/screens/browse/types';
import { specVM } from '../src/screens/spec/view-model';
import { versionsVM } from '../src/screens/versions/list-vm';
import { strings } from '../src/strings';
import { rankStock } from '../src/stock/derived';
import type { StockRecords } from '../src/stock/state';
import { fixtureInput, fixtureSpec, seedModel } from './browse-fixture';

const own = (name: string, status: SpecData['status']): SpecData =>
  fixtureSpec(name, [['rum', 60]], { status });

/** The fixture's built-in drinks with these of the user's, and nothing else of theirs. */
function modelWith(...specs: SpecData[]): BrowseModel {
  const input = fixtureInput([]);
  const built = buildModel({
    ...input,
    specs: [
      ...input.specs.filter((s) => s.origin === 'seed'),
      ...specs.map((value) => ({ value, origin: 'user' as const })),
    ],
  });
  if (!built.ok) throw new Error(built.reason);
  return built.model;
}

const names = (model: BrowseModel, query: string): string[] => {
  const filters: Filters = parseFilters(new URLSearchParams(query));
  return applyFilters(model, filters).map((d) => d.spec.name);
};

describe('built-in drinks', () => {
  const model = seedModel();

  test('are in no status count and under no status filter', () => {
    expect(model.drinks).toHaveLength(639);
    expect(statusCounts(model)).toEqual([]);
    for (const status of ['draft', 'on-menu', 'retired']) {
      expect(names(model, `status=${status}`)).toEqual([]);
    }
  });

  test('say no status on the drink, its version page and its history', () => {
    const spec = model.byLineage.get('negroni')?.spec as SpecData;
    const words = Object.values(strings.spec.status);
    for (const origin of ['seed', 'user'] as const) {
      const tags = specVM(model, spec, 'metric', { origin }).tags.map((t) => t.text);
      expect(tags.filter((t) => words.includes(t))).toEqual([]);
    }
    expect(versionsVM(model, 'negroni')?.rows.map((r) => r.status)).toEqual(['']);
  });

  test('leave the records they were read from as they are', () => {
    const input = fixtureInput([]);
    const before = JSON.stringify(input.specs);
    buildModel(input);
    expect(JSON.stringify(input.specs)).toBe(before);
  });
});

describe('the status a person set', () => {
  test('is read as stored, and only the statuses some drink has are counted', () => {
    const model = modelWith(
      own('Mine', 'draft'),
      own('Menu A', 'on-menu'),
      own('Menu B', 'on-menu'),
    );
    expect(statusCounts(model)).toEqual([
      { id: 'draft', count: 1 },
      { id: 'on-menu', count: 2 },
    ]);
    expect(names(model, 'status=draft')).toEqual(['Mine']);
    expect(names(model, 'status=on-menu')).toEqual(['Menu A', 'Menu B']);
    expect(statusCounts(modelWith(own('Old', 'retired')))).toEqual([{ id: 'retired', count: 1 }]);
  });

  test('counts the newest version of a drink, once', () => {
    const v1 = own('Mine', 'draft');
    const v2: SpecData = { ...v1, id: 'mine-v2', version: 2, status: 'on-menu' };
    expect(statusCounts(modelWith(v1, v2))).toEqual([{ id: 'on-menu', count: 1 }]);
  });

  test('shows as a word on the drink', () => {
    const mine = own('Mine', 'on-menu');
    const tags = specVM(modelWith(mine), mine, 'metric', { origin: 'user' }).tags;
    expect(tags.map((t) => t.text)).toContain('On menu');
  });
});

test('Buy Next without drafts still ranks the built-in drinks, and leaves the own draft out', () => {
  const mine = fixtureSpec(
    'Mine',
    [
      ['rum', 60],
      ['vermouth', 30],
    ],
    { status: 'draft' },
  );
  const model = modelWith(mine);
  const records: StockRecords = new Map(
    ['rum', 'lime'].map((id) => [id, { ingredientId: id, present: true }]),
  );
  const unlocked = (exclude: ('draft' | 'retired')[]): string[] =>
    rankStock(model, records, 'strict', exclude).ranking.map((c) => c.ingredientId);
  expect(unlocked(['retired'])).toEqual(expect.arrayContaining(['simple', 'vermouth']));
  expect(unlocked(['draft', 'retired'])).toContain('simple');
  expect(unlocked(['draft', 'retired'])).not.toContain('vermouth');
});
