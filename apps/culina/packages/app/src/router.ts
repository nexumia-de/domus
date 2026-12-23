/**
 * Hash router: Cook #/cook, the one list of every dish (docs/decisions/cook-screen.md), which is
 * also the default route; the old addresses #/start, #/cook/use-up and #/classics[/<country>]
 * (redirected by main.ts, without a new history entry), the classic #/classic/<id>[/cook], #/ratios[/<templateId>], the technique pages #/techniques[/<id>], the variety view #/variety, #/components[/<id>], #/dishes[/<id>], #/settings, and the
 * editors #/components/new, #/components/<id>/edit, #/dishes/new, #/dishes/<id>/edit, the random pick
 * #/dishes/random, and the
 * history screens #/components/<id>/history, #/dishes/<id>/history, the import screen
 * #/settings/import, the stock screens #/stock, #/stock/add and #/stock/<id>/edit, and the
 * finder from one ingredient #/cook/<ingredientId>/with, "What I have" #/cook/have and "Cooking now"
 * #/cook/now. The back stack
 * is the browser history.
 */
export const ROUTES = [
  'classics',
  'classic',
  'ratios',
  'techniques',
  'variety',
  'components',
  'dishes',
  'cook',
  'browse',
  'stock',
  'settings',
] as const;
export type Route = (typeof ROUTES)[number];
/** An empty or unknown hash, and the old start screen #/start (no route any more), open Cook. */
export const DEFAULT_ROUTE: Route = 'cook';

/**
 * The three destinations of the navigation (docs/decisions/useful-first.md): Today (the ideas, the
 * finder, "Cooking now"), Dishes (the one list) and Mine (the notebook: components, dishes, variety,
 * techniques, stock, ratios as tools). Settings is not one of them: it is the gear in the header
 * (and the last entry of the side rail). A dish screen (own or shipped, with its cooking mode) keeps the
 * destination it was opened from (`navEntryFor`).
 */
export const NAV_ENTRIES = ['today', 'dishes', 'mine'] as const;
export type NavEntry = (typeof NAV_ENTRIES)[number];

/** The route a navigation entry opens; Mine opens on the notebook's Components. */
export const NAV_ROUTE: Record<NavEntry, Route> = {
  today: 'cook',
  dishes: 'browse',
  mine: 'components',
};

/** A dish screen: a shipped dish (with its cooking mode) or an own dish, by its id (edit, history, cook). */
export const isDishScreen = (route: Route, param: string | undefined): boolean =>
  (route === 'classic' || route === 'dishes') && param !== undefined;

/**
 * The destination a route is shown under; Settings (the gear) is none of them. A dish screen is
 * shown under the destination it was opened from (`openedFrom`: Cook, the Notebook); opened any
 * other way (an address, a reload of an entry that knows none) under the one whose list its back
 * link leads to: a shipped dish under Cook, an own dish under the Notebook.
 */
export const navEntryFor = (
  route: Route,
  param?: string,
  openedFrom?: NavEntry,
): NavEntry | undefined => {
  switch (route) {
    case 'cook':
      return 'today';
    case 'browse':
      return 'dishes';
    case 'stock':
    case 'ratios':
    case 'techniques':
    case 'components':
    case 'variety':
      return 'mine';
    case 'classic':
    case 'dishes':
      if (!isDishScreen(route, param)) return 'mine';
      return openedFrom ?? (route === 'classic' ? 'dishes' : 'mine');
    case 'classics':
      return 'dishes';
    case 'settings':
      return undefined;
  }
};

/** The second segment of the old address #/cook/use-up: Cook in the order "Use up first". */
export const USE_UP = 'use-up';
/**
 * The second segments of #/cook/have ("What I have") and #/cook/now ("Cooking now"): words, not
 * ingredient ids.
 */
const TICKED = ['have', 'now'] as const;

/** Routes whose hash may carry one more segment (a template, component or dish id). */
const WITH_PARAM: readonly Route[] = [
  'ratios',
  'techniques',
  'components',
  'dishes',
  'stock',
  'cook',
  'classics',
  'classic',
];

/** The editors: a new record, or the record in `param` edited; `with`: the finder from one ingredient. */
export type Action =
  | 'new'
  | 'edit'
  | 'history'
  | 'import'
  | 'add'
  | 'with'
  | 'cook'
  | 'random'
  | 'staples'
  | 'have'
  | 'now';
const WITH_ACTION: readonly Route[] = ['components', 'dishes'];

export const hashFor = (route: Route, param?: string, action?: Action): string => {
  if (action === 'new') return `#/${route}/new`;
  if (action === 'import') return `#/${route}/import`;
  if (action === 'add') return `#/${route}/add`;
  if (action === 'staples') return `#/${route}/staples`;
  if (action === 'have' || action === 'now') return `#/${route}/${action}`;
  if (action === 'random') return `#/${route}/random`;
  if (!param) return `#/${route}`;
  const base = `#/${route}/${encodeURIComponent(param)}`;
  return action === 'edit' || action === 'history' || action === 'with' || action === 'cook'
    ? `${base}/${action}`
    : base;
};

const segments = (hash: string): string[] =>
  hash.replace(/^#\/?/, '').split('?')[0]?.split('/') ?? [];

/** The first path segment of the hash; an unknown or empty hash is the default route. */
export const routeFromHash = (hash: string): Route => {
  const segment = segments(hash)[0];
  return ROUTES.find((route) => route === segment) ?? DEFAULT_ROUTE;
};

/** `new`, `edit` for #/components/<id>/edit, `history` for #/components/<id>/history, `add` for #/stock/add, `with` for #/cook/<id>/with. */
export const actionFromHash = (hash: string): Action | undefined => {
  if (routeFromHash(hash) === 'settings') {
    const [, second, third] = segments(hash);
    return second === 'import' && third === undefined ? 'import' : undefined;
  }
  if (routeFromHash(hash) === 'classic') {
    // #/classic/<id>/cook: the step-by-step view of one classic.
    const [, second, third] = segments(hash);
    return second && third === 'cook' ? 'cook' : undefined;
  }
  if (routeFromHash(hash) === 'cook') {
    // #/cook/<ingredientId>/with; #/cook/use-up is an old address (redirected), not an ingredient;
    // #/cook/have is "What I have", #/cook/now "Cooking now".
    const [, second, third] = segments(hash);
    const ticked = TICKED.find((word) => word === second);
    if (ticked !== undefined && third === undefined) return ticked;
    return second && second !== USE_UP && third === 'with' ? 'with' : undefined;
  }
  if (routeFromHash(hash) === 'stock') {
    // #/stock/add, #/stock/staples, #/stock/<id>/edit; the item has no history.
    const [, second, third] = segments(hash);
    if (second === 'add' && third === undefined) return 'add';
    if (second === 'staples' && third === undefined) return 'staples';
    return second && second !== 'add' && second !== 'staples' && third === 'edit'
      ? 'edit'
      : undefined;
  }
  if (!WITH_ACTION.includes(routeFromHash(hash))) return undefined;
  const [, second, third] = segments(hash);
  if (second === 'new' && third === undefined) return 'new';
  // #/dishes/random: a dish put together by chance. Like `new`, the word is not an id.
  if (second === 'random' && third === undefined && routeFromHash(hash) === 'dishes') {
    return 'random';
  }
  // #/components/<id>/cook and #/dishes/<id>/cook: an own component or dish step by step.
  if (second && third === 'cook') return 'cook';
  return second && (third === 'edit' || third === 'history') ? third : undefined;
};

/** The actions whose word stands where an id would. */
const WORDS: readonly Action[] = ['new', 'add', 'random', ...TICKED];

/** The second path segment, decoded, for routes that take one; otherwise undefined. */
export const paramFromHash = (hash: string): string | undefined => {
  if (!WITH_PARAM.includes(routeFromHash(hash))) return undefined;
  const raw = segments(hash)[1];
  const action = actionFromHash(hash);
  if (!raw || (action !== undefined && WORDS.includes(action))) return undefined;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
};

export interface RouterHost {
  location: { hash: string };
  history: { replaceState(data: null, unused: string, url: string): void };
  addEventListener(type: 'hashchange', listener: () => void): void;
}

export interface Navigation {
  route: Route;
  /** The id after the route: a ratio template, a component or a dish. */
  param?: string;
  /** Set on an editor route. */
  action?: Action;
  /** True for the route the page was opened on. */
  initial: boolean;
}

/**
 * An old address that stands for another: it may do its own work (store a choice) and gives the
 * hash to show instead, or undefined to keep the address.
 */
export type Redirect = (route: Route, param: string | undefined) => string | undefined;

/**
 * Calls `onRoute` now and on every hash change; rewrites an unknown hash to the real route, and an
 * address `redirect` replaces to its new one, both without a new history entry.
 */
export const startRouter = (
  host: RouterHost,
  onRoute: (navigation: Navigation) => void,
  redirect?: Redirect,
): void => {
  const go = (initial: boolean): void => {
    const asked = host.location.hash;
    const hash = redirect?.(routeFromHash(asked), paramFromHash(asked)) ?? asked;
    const route = routeFromHash(hash);
    const param = paramFromHash(hash);
    const action = actionFromHash(hash);
    const canonical = hashFor(route, param, action);
    if (asked !== canonical) host.history.replaceState(null, '', canonical);
    onRoute({
      route,
      ...(param === undefined ? {} : { param }),
      ...(action === undefined ? {} : { action }),
      initial,
    });
  };
  host.addEventListener('hashchange', () => go(false));
  go(true);
};
