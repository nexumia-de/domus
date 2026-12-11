import { expect, test } from 'vitest';
import {
  actionFromHash,
  hashFor,
  isDishScreen,
  NAV_ENTRIES,
  NAV_ROUTE,
  navEntryFor,
  paramFromHash,
  routeFromHash,
  ROUTES,
  USE_UP,
} from '../src/router';

test('the cook routes: Cook, the old use-up address and one ingredient', () => {
  expect(hashFor('cook')).toBe('#/cook');
  expect(hashFor('cook', USE_UP)).toBe('#/cook/use-up');
  expect(hashFor('cook', 'leek', 'with')).toBe('#/cook/leek/with');
  expect(routeFromHash('#/cook/leek/with')).toBe('cook');
  expect(paramFromHash('#/cook/leek/with')).toBe('leek');
  expect(actionFromHash('#/cook/leek/with')).toBe('with');
  expect(paramFromHash('#/cook/use-up')).toBe(USE_UP);
  expect(actionFromHash('#/cook/use-up')).toBeUndefined();
  expect(actionFromHash('#/cook')).toBeUndefined();
  expect(actionFromHash('#/cook/use-up/with')).toBeUndefined();
});

test('"Cooking now" is #/cook/now: an action of Cook, no ingredient', () => {
  expect(hashFor('cook', undefined, 'now')).toBe('#/cook/now');
  expect(routeFromHash('#/cook/now')).toBe('cook');
  expect(actionFromHash('#/cook/now')).toBe('now');
  expect(paramFromHash('#/cook/now')).toBeUndefined();
  expect(navEntryFor('cook')).toBe('cook');
  // An ingredient's own finder is still told from it.
  expect(actionFromHash('#/cook/now/with')).toBe('with');
  expect(paramFromHash('#/cook/now/with')).toBe('now');
});

test('an ingredient id with a space or slash survives the round trip', () => {
  const hash = hashFor('cook', 'a b/c', 'with');
  expect(paramFromHash(hash)).toBe('a b/c');
  expect(actionFromHash(hash)).toBe('with');
});

test('the navigation has three destinations; every route is shown under one, Settings under none', () => {
  expect(NAV_ENTRIES).toEqual(['cook', 'notebook', 'ratios']);
  for (const route of ROUTES) {
    const entry = navEntryFor(route);
    if (route === 'settings') expect(entry).toBeUndefined();
    else expect(NAV_ENTRIES).toContain(entry);
  }
  // Cook holds the one list, the finder from one ingredient and the stock; the Notebook the
  // components, its lists, the variety view and the old address of the classics.
  for (const route of ['cook', 'stock'] as const) expect(navEntryFor(route)).toBe('cook');
  for (const route of ['components', 'dishes', 'variety', 'classics'] as const)
    expect(navEntryFor(route)).toBe('notebook');
  expect(navEntryFor('ratios')).toBe('ratios');
});

test('every entry opens a route, and the old routes still parse', () => {
  expect(Object.keys(NAV_ROUTE).sort()).toEqual([...NAV_ENTRIES].sort());
  expect(hashFor(NAV_ROUTE.notebook)).toBe('#/components');
  expect(hashFor(NAV_ROUTE.cook)).toBe('#/cook');
  for (const hash of ['#/components', '#/dishes', '#/classics', '#/cook', '#/stock', '#/settings'])
    expect(hashFor(routeFromHash(hash))).toBe(hash);
});

test('a dish screen stands under the destination it was opened from', () => {
  expect(isDishScreen('classic', 'tacos')).toBe(true);
  expect(isDishScreen('dishes', 'mine')).toBe(true);
  for (const [route, param] of [
    ['classic', undefined],
    ['dishes', undefined],
    ['components', 'sauce'],
    ['cook', 'leek'],
  ] as const)
    expect(isDishScreen(route, param)).toBe(false);
  for (const route of ['classic', 'dishes'] as const) {
    expect(navEntryFor(route, 'x', 'cook')).toBe('cook');
    expect(navEntryFor(route, 'x', 'notebook')).toBe('notebook');
    expect(navEntryFor(route, 'x', 'ratios')).toBe('ratios');
  }
  // Opened by address: the destination whose list the back link leads to.
  expect(navEntryFor('classic', 'tacos')).toBe('cook');
  expect(navEntryFor('dishes', 'mine')).toBe('notebook');
  // What is no dish screen ignores where it was opened from.
  expect(navEntryFor('dishes', undefined, 'cook')).toBe('notebook');
  expect(navEntryFor('classic', undefined, 'cook')).toBe('notebook');
  expect(navEntryFor('components', 'sauce', 'cook')).toBe('notebook');
  expect(navEntryFor('cook', undefined, 'notebook')).toBe('cook');
});
