// The role an offer fills while cooking (vegetable, protein, spice, sauce, finish, else other),
// from the table `offerRoles` of data/ingredient-roles.json, and where in a dish an offer of a
// role goes. The offers of "Goes with" and "Cooking now" are grouped by it. Pure but for the
// lookup it is given.
import table from '../../data/ingredient-roles.json';
import { DISH_ROLES } from '../dishes/roles';
import type { IngredientRecord } from '../records';

export type OfferRole = 'vegetable' | 'protein' | 'spice' | 'sauce' | 'finish' | 'other';

const t = table.offerRoles;

/** A seasoning or a garnish: what a cook adds at the end and does not shop a dish around. */
export const isMinor = (role: OfferRole): boolean => role === 'spice' || role === 'finish';

/** The roles in the order the groups are shown. */
export const OFFER_ROLES: readonly OfferRole[] = t.order as OfferRole[];

const fromRoles = new Map<string, string>(Object.entries(t.fromRoles));
const byId = new Map<string, string>(t.entries.map((e) => [e.id, e.role]));
const byCategory = new Map<string, string>(t.categories.map((c) => [c.category, c.role]));
const slotRoles = new Map<string, string>(Object.entries(t.slotRoles));

/** An ingredient by id: the notebook's, else the catalogue's (roles added). */
type Lookup = (id: string) => IngredientRecord | undefined;

/** The ingredient and the groups above it, nearest first; a loop ends the walk. */
const chain = (id: string, lookup: Lookup): IngredientRecord[] => {
  const out: IngredientRecord[] = [];
  const seen = new Set<string>();
  for (
    let at = lookup(id);
    at !== undefined && !seen.has(at.id);
    at = at.parentId === undefined ? undefined : lookup(at.parentId)
  ) {
    seen.add(at.id);
    out.push(at);
  }
  return out;
};

/** The USDA category an entry states itself, as a food or as a group. */
const categoryOf = (at: IngredientRecord): string | undefined =>
  at['x-fdc']?.category ?? at['x-group']?.category;

/**
 * The role of an ingredient. Walking up from it, the first of: a row of the table for that
 * ingredient or group; a role of a ratio card or a dish that the table maps (crunch, garnish,
 * acid); the USDA category the entry states itself, if the table places it and no group above
 * with a row states the same category (that row was written against it: vinegar states Spices
 * and Herbs). Else `other`.
 */
export const offerRoleOf = (id: string, lookup: Lookup): OfferRole => {
  const walk = chain(id, lookup);
  for (const [n, at] of walk.entries()) {
    const own = categoryOf(at);
    const overruled = walk.slice(n + 1).some((g) => byId.has(g.id) && categoryOf(g) === own);
    const role =
      byId.get(at.id) ??
      (at.roles ?? []).map((r) => fromRoles.get(r)).find((r) => r !== undefined) ??
      (own === undefined || overruled ? undefined : byCategory.get(own));
    if (role !== undefined) return role as OfferRole;
  }
  return 'other';
};

/** `rows` by role, the groups in `OFFER_ROLES` order, none empty, each group in the order given. */
export const groupByRole = <T>(
  rows: readonly T[],
  roleOf: (row: T) => OfferRole,
): { role: OfferRole; rows: T[] }[] => {
  const groups = new Map<OfferRole, T[]>();
  for (const row of rows) {
    const role = roleOf(row);
    groups.set(role, [...(groups.get(role) ?? []), row]);
  }
  return OFFER_ROLES.flatMap((role) => {
    const found = groups.get(role);
    return found === undefined ? [] : [{ role, rows: found }];
  });
};

/**
 * The role of a dish an offer belongs to: a role of a dish the table gives the ingredient or a
 * group above it where it stands for the offer's role (a nut is a crunch, vinegar an acid; tahini,
 * below the seeds, is a sauce, not a crunch), else the one the table names for its offer role
 * (`slotRoles`).
 */
export const slotRoleOf = (id: string, lookup: Lookup): string => {
  const offer = offerRoleOf(id, lookup);
  const slot = slotRoles.get(offer) ?? 'garnish';
  const fits = (r: string): boolean =>
    DISH_ROLES.some((d) => d === r) && (r === slot || fromRoles.get(r) === offer);
  for (const at of chain(id, lookup)) {
    const own = (at.roles ?? []).find(fits);
    if (own !== undefined) return own;
  }
  return slot;
};

/** Where a tapped offer goes: into a slot of its role that has no filling yet, else a new slot. */
export type Placing = { fill: number } | { add: string };

/**
 * The slot an offer of `wanted` role is put in: the first slot of that role without a filling;
 * else a new slot of that role if no slot has it; else, with the role taken, a garnish (an empty
 * garnish slot first).
 */
export const placeOffer = (
  slots: readonly { role: string; ref?: unknown }[],
  wanted: string,
): Placing => {
  const empty = slots.findIndex((s) => s.role === wanted && s.ref === undefined);
  if (empty >= 0) return { fill: empty };
  if (!slots.some((s) => s.role === wanted)) return { add: wanted };
  return wanted === 'garnish' ? { add: 'garnish' } : placeOffer(slots, 'garnish');
};
