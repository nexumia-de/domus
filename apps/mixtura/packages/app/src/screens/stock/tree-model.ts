// The stock tree as a view model: nodes with their counts, and the rows to
// draw: the tree for a "show" choice and the expanded groups, or one flat list
// while something is searched for. Pure. A group counts everything marked in
// it, whatever its level: a marked type (Gin) is in stock like a product.

import type { IngredientTree } from '@mixtura/engine';
import { englishName } from '../browse/english-name';
import { inName, searchBy, searchWords } from '../browse/search';
import { batchDates } from '../../stock/batches';
import type { StockRecords } from '../../stock/state';

export const OTHER_ID = '__other';

export interface StockNode {
  id: string;
  name: string;
  /** The English name under a German one; a search finds it too. */
  nameEn?: string | undefined;
  children: StockNode[];
  /** How many nodes below this one are marked in stock, types and products alike. */
  marked: number;
  present: boolean;
  /** Drinks that name this ingredient or something below it. */
  drinks: number;
  /** A prepared ingredient: its batches can be recorded. */
  prepared: boolean;
  /** Batches at hand (made-on dates), 0 for anything but a prepared ingredient at hand. */
  batches: number;
  /** Names of the ticked spaces that have it present; empty unless more than one space counts. */
  spaces: readonly string[];
  /** The synthetic group of top-level ingredients without children; it cannot be marked. */
  synthetic: boolean;
}

export type Show = 'all' | 'in' | 'out';

const markedIn = (children: readonly StockNode[]): number =>
  children.reduce((n, c) => n + c.marked + (c.present ? 1 : 0), 0);

const byName = (a: { name: string }, b: { name: string }): number =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });

export function buildStockTree(
  tree: IngredientTree,
  records: StockRecords,
  drinks: ReadonlyMap<string, number>,
  otherName: string,
  presentAt: ReadonlyMap<string, readonly string[]> = new Map(),
): StockNode[] {
  const make = (id: string): StockNode => {
    const ingredient = tree.byId.get(id);
    const children = (tree.children.get(id) ?? []).map(make).sort(byName);
    const record = records.get(id);
    return {
      id,
      name: ingredient?.name ?? id,
      nameEn: englishName(ingredient),
      children,
      marked: markedIn(children),
      present: record?.present === true,
      drinks: drinks.get(id) ?? 0,
      prepared: ingredient?.prepared !== undefined,
      batches: ingredient?.prepared ? batchDates(record).length : 0,
      spaces: presentAt.get(id) ?? [],
      synthetic: false,
    };
  };
  const roots = tree.ids.filter((id) => !tree.byId.get(id)?.parentId).map(make);
  const groups = roots.filter((n) => n.children.length > 0).sort(byName);
  const single = roots.filter((n) => n.children.length === 0).sort(byName);
  if (single.length > 0) {
    groups.push({
      id: OTHER_ID,
      name: otherName,
      children: single,
      marked: markedIn(single),
      present: false,
      drinks: 0,
      prepared: false,
      batches: 0,
      spaces: [],
      synthetic: true,
    });
  }
  return groups;
}

export interface Row {
  node: StockNode;
  depth: number;
  /** Null for a node without children; else whether its children are listed. */
  expanded: boolean | null;
  parentId: string | null;
  /** Only in a list of search results: where the node is, "Spirits › Gin"; empty for a group. */
  path?: string;
}

export interface ViewOptions {
  q: string;
  show: Show;
  expanded: ReadonlySet<string>;
}

/** Whether the tree is narrowed: groups then open by themselves. */
export const isNarrowed = ({ q, show }: Pick<ViewOptions, 'q' | 'show'>): boolean =>
  searchWords(q).length > 0 || show !== 'all';

const showOk = (node: StockNode, show: Show): boolean =>
  node.synthetic ? true : show === 'all' || (show === 'in') === node.present;

export interface View {
  rows: Row[];
  /** The rows that match on their own, in order; the others are the groups above them. */
  matches: StockNode[];
}

/**
 * The hits of a search as one list, best match first. A group's name finds everything in it, after
 * every hit by name; the words are not spread over the two, so "cherry liqueur" is no hit for a
 * Cherry Heering among the liqueurs and can still be created.
 */
function searchRows(roots: readonly StockNode[], { q, show }: ViewOptions): View {
  const words = searchWords(q);
  const all: { node: StockNode; path: string[]; group: string }[] = [];
  const visit = (node: StockNode, path: string[], group: string): void => {
    if (!node.synthetic) all.push({ node, path, group });
    const named = [node.name, node.nameEn ?? ''].find((name) => name && inName(words, name));
    const below = group === '' && named ? named : group;
    for (const child of node.children) visit(child, [...path, node.name], below);
  };
  for (const root of roots) visit(root, [], '');
  const hits = searchBy(all, q, ({ node, group }) => ({
    name: node.name,
    nameEn: node.nameEn,
    other: group,
  })).filter(({ node }) => showOk(node, show));
  return {
    rows: hits.map(({ node, path }) => ({
      node,
      depth: 0,
      expanded: null,
      parentId: null,
      path: path.join(' › '),
    })),
    matches: hits.map(({ node }) => node),
  };
}

/** The rows to draw: the search's hits, or the tree, where a match shows its ancestors. */
export function viewRows(roots: readonly StockNode[], options: ViewOptions): View {
  if (searchWords(options.q).length > 0) return searchRows(roots, options);
  const narrowed = isNarrowed(options);
  const rows: Row[] = [];
  const matches: StockNode[] = [];

  const visit = (node: StockNode, depth: number, parentId: string | null): Row[] => {
    const own = !node.synthetic && showOk(node, options.show);
    const below: Row[] = [];
    const before = matches.length;
    for (const child of node.children) below.push(...visit(child, depth + 1, node.id));
    const childMatched = matches.length > before;
    if (own) matches.splice(before, 0, node);
    if (!own && !childMatched) return [];
    const hasChildren = node.children.length > 0;
    const open = hasChildren && (narrowed ? childMatched || own : options.expanded.has(node.id));
    const row: Row = { node, depth, expanded: hasChildren ? open : null, parentId };
    return open ? [row, ...below] : [row];
  };
  for (const root of roots) rows.push(...visit(root, 0, null));
  return { rows, matches };
}

/** What Enter marks in quick entry: the best match; nothing without a word to search for. */
export function firstMatch(roots: readonly StockNode[], q: string): StockNode | undefined {
  if (searchWords(q).length === 0) return undefined;
  return viewRows(roots, { q, show: 'all', expanded: new Set() }).matches[0];
}

/** What "Mark All Visible" acts on: matching nodes that have no children (what one buys), not yet marked. */
export const markTargets = (matches: readonly StockNode[]): StockNode[] =>
  matches.filter((n) => n.children.length === 0 && !n.synthetic && !n.present);

/** What "Clear Visible" acts on: every matching node that is marked, whatever its level. */
export const clearTargets = (matches: readonly StockNode[]): StockNode[] =>
  matches.filter((n) => n.present);

/** Ingredients marked in stock that the tree knows, any level. */
export function countPresent(roots: readonly StockNode[]): number {
  return markedIn(roots);
}
