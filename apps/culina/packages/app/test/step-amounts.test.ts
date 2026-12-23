// The steps of the shipped dishes name no amount of their own: the ingredient list follows the
// portions and a step's text does not (issue 225: 450 ml of water in the rice's step, 225 ml in
// the list). What this does not prove: a word the check does not know as a number or a measure
// ("a ladle", "a glass") passes, and that a share or an amount per person is the right one is
// checked here for the burgers only; the others were worked out by hand from the recipe's lines.
import { TECHNIQUES } from '@culina/engine';
import type { Classic, Lang } from '@culina/engine';
import { describe, expect, test } from 'vitest';
import { fixedAmounts, MARKED_AMOUNTS, stepAmountProblems } from '../step-amounts.mjs';
import { CLASSICS, FRAMES, PACK, classicById } from '../src/classics';
import { cookView } from '../src/classics/cook-view';
import { must } from './must';

const SHIPPED: readonly Classic[] = [...CLASSICS, ...FRAMES, ...PACK];
const PORTIONS = [1, 2, 3, 6];
const LANGS: readonly Lang[] = ['en', 'de'];

/** The steps as the web and the native app show them; both read `cookView`. */
const shown = (classic: Classic, portions: number, lang: Lang) => {
  const view = cookView(classic, portions, lang, (id) => id, TECHNIQUES, new Set());
  if (!view.ok) throw new Error(`${classic.id}: ${view.code}`);
  return view.steps;
};

describe('no step of a shipped dish fixes an amount', () => {
  test('in every recipe, frame and pack dish, English and German, except the marked ones', () => {
    expect(
      SHIPPED.flatMap((dish) =>
        stepAmountProblems(dish).map((problem) => `${dish.id}: ${problem}`),
      ),
    ).toEqual([]);
  });

  test('as shown at 1, 2, 3 and 6 portions', () => {
    const marked = new Set(Object.values(MARKED_AMOUNTS).flatMap((m) => [...m.en, ...m.de]));
    for (const dish of SHIPPED) {
      for (const lang of LANGS) {
        for (const portions of PORTIONS) {
          const found = shown(dish, portions, lang).flatMap((step) => fixedAmounts(step.text));
          expect(
            found.filter((amount) => !marked.has(amount)),
            `${dish.id} ${lang} ${portions}`,
          ).toEqual([]);
        }
      }
    }
  });

  test('every mark names a step that exists, with a reason', () => {
    const steps = new Set(
      SHIPPED.flatMap((dish) =>
        (dish.components ?? []).flatMap((c) => (c.steps ?? []).map((_, i) => `${c.id}/${i}`)),
      ),
    );
    for (const [at, { reason }] of Object.entries(MARKED_AMOUNTS)) {
      expect(steps.has(at), at).toBe(true);
      expect(reason.trim(), at).not.toBe('');
    }
  });

  test('the amount per person in the burgers is the beef of the list over the persons', () => {
    const burgers = must(classicById('hamburger-patties'));
    const beef = must(must(burgers.components?.[0]).lines.find((l) => l.key === 'beef'));
    const perPerson = must(beef.amount?.value) / burgers.persons.value;
    expect(must(shown(burgers, 3, 'en')[0]).text).toContain(`${perPerson} g per person`);
    expect(must(shown(burgers, 3, 'de')[0]).text).toContain(`${perPerson} g pro Person`);
  });
});

describe('what the check finds in a text', () => {
  test.each([
    ['Put the rice and the 450 ml of water into a pot.', ['450 ml']],
    ['Divide the beef into 4 portions of 150 g.', ['4 portions', '150 g']],
    ['Add 2 more tablespoons of oil.', ['2 more tablespoons']],
    ['Beat the eggs with a quarter teaspoon of the salt.', ['quarter teaspoon']],
    ['Reduce a litre of cream by a quarter.', ['a litre']],
    ['Squeeze the juice of half a lemon over it.', ['half a lemon']],
    ['Whisk the ten egg whites.', ['ten egg']],
    ['Einen Esslöffel des Öls erhitzen.', ['Einen Esslöffel']],
    ['1,5 Deziliter kaltes Wasser zugeben.', ['1,5 Deziliter']],
    ['Den Saft einer halben Zitrone zugeben.', ['einer halben Zitrone']],
    ['Die sechs Eigelb zugeben.', ['sechs Eigelb']],
  ])('refuses %s', (text, found) => {
    expect(fixedAmounts(text)).toEqual(found);
  });

  test.each([
    'Simmer for 10 to 12 minutes at 180 °C, then for half an hour.',
    'Cut it into cubes of 1.5 cm and stir two or three times.',
    'Stir in two thirds of the oil and half of the salt.',
    'Shape portions, one of 150 g per person.',
    'Pour in about 60 ml of batter for each pancake.',
    'Lift it out with a slotted spoon.',
    'Zwei- oder dreimal rühren, dann drei Viertelstunden backen.',
    'Den größten Teil des Wassers und zwei Drittel des Öls zugeben.',
    'Für jeden Pancake etwa 60 ml Teig hineingießen.',
    'Salzwasser mit 1 Teelöffel Salz pro Liter aufkochen.',
  ])('lets through %s', (text) => {
    expect(fixedAmounts(text)).toEqual([]);
  });
});
