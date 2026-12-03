// The dishes that practise a technique (docs/behaviour.md#technique-pages): derived from the steps
// of every dish, own and shipped, and narrowed by the one dish filter. The shipped lists below are
// what the data gives on 2026-12-03; a new dish or a new step that changes one makes the test
// fail until the list here and the behaviour doc are looked at. What it does not prove: the
// screens (e2e/technique-pages.mjs).
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { TECHNIQUES } from '@culina/engine';
import type { DishEntry } from '../src/browse/entry';
import { CLASSICS, FRAMES } from '../src/classics';
import { loadContent, resetContent } from '../src/classics/content';
import { reset, state } from '../src/notebook/state';
import type { ComponentRecord, DishRecord } from '../src/records';
import { practisingDishes } from '../src/techniques/dishes';
import {
  dishesPractising,
  practisingCounts,
  techniquesOfSteps,
  type PractisingDish,
} from '../src/techniques/practising';

const keys = (entries: readonly DishEntry[]): string[] => entries.map((e) => e.key);

describe('the techniques of some steps', () => {
  test('are each technique once; a plain action or a step of text names none', () => {
    const steps = [{ technique: 'sear' }, {}, { technique: 'sweat' }, { technique: 'sear' }];
    expect([...techniquesOfSteps(steps)]).toEqual(['sear', 'sweat']);
    expect(techniquesOfSteps([])).toEqual(new Set());
  });
});

describe('the dishes of a technique', () => {
  const entry = (id: string, meatFree?: boolean): DishEntry => ({
    key: `shipped:${id}`,
    origin: 'shipped',
    id,
    name: id,
    href: `#/classic/${id}`,
    ...(meatFree === undefined ? {} : { meatFree }),
    characters: [],
    complete: true,
  });
  const dishes: PractisingDish[] = [
    { entry: entry('stew', false), techniques: new Set(['sear', 'simmer']) },
    { entry: entry('soup', true), techniques: new Set(['simmer']) },
    { entry: entry('steak', false), techniques: new Set(['sear']) },
    { entry: entry('mash'), techniques: new Set(['boil']) },
  ];

  test('keep the order of the dishes and leave out those that do not name it', () => {
    expect(keys(dishesPractising('simmer', dishes, {}))).toEqual(['shipped:stew', 'shipped:soup']);
    expect(keys(dishesPractising('sear', dishes, {}))).toEqual(['shipped:stew', 'shipped:steak']);
  });

  test('respect the filter: without meat and fish keeps only what is known to be without', () => {
    expect(keys(dishesPractising('simmer', dishes, { meatFree: true }))).toEqual(['shipped:soup']);
    expect(dishesPractising('sear', dishes, { meatFree: true })).toEqual([]);
    // A dish whose meat is not known is not kept either.
    expect(dishesPractising('boil', dishes, { meatFree: true })).toEqual([]);
  });

  test('respect "Without shopping": only the dishes the staples allow', () => {
    const staples = new Set(['shipped:steak']);
    expect(keys(dishesPractising('sear', dishes, { noShopping: true }, staples))).toEqual([
      'shipped:steak',
    ]);
    expect(dishesPractising('sear', dishes, { noShopping: true })).toEqual([]);
  });

  test('count the same dishes under the same filter', () => {
    expect([...practisingCounts(dishes, {})]).toEqual([
      ['sear', 2],
      ['simmer', 2],
      ['boil', 1],
    ]);
    expect([...practisingCounts(dishes, { meatFree: true })]).toEqual([['simmer', 1]]);
  });

  test('a technique that no dish names has none', () => {
    expect(dishesPractising('rest-meat', dishes, {})).toEqual([]);
  });
});

describe('the shipped dishes', () => {
  beforeEach(async () => {
    reset();
    resetContent();
    await loadContent(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            format: 'culina-classics',
            formatVersion: 1,
            classics: [...CLASSICS, ...FRAMES],
            techniques: TECHNIQUES,
          }),
      }),
    );
  });
  afterEach(() => {
    reset();
    resetContent();
  });

  const practising = (id: string, filter = {}): string[] =>
    keys(dishesPractising(id, practisingDishes(), filter));

  test('shaping dumplings is practised by the three potato dumplings', () => {
    expect(practising('shape-dumplings')).toEqual([
      'shipped:kartoffelkloesse',
      'shipped:kartoffelnudeln',
      'shipped:gnocchi-di-patate',
    ]);
  });

  test('searing is practised by five dishes, a frame among them, all with meat: "Without meat and fish" leaves none', () => {
    expect(practising('sear')).toEqual([
      'shipped:sauerbraten',
      'shipped:pollo-alla-contadina',
      'shipped:stracotto-di-vitella',
      'shipped:hamburger-patties',
      'shipped:burger-plate',
    ]);
    expect(practising('sear', { meatFree: true })).toEqual([]);
  });

  test('baking is practised by nine dishes, seven of them without meat and fish', () => {
    expect(practising('bake')).toHaveLength(9);
    expect(practising('bake', { meatFree: true })).toEqual([
      'shipped:napfkuchen',
      'shipped:flan-clasico',
      'shipped:gratin-dauphinois',
      'shipped:pommes-au-beurre',
      'shipped:souffle-parmesan',
      'shipped:torta-mantovana',
      'shipped:macaroni-and-cheese',
    ]);
  });

  test('four techniques are practised by no dish yet: the page says so', () => {
    const counts = practisingCounts(practisingDishes(), {});
    expect(TECHNIQUES.filter((t) => !counts.has(t.id)).map((t) => t.id)).toEqual([
      'brine',
      'deep-fry',
      'rest-meat',
      'warm-emulsion',
    ]);
    expect(practising('rest-meat')).toEqual([]);
  });

  test('a dish of the notebook counts through the steps of its components and its own', () => {
    const ing = (id: string) => ({ kind: 'ingredient' as const, id });
    const patty: ComponentRecord = {
      id: 'u-patty',
      name: 'Patties',
      lines: [{ key: 'l1', ref: ing('beef'), amount: { value: 500, unit: 'g' } }],
      steps: [{ technique: 'pan-fry', uses: ['l1'] }],
      version: { family: 'u-patty', date: '2026-12-03' },
    };
    const plate: DishRecord = {
      id: 'u-plate',
      name: 'Patties',
      portions: 2,
      slots: [
        {
          key: 's1',
          role: 'main',
          ref: { kind: 'component', id: 'u-patty' },
          amount: { value: 150, unit: 'g' },
        },
      ],
      steps: [{ technique: 'rest-meat' }],
      version: { family: 'u-plate', date: '2026-12-03' },
    };
    state.ingredients = [{ id: 'beef', name: 'Beef' }];
    state.components = [patty];
    state.dishes = [plate];
    expect(practising('pan-fry')[0]).toBe('own:u-plate');
    expect(practising('rest-meat')).toEqual(['own:u-plate']);
    expect(practising('rest-meat', { meatFree: true })).toEqual([]);
  });
});
