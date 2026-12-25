// "What it can become" reads the ingredients once, not again in every step (issue 298): as often in
// steps of one dish as in one step of all, on the fictional example classics. Which dishes come is
// in ./pan-dishes.test.ts; how long it takes in GJS is in docs/native-linux.md, not tested.
import { expect, test } from 'vitest';
import { finished, panDishesSteps } from '../src/dishes/pan-dishes';
import type { IngredientRecord } from '../src/records';
import { EXAMPLE_CLASSICS } from './classics-fixture';

/** How often one ingredient of the catalogue is read for steps of `step` dishes. */
const reads = (step: number): number => {
  let count = 0;
  const butter = {
    get id() {
      count += 1;
      return 'fdc-173410';
    },
    name: 'Butter, salted',
  } as IngredientRecord;
  finished(
    panDishesSteps(
      {
        source: { ingredients: [], components: [], dishes: [], stock: [] },
        pan: ['fdc-173410'],
        staples: [],
        today: '2026-12-25',
        shipped: {
          classics: EXAMPLE_CLASSICS,
          catalogue: new Map([['fdc-173410', butter]]),
          lang: 'en',
        },
        frames: [],
        entries: new Map(),
        meatFree: false,
      },
      5,
      step,
    ),
  );
  return count;
};

test('the ingredients are read as often in many steps as in one', () => {
  expect(EXAMPLE_CLASSICS.length).toBeGreaterThan(1);
  expect(reads(1)).toBe(reads(Infinity));
  expect(reads(1)).toBeGreaterThan(0);
});
