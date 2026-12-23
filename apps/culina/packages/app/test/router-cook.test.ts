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

test('"What I have" is #/cook/have: an action of Cook, no ingredient', () => {
  expect(hashFor('cook', undefined, 'have')).toBe('#/cook/have');
  expect(routeFromHash('#/cook/have')).toBe('cook');
  expect(actionFromHash('#/cook/have')).toBe('have');
  expect(paramFromHash('#/cook/have')).toBeUndefined();
  expect(actionFromHash('#/cook/have/with')).toBe('with');
});

test('"Cooking now" is #/cook/now: an action of Cook, no ingredient', () => {
  expect(hashFor('cook', undefined, 'now')).toBe('#/cook/now');
  expect(routeFromHash('#/cook/now')).toBe('cook');
  expect(actionFromHash('#/cook/now')).toBe('now');
  expect(paramFromHash('#/cook/now')).toBeUndefined();
  expect(navEntryFor('cook')).toBe('today');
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
  expect(NAV_ENTRIES).toEqual(['today', 'dishes', 'mine']);
  for (const route of ROUTES) {
    const entry = navEntryFor(route);
    if (route === 'settings') expect(entry).toBeUndefined();
    else expect(NAV_ENTRIES).toContain(entry);
  }
  // Today holds the ideas and the finder from one ingredient; Dishes the one list and the old
  // address of the classics; Mine the notebook's lists, the variety view, techniques, stock, ratios.
  expect(navEntryFor('cook')).toBe('today');
  for (const route of ['browse', 'classics'] as const) expect(navEntryFor(route)).toBe('dishes');
  for (const route of ['components', 'dishes', 'variety', 'stock', 'techniques', 'ratios'] as const)
    expect(navEntryFor(route)).toBe('mine');
});

test('every entry opens a route, and the old routes still parse', () => {
  expect(Object.keys(NAV_ROUTE).sort()).toEqual([...NAV_ENTRIES].sort());
  expect(hashFor(NAV_ROUTE.mine)).toBe('#/components');
  expect(hashFor(NAV_ROUTE.today)).toBe('#/cook');
  expect(hashFor(NAV_ROUTE.dishes)).toBe('#/browse');
  for (const hash of [
    '#/components',
    '#/dishes',
    '#/classics',
    '#/cook',
    '#/browse',
    '#/stock',
    '#/settings',
  ])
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
    expect(navEntryFor(route, 'x', 'today')).toBe('today');
    expect(navEntryFor(route, 'x', 'dishes')).toBe('dishes');
    expect(navEntryFor(route, 'x', 'mine')).toBe('mine');
  }
  // Opened by address: the destination whose list the back link leads to.
  expect(navEntryFor('classic', 'tacos')).toBe('dishes');
  expect(navEntryFor('dishes', 'mine')).toBe('mine');
  // What is no dish screen ignores where it was opened from.
  expect(navEntryFor('dishes', undefined, 'today')).toBe('mine');
  expect(navEntryFor('classic', undefined, 'today')).toBe('mine');
  expect(navEntryFor('components', 'sauce', 'today')).toBe('mine');
  expect(navEntryFor('cook', undefined, 'mine')).toBe('today');
});
