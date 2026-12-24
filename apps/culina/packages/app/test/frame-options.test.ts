// A frame slot that is a role with a ratio and a choice of catalogue ingredients (`options`,
// docs/classic-format.md, A frame): the derived amounts for 2 and 4 persons, the build's refusals,
// the control that a frame of recipes only builds as before (byte for byte, by a hash of the file
// as the build before this change made it), Keep, and the judgement "without meat and fish" of
// every option. The shipped grain salad and catalogue; small invented frames for the rules. Not
// proved: that the amounts taste right (nobody cooked it), a browser (e2e/grain-salad.mjs).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import {
  TECHNIQUES,
  chooseAlternative,
  slotAlternatives,
  withoutAlternatives,
} from '@culina/engine';
import type { Classic } from '@culina/engine';
import { composeFrame, composeFrames, slotGrams } from '../compose-frames.mjs';
import type { FrameFile } from '../compose-frames.mjs';
import { frameContent } from '../make-classics.mjs';
import { belowOf } from '../src/characters/classes';
import { meatFreeWithOptions } from '../src/characters/frame-options';
import { CLASSICS, FRAMES } from '../src/classics/index';
import { displayName } from '../src/shared/names';
import { must } from './must';
import type { IngredientRecord } from '../src/records';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const records = (read('../data/ingredient-catalogue.json') as { ingredients: IngredientRecord[] })
  .ingredients;
const catalogue = new Map(records.map((r) => [r.id, r]));
const lookup = (id: string): IngredientRecord | undefined => catalogue.get(id);
const below = belowOf(records);
const recipes = new Map(CLASSICS.map((c) => [c.id, c]));
const techniques = new Set(TECHNIQUES.map((t) => t.id));
const grainSalad = read('../data/frames/grain-salad.json') as FrameFile;
const BARLEY = 'fdc-170284';
const BULGUR = 'fdc-170688';
const CUCUMBER = 'fdc-169225';
const TOMATOES = 'fdc-170457';
const CHICKEN = 'fdc-group-chicken';
const SALMON = 'fdc-173686';

const build = (frame: FrameFile): Classic => {
  const result = composeFrame(frame, recipes, catalogue, techniques);
  if (!result.ok) throw new Error(result.problems.join('; '));
  return result.classic as Classic;
};
const problemsOf = (frame: FrameFile): string[] => {
  const result = composeFrame(frame, recipes, catalogue, techniques);
  return result.ok ? [] : result.problems;
};
/** The grams of every option component, by component id. */
const gramsOf = (classic: Classic): Record<string, number> =>
  Object.fromEntries(
    (classic.components ?? []).flatMap((c) =>
      c.from === undefined ? [[c.id, c.lines[0]?.amount?.value ?? NaN]] : [],
    ),
  );
// Other slots than the salad's: its combinations name its roles, so they are left out.
const withSlots = (slots: FrameFile['slots'], rest: Partial<FrameFile> = {}): FrameFile => ({
  ...grainSalad,
  combinations: undefined,
  slots,
  ...rest,
});

describe('the amounts of a slot are derived from its parts, the mass per person and the persons', () => {
  test.each([
    // The grain salad's shares (3 : 7 : 0.5 of 210 g per person) for 4, 2 and 1 persons.
    [3, 10.5, 210, 4, 240],
    [7, 10.5, 210, 4, 560],
    [0.5, 10.5, 210, 4, 40],
    [3, 10.5, 210, 2, 120],
    [7, 10.5, 210, 2, 280],
    [0.5, 10.5, 210, 2, 20],
    [0.5, 10.5, 210, 1, 10],
    // Not round: three significant digits, as a scaled recipe's amounts are.
    [1, 3, 100, 1, 33.3],
    [2, 3, 100, 1, 66.7],
  ])(
    '%d of %d parts of %d g for %d persons is %d g',
    (parts, total, gramsPerPerson, persons, g) => {
      expect(slotGrams(parts, total, gramsPerPerson, persons)).toBe(g);
    },
  );

  test('the grain salad for 4 persons: the grain, the vegetables and the herbs by their parts, the salt per person', () => {
    const salad = build(grainSalad);
    expect(salad.persons).toEqual({ value: 4, basis: 'stated' });
    const grams = gramsOf(salad);
    // Every option of a slot takes the slot's grams.
    for (const [id, g] of Object.entries(grams)) {
      const slot = id.startsWith('starch-')
        ? 240
        : id.startsWith('vegetable-')
          ? 560
          : id.startsWith('herb-')
            ? 40
            : 4;
      expect([id, g]).toEqual([id, slot]);
    }
    expect(Object.keys(grams)).toHaveLength(4 + 6 + 4 + 1);
  });

  test('the grain salad for 2 persons: half of it, from the same file', () => {
    const salad = build({ ...grainSalad, persons: 2 });
    expect(salad.persons.value).toBe(2);
    expect(gramsOf(salad)).toMatchObject({
      [`starch-${BARLEY}`]: 120,
      [`starch-${BULGUR}`]: 120,
      [`vegetable-${CUCUMBER}`]: 280,
      [`vegetable-${TOMATOES}`]: 280,
      'herb-fdc-170416': 20,
      'salt-fdc-173468': 2,
    });
  });

  test('a share counts only the slots that have parts: a seasoning and a recipe do not', () => {
    const only = build(
      withSlots(
        [
          { role: 'starch', options: [BARLEY], parts: 1 },
          { role: 'vegetable', options: [CUCUMBER], parts: 1 },
          { role: 'salt', options: ['fdc-173468'], perPerson: { value: 3, unit: 'g' } },
          { role: 'sauce', parts: ['vinaigrette-moutarde'] },
        ],
        { gramsPerPerson: 200 },
      ),
    );
    expect(gramsOf(only)).toEqual({
      [`starch-${BARLEY}`]: 400,
      [`vegetable-${CUCUMBER}`]: 400,
      'salt-fdc-173468': 12,
    });
  });

  test('the shipped grain salad: the first option fills each slot, the others are its alternatives, the dish is complete', () => {
    const salad = must(FRAMES.find((f) => f.id === 'grain-salad'));
    expect(salad).toEqual(build(grainSalad));
    expect(salad.slots.map((s) => [s.role, s.ref?.id])).toEqual([
      ['starch', `starch-${BARLEY}`],
      ['vegetable', `vegetable-${CUCUMBER}`],
      ['herb', 'herb-fdc-170416'],
      ['sauce', 'vinaigrette'],
      ['salt', 'salt-fdc-173468'],
    ]);
    const starch = must(salad.slots[0]);
    expect(slotAlternatives(salad, starch).map((c) => c.lines[0]?.ref?.id)).toEqual([
      BULGUR,
      'fdc-169699',
      'fdc-169702',
    ]);
    // Control: a slot with one option has no alternative.
    expect(slotAlternatives(salad, must(salad.slots[4]))).toEqual([]);
    // The dish as it is cooked has one option per slot and the vinaigrette.
    expect(withoutAlternatives(salad).components?.map((c) => c.id)).toEqual([
      `starch-${BARLEY}`,
      `vegetable-${CUCUMBER}`,
      'herb-fdc-170416',
      'vinaigrette',
      'salt-fdc-173468',
    ]);
  });

  test('each option is named as the app names its ingredient (`displayName`), in both languages', () => {
    const options = (build(grainSalad).components ?? []).filter((c) => c.from === undefined);
    expect(options).toHaveLength(15);
    for (const c of options) {
      const record = must(lookup(must(c.lines[0]?.ref).id));
      expect(c.name, c.id).toEqual({
        en: displayName(record, 'en'),
        de: displayName(record, 'de'),
      });
    }
  });

  test('a choice puts the other ingredient and its amount into the slot', () => {
    const salad = build(grainSalad);
    const chosen = withoutAlternatives(chooseAlternative(salad, 0, `starch-${BULGUR}`));
    // The flag still follows the recipe parts only; the options are judged by the app.
    expect(chosen.vegetarian).toBe(salad.vegetarian);
    expect(chosen.components?.[0]?.lines).toEqual([
      { key: 'starch', ref: { kind: 'ingredient', id: BULGUR }, amount: { value: 240, unit: 'g' } },
    ]);
  });
});

describe('the build refuses what it cannot derive, each with its reason', () => {
  const slot = (extra: object): FrameFile['slots'] => [
    { role: 'starch', options: [BARLEY], parts: 1, ...extra },
  ];

  test('an unknown option id', () => {
    expect(problemsOf(withSlots(slot({ options: [BARLEY, 'fdc-nope'] })))).toEqual([
      'slots[0]: unknown option fdc-nope',
    ]);
  });

  test('a slot with both options and recipe parts', () => {
    expect(problemsOf(withSlots(slot({ parts: ['vinaigrette-moutarde'] })))).toEqual([
      'slots[0]: has options and recipe parts',
    ]);
  });

  test('a slot with options and a plain ingredient or amount, which the build would drop', () => {
    expect(problemsOf(withSlots(slot({ ingredient: CUCUMBER })))).toEqual([
      'slots[0]: has options and an ingredient or amount',
    ]);
    expect(problemsOf(withSlots(slot({ amount: { value: 100, unit: 'g' } })))).toEqual([
      'slots[0]: has options and an ingredient or amount',
    ]);
  });

  test.each([[0], [-1], [Number.NaN], ['2'], [null]])(
    'parts that are not positive: %s',
    (parts) => {
      expect(problemsOf(withSlots(slot({ parts })))).toContain(
        'slots[0]: parts is not a positive number',
      );
    },
  );

  test('a slot with options and neither parts nor perPerson, or both', () => {
    expect(problemsOf(withSlots([{ role: 'starch', options: [BARLEY] }]))).toEqual([
      'slots[0]: has options but neither parts nor perPerson',
    ]);
    expect(problemsOf(withSlots(slot({ perPerson: { value: 1, unit: 'g' } })))).toEqual([
      'slots[0]: has parts and perPerson',
    ]);
  });

  test('an empty or repeated list of options, a seasoning without an amount', () => {
    expect(problemsOf(withSlots(slot({ options: [] })))).toEqual([
      'slots[0]: options is not a list of at least one ingredient',
    ]);
    expect(problemsOf(withSlots(slot({ options: [BARLEY, BARLEY] })))).toEqual([
      `slots[0]: option ${BARLEY} is named twice`,
    ]);
    expect(
      problemsOf(
        withSlots([{ role: 'salt', options: ['fdc-173468'], perPerson: { value: 0, unit: 'g' } }]),
      ),
    ).toEqual(['slots[0]: perPerson is not an amount above zero with a unit']);
  });

  test('parts without a mass per person', () => {
    const without: FrameFile = { ...grainSalad };
    delete without.gramsPerPerson;
    expect(problemsOf(without)).toEqual(['gramsPerPerson is not a positive number']);
    expect(problemsOf({ ...grainSalad, gramsPerPerson: -210 })).toEqual([
      'gramsPerPerson is not a positive number',
    ]);
  });

  test('composeFrames names the frame and throws with every reason', () => {
    expect(() =>
      composeFrames(
        [withSlots([...slot({ options: ['a'] }), ...slot({ role: 'vegetable', parts: 0 })])],
        CLASSICS,
        catalogue,
      ),
    ).toThrow(
      'frames: grain-salad: slots[0]: unknown option a; grain-salad: slots[1]: parts is not a positive number',
    );
  });
});

describe('a frame of recipe parts only builds as before', () => {
  // sha256 over JSON.stringify of each base, first 16 hex digits, made with the build of
  // 2026-12-03 (before this change) from the same recipes and frame files. Since issue 71 the
  // texts around the slots (`framework`) are added; everything else stays these bytes.
  // Taken again on 2026-12-23 (issue 225), when step texts and line notes of the recipes changed
  // and the build did not: without those texts the frames were the same bytes as before. Once more
  // the same day for the notes beside the ingredients (issue 233), with the same control, and for
  // the names of foods in the steps (issue 258): apart from texts and notes the recipes are the same.
  // The burger's and the kofte's on 2026-12-24, for the note beside the ground beef (issue 251).
  const BEFORE: Record<string, string> = {
    'burger-plate': 'caeb1700e02c64f7',
    burrito: '9e1a73115ea2e194',
    'chana-masala-plate': '17c1fcf77831b409',
    'fried-egg-rice-plate': 'a56c0015ae6bb8d0',
    'kofte-plate': 'c85d66161ab3afcb',
    'miso-ramen': '2634ca7347462e29',
    'pizza-margherita': 'd4a5852c1d42dcf3',
    'rice-bowl': '313dbf74f17605d0',
    risotto: '51cdff0400c5c7ce',
    'souvlaki-plate': 'aff585fa0dce7815',
    'suppe-mit-einlage': '0164f05de0e130b5',
    tacos: '413294b0b3d5f8c8',
    teishoku: '81f869393c455bbf',
  };

  test('the thirteen frames of 2026-12-03 are the same bytes', () => {
    const hashes = Object.fromEntries(
      (frameContent() as { id: string; framework?: unknown }[])
        .filter((f) => f.id !== 'grain-salad')
        .map((base) => {
          const f = { ...base };
          delete f.framework;
          return [f.id, createHash('sha256').update(JSON.stringify(f)).digest('hex').slice(0, 16)];
        }),
    );
    expect(hashes).toEqual(BEFORE);
  });
});

describe('without meat and fish judges every option as the filter judges an ingredient', () => {
  const salad = build(grainSalad);
  // What the lists judge is the frame as it is cooked, without the alternatives.
  const judged = (frame: Classic): boolean | undefined =>
    meatFreeWithOptions(withoutAlternatives(frame), lookup, below);

  test('the grain salad as shipped, and with every option chosen in turn, is without meat and fish', () => {
    expect(judged(salad)).toBe(true);
    salad.slots.forEach((s, slotIndex) => {
      for (const option of slotAlternatives(salad, s)) {
        const chosen = chooseAlternative(salad, slotIndex, option.id);
        expect(judged(chosen), option.id).toBe(true);
      }
    });
  });

  test.each([
    [CHICKEN, false],
    [SALMON, false],
    [CUCUMBER, true],
  ])(
    'the vegetable slot with %s among its options: without meat and fish is %s once chosen',
    (id, free) => {
      const frame = build(
        withSlots([
          { role: 'starch', options: [BARLEY], parts: 3 },
          {
            role: 'vegetable',
            options: [CUCUMBER, id].filter((x, i, a) => a.indexOf(x) === i),
            parts: 10,
          },
        ]),
      );
      expect(judged(frame)).toBe(true);
      const slotIndex = 1;
      const chosen =
        id === CUCUMBER ? frame : chooseAlternative(frame, slotIndex, `vegetable-${id}`);
      expect(judged(chosen)).toBe(free);
    },
  );

  // The dish page of the Linux app, Cook's candidates and "What it can become" read the base's own
  // flag, which the engine keeps from the recipe parts only (`chooseAlternative`). This pins that the
  // flag says what the filter says for every shipped frame, as shipped and with each option chosen;
  // a frame with an option of meat or fish fails here, and the flag must then learn the options.
  test('every shipped frame: its flag says what the filter says, as shipped and with each option chosen', () => {
    for (const f of FRAMES) {
      const fillings = [
        f,
        ...f.slots.flatMap((s, slotIndex) =>
          slotAlternatives(f, s).map((c) => chooseAlternative(f, slotIndex, c.id)),
        ),
      ];
      for (const filled of fillings) {
        const shown = withoutAlternatives(filled);
        expect(shown.vegetarian, f.id).toBe(meatFreeWithOptions(shown, lookup, below) === true);
      }
    }
  });

  test('a recipe part that is not meat-free keeps the frame out; a dish that is no frame keeps its flag', () => {
    expect(meatFreeWithOptions({ ...salad, vegetarian: false }, lookup, below)).toBe(false);
    const tacos = must(FRAMES.find((f) => f.id === 'tacos'));
    expect(meatFreeWithOptions(tacos, lookup, below)).toBe(tacos.vegetarian);
    const recipe = must(CLASSICS.find((c) => c.vegetarian));
    expect(meatFreeWithOptions(recipe, lookup, below)).toBe(true);
  });

  test('an ingredient the catalogue does not know cannot be judged: not "without meat and fish"', () => {
    expect(
      meatFreeWithOptions(
        salad,
        () => undefined,
        () => [],
      ),
    ).toBeUndefined();
  });
});
