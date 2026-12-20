// "This can become" on the shipped dishes and the real catalogue (src/dishes/become.ts): a pan of
// mushrooms names the dishes that use mushrooms. The group "Mushrooms" and the member the dish
// names (white mushrooms) meet through the catalogue's parent; the one dish named after them was
// lost because its parsley counted like a main ingredient. Not proved: the screen (e2e/cook-today.mjs).
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import type { Classic } from '@culina/engine';
import type { DishEntry } from '../src/browse/entry';
import { KITCHEN_WATER } from '../src/characters/table';
import { canBecome } from '../src/dishes/become';
import { isMinor, offerRoleOf } from '../src/pairing/roles';
import { readCatalogue } from '../src/catalogue/load';
import { produceOfClassic } from '../src/season/produce';
import { initialStaples } from '../src/stock/staples';

const dir = fileURLToPath(new URL('../data/classics/', import.meta.url));
const read = (p: string): unknown => JSON.parse(readFileSync(p, 'utf8'));
const catalogue =
  readCatalogue(read(new URL('../data/ingredient-catalogue.json', import.meta.url).pathname)) ?? [];
const byId = new Map(catalogue.map((r) => [r.id, r]));
const classics = readdirSync(dir, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.json'))
  .map((f) => read(`${dir}${f}`) as Classic);
const entries: DishEntry[] = classics.map((c) => ({
  key: `shipped:${c.id}`,
  origin: 'shipped',
  id: c.id,
  name: c.id,
  href: `#/classic/${c.id}`,
  characters: [],
  complete: true,
}));
const lines = new Map(
  classics.map((c) => [
    `shipped:${c.id}`,
    produceOfClassic(c).flatMap((l) => (l.ingredient === undefined ? [] : [l.ingredient])),
  ]),
);
const ancestors = (id: string): string[] => {
  const out: string[] = [];
  for (let at: string | undefined = id; at !== undefined && !out.includes(at);) {
    out.push(at);
    at = byId.get(at)?.parentId;
  }
  return out;
};
const kitchen = [...initialStaples([], []), ...KITCHEN_WATER];
const become = (pan: string[]): string[] =>
  canBecome(entries, lines, pan, ancestors, 5, kitchen, (id) =>
    isMinor(offerRoleOf(id, (x) => byId.get(x))),
  ).map((b) => b.entry.id);

test('a pan of mushrooms offers the dish named after them, by the group and by the member', () => {
  expect(become(['fdc-group-mushrooms'])).toContain('rahmchampignons');
  expect(become(['fdc-169251'])).toContain('rahmchampignons');
});

test('the group the dish names meets any member in the pan', () => {
  // Poulet bourguignonne names the group; a chanterelle is a member of it. The dish stays out for
  // a pan of mushrooms alone (chicken, wine and lemon are most of it), the match is the line's.
  const poulet = lines.get('shipped:poulet-bourguignonne') ?? [];
  expect(poulet.some((l) => ancestors('fdc-168422').includes(l))).toBe(true);
});

test('control: a pan of mushrooms does not offer a roast of beef', () => {
  expect(become(['fdc-group-mushrooms'])).not.toContain('sauerbraten');
});
