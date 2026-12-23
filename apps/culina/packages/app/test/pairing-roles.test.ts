// The roles of the offers: the table's rows name catalogue ingredients and known roles; every
// ingredient gets a role; the five roles a cook looks for are filled by the right foods; an offer
// goes to a slot of its role, and where that role is taken, as a garnish, as before.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import table from '../data/ingredient-roles.json';
import { readCatalogue } from '../src/catalogue/load';
import { DISH_ROLES } from '../src/dishes/roles';
import {
  groupByRole,
  OFFER_ROLES,
  offerRoleOf,
  placeOffer,
  slotRoleOf,
} from '../src/pairing/roles';
import { must } from './must';

const file = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../data/ingredient-catalogue.json', import.meta.url)),
    'utf8',
  ),
) as { ingredients: { id: string }[] };
const entries = must(
  readCatalogue({
    format: 'culina-ingredient-catalogue',
    formatVersion: 1,
    ingredients: file.ingredients,
  } as never),
);
const byId = new Map(entries.map((e) => [e.id, e]));
const lookup = (id: string) => byId.get(id);
const named = (pattern: RegExp): string => must(entries.find((e) => pattern.test(e.name))).id;
const roleOf = (pattern: RegExp): string => offerRoleOf(named(pattern), lookup);

const t = table.offerRoles;

test('every row names a catalogue ingredient or category, a known role and its basis', () => {
  const categories = new Set(
    entries.flatMap((e) => [e['x-fdc']?.category, e['x-group']?.category]).filter(Boolean),
  );
  const ids = t.entries.map((e) => e.id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const e of t.entries) {
    expect(byId.has(e.id), `${e.id} is not in the catalogue`).toBe(true);
    expect(OFFER_ROLES, e.id).toContain(e.role);
    expect(e.basis.trim().length).toBeGreaterThan(10);
  }
  for (const c of t.categories) {
    expect(categories.has(c.category), `${c.category} is not a category`).toBe(true);
    expect(OFFER_ROLES, c.category).toContain(c.role);
    expect(c.basis.trim().length).toBeGreaterThan(10);
  }
  for (const role of Object.values(t.fromRoles)) expect(OFFER_ROLES).toContain(role);
  // Every role the code knows is drawn: a role left out of `order` would drop its offers.
  expect([...OFFER_ROLES].sort()).toEqual(
    ['finish', 'other', 'protein', 'sauce', 'spice', 'vegetable'].sort(),
  );
  for (const role of OFFER_ROLES) {
    expect(DISH_ROLES, `slot role of ${role}`).toContain(
      (t.slotRoles as Record<string, string>)[role],
    );
  }
});

test('the foods a cook looks for are in their groups', () => {
  expect(roleOf(/^Tomatoes/)).toBe('vegetable');
  expect(roleOf(/^Mushrooms/)).toBe('vegetable');
  expect(roleOf(/^Apples/)).toBe('vegetable');
  expect(roleOf(/^Chicken/)).toBe('protein');
  expect(roleOf(/^Lentils/)).toBe('protein');
  expect(roleOf(/^Chickpeas/)).toBe('protein');
  expect(offerRoleOf('fdc-group-egg', lookup)).toBe('protein');
  expect(roleOf(/^Spices, cinnamon/)).toBe('spice');
  expect(roleOf(/^Salt, table/)).toBe('spice');
  expect(roleOf(/^Oil, olive/)).toBe('sauce');
  expect(offerRoleOf('fdc-group-vinegar', lookup)).toBe('sauce');
  expect(offerRoleOf('fdc-group-milk', lookup)).toBe('sauce');
  expect(roleOf(/^Basil, fresh/)).toBe('finish');
  expect(roleOf(/^Coriander leaves/)).toBe('finish');
  expect(roleOf(/^Lime juice/)).toBe('sauce');
  expect(offerRoleOf('fdc-group-nuts', lookup)).toBe('finish');
  expect(offerRoleOf('fdc-group-peanuts', lookup)).toBe('finish');
  expect(roleOf(/^Rice, white/)).toBe('other');
});

test('garlic, onions, shallots and fresh ginger are aromatics, not vegetables (owner, PR 107)', () => {
  for (const name of [/^Garlic$/, /^Onions$/, /^Onions, spring/, /^Shallots$/, /^Ginger root$/]) {
    expect(roleOf(name), String(name)).toBe('spice');
    expect(slotRoleOf(named(name), lookup), String(name)).toBe('sauce');
  }
  // Control: the other alliums and roots stay vegetables.
  expect(roleOf(/^Leeks$/)).toBe('vegetable');
  expect(roleOf(/^Carrots$/)).toBe('vegetable');
});

test('a group sets the role for the foods below it; a food that states its own category keeps it', () => {
  // Parmesan is a cheese: the group says "finish", though its category Dairy places nothing.
  expect(offerRoleOf('fdc-group-cheese-parmesan', lookup)).toBe('finish');
  expect(offerRoleOf('fdc-173431', lookup)).toBe('finish');
  // Dried beans are a protein; a bean that states the category Vegetables stays a vegetable.
  expect(offerRoleOf('fdc-group-beans', lookup)).toBe('protein');
  const below = entries.filter((e) => e.parentId === 'fdc-group-beans');
  const green = below.find((e) => e['x-fdc']?.category === 'Vegetables and Vegetable Products');
  const dried = below.find((e) => e['x-fdc']?.category === 'Legumes and Legume Products');
  expect(offerRoleOf(must(green).id, lookup)).toBe('vegetable');
  expect(offerRoleOf(must(dried).id, lookup)).toBe('protein');
});

test('a row of a group reaches the foods below it that state the same category as the group', () => {
  // Vinegar, peanuts and spearmint state the category their group's row was written against.
  expect(roleOf(/^Vinegar, cider/)).toBe('sauce');
  expect(roleOf(/^Vinegar, balsamic/)).toBe('sauce');
  expect(roleOf(/^Peanuts, all types/)).toBe('finish');
  expect(roleOf(/^Spearmint, fresh/)).toBe('finish');
  expect(roleOf(/^Spearmint, dried/)).toBe('spice');
  const rows = new Map(t.entries.map((e) => [e.id, e.role]));
  const category = (id: string) => {
    const e = byId.get(id);
    return e?.['x-fdc']?.category ?? e?.['x-group']?.category;
  };
  let checked = 0;
  for (const e of entries) {
    // The nearest row above the food, if no row is on the food itself.
    let at = e.parentId;
    while (at !== undefined && !rows.has(at)) at = byId.get(at)?.parentId;
    if (rows.has(e.id) || at === undefined) continue;
    if (category(at) === undefined || category(e.id) !== category(at)) continue;
    expect(offerRoleOf(e.id, lookup), e.name).toBe(rows.get(at));
    checked += 1;
  }
  expect(checked).toBeGreaterThan(10);
});

test('an unknown id, and a loop in the groups, end as other', () => {
  expect(offerRoleOf('nobody', lookup)).toBe('other');
  const loop = new Map([
    ['a', { id: 'a', name: 'A', parentId: 'b' }],
    ['b', { id: 'b', name: 'B', parentId: 'a' }],
  ]);
  expect(offerRoleOf('a', (id) => loop.get(id))).toBe('other');
});

test('every ingredient has a role and each of the five roles has foods', () => {
  const counts = new Map<string, number>();
  for (const e of entries) {
    const role = offerRoleOf(e.id, lookup);
    expect(OFFER_ROLES).toContain(role);
    counts.set(role, (counts.get(role) ?? 0) + 1);
  }
  for (const role of OFFER_ROLES) expect(counts.get(role) ?? 0, role).toBeGreaterThan(0);
});

test('groups come in the table order, none empty, each keeps the order given', () => {
  const rows = ['p1', 'v1', 's1', 'p2', 'v2'];
  const of: Record<string, 'protein' | 'vegetable' | 'sauce'> = {
    p1: 'protein',
    p2: 'protein',
    v1: 'vegetable',
    v2: 'vegetable',
    s1: 'sauce',
  };
  expect(groupByRole(rows, (r) => of[r] as 'protein')).toEqual([
    { role: 'vegetable', rows: ['v1', 'v2'] },
    { role: 'protein', rows: ['p1', 'p2'] },
    { role: 'sauce', rows: ['s1'] },
  ]);
  expect(groupByRole([], () => 'other')).toEqual([]);
});

test('the role of a dish an offer belongs to', () => {
  expect(slotRoleOf(named(/^Chicken/), lookup)).toBe('main');
  expect(slotRoleOf(named(/^Tomatoes/), lookup)).toBe('main');
  expect(slotRoleOf(named(/^Spices, cinnamon/), lookup)).toBe('sauce');
  expect(slotRoleOf(named(/^Basil, fresh/), lookup)).toBe('garnish');
  // The roles the table already gives a food win: a nut is a crunch, vinegar an acid.
  expect(slotRoleOf('fdc-group-nuts', lookup)).toBe('crunch');
  expect(slotRoleOf(named(/^Vinegar, cider/), lookup)).toBe('acid');
  expect(slotRoleOf('fdc-group-cheese', lookup)).toBe('garnish');
  // A role above that stands for another offer role does not: tahini is a sauce, not a crunch.
  expect(slotRoleOf(named(/^Seeds, sesame butter, tahini, type/), lookup)).toBe('sauce');
  expect(slotRoleOf(named(/^Nuts, coconut milk/), lookup)).toBe('sauce');
});

test('every ingredient goes to a slot that matches the group it is shown in', () => {
  const allowed = (offer: string): string[] => [
    (t.slotRoles as Record<string, string>)[offer] ?? 'garnish',
    ...Object.entries(t.fromRoles)
      .filter(([, o]) => o === offer)
      .map(([r]) => r),
  ];
  for (const e of entries) {
    expect(allowed(offerRoleOf(e.id, lookup)), e.name).toContain(slotRoleOf(e.id, lookup));
  }
});

test('an offer goes to an empty slot of its role, else a new one, else a garnish', () => {
  const filled = (role: string) => ({ role, ref: { kind: 'ingredient', id: 'x' } });
  // An empty slot of the role is filled, not a second one added.
  expect(placeOffer([filled('main'), { role: 'sauce' }], 'sauce')).toEqual({ fill: 1 });
  // No slot of the role: a new one of that role, even when other roles are still open before it.
  expect(placeOffer([filled('main')], 'sauce')).toEqual({ add: 'sauce' });
  expect(placeOffer([], 'crunch')).toEqual({ add: 'crunch' });
  // Control: the role is taken and no slot of it is open, so the offer is a garnish, as before.
  expect(placeOffer([filled('main'), filled('sauce')], 'sauce')).toEqual({ add: 'garnish' });
  expect(placeOffer([filled('garnish')], 'garnish')).toEqual({ add: 'garnish' });
  // With the role taken, an empty garnish slot is filled rather than a second one added.
  expect(placeOffer([filled('sauce'), { role: 'garnish' }], 'sauce')).toEqual({ fill: 1 });
});
