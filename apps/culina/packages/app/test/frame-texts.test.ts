// What a framework says (docs/classic-format.md, What a frame says; issue 71): the build carries
// why, taste and adjust, combinations and questions into the base by slot index and component id,
// and refuses a combination naming a filling its slot lacks, a technique that does not exist and a
// question without a source or judgement mark, each with its reason. Every shipped frame has the
// texts and they meet the schema; the views of src/classics/framework-view.ts (the step "Taste and
// adjust" with the lines that bring a lever, by the taste-effect table). On the shipped grain salad
// and tacos and small changes of them. Not proved: that the texts are good cooking (nobody cooked
// any frame) and a browser (e2e/frame-texts.mjs).
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { TASTE_EFFECTS, TECHNIQUES } from '@culina/engine';
import type { Classic } from '@culina/engine';
import { composeFrame } from '../compose-frames.mjs';
import type { FrameFile } from '../compose-frames.mjs';
import { LEVERS, MAX_QUESTIONS } from '../frame-texts.mjs';
import { asChosen, chooseFilling, fillingChoices, resetChoices } from '../src/classics/choices';
import { chooseCombination, combinationChoices } from '../src/classics/combinations';
import {
  combinationFilling,
  combinationViews,
  questionViews,
  tasteStep,
  whyViews,
} from '../src/classics/framework-view';
import { dishView } from '../src/classics/dish-view';
import { CLASSICS, FRAMES } from '../src/classics/index';
import type { IngredientRecord } from '../src/records';
import { TASTE_EFFECTS_TABLE } from '../src/taste/table';
import { must } from './must';
import { FORBIDDEN, FORBIDDEN_DE } from './wording';

const read = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const records = (read('../data/ingredient-catalogue.json') as { ingredients: IngredientRecord[] })
  .ingredients;
const catalogue = new Map(records.map((r) => [r.id, r]));
const recipes = new Map(CLASSICS.map((c) => [c.id, c]));
const techniques = new Set(TECHNIQUES.map((t) => t.id));
const salad = read('../data/frames/grain-salad.json') as FrameFile;
const tacos = read('../data/frames/tacos.json') as FrameFile;
const BULGUR = 'fdc-170688';
const TOMATOES = 'fdc-170457';
const parentOf = (id: string): string | undefined => catalogue.get(id)?.parentId;
const nameOf = (id: string): string => catalogue.get(id)?.name ?? id;

const problemsOf = (frame: FrameFile): string[] => {
  const result = composeFrame(frame, recipes, catalogue, techniques);
  return result.ok ? [] : result.problems;
};
const build = (frame: FrameFile): Classic => {
  const result = composeFrame(frame, recipes, catalogue, techniques);
  if (!result.ok) throw new Error(result.problems.join('; '));
  return result.classic as Classic;
};
const frameOf = (id: string): Classic => must(FRAMES.find((f) => f.id === id));

describe('the build carries the texts by slot index and component id', () => {
  test('the grain salad: why per slot, taste, the combinations as components, the questions', () => {
    const base = build(salad);
    const framework = must(base.framework);
    expect(framework.why?.map((w) => w.slot)).toEqual([0, 1, 2, 3, 4]);
    expect(framework.why?.[0]).toEqual({ slot: 0, ...must(salad.slots[0]?.why) });
    expect(framework.taste).toEqual(salad.taste);
    const first = must(salad.combinations?.[0]);
    expect(framework.combinations?.[0]).toEqual({
      name: first.name,
      choose: Object.entries(first.choose).map(([role, id]) => ({
        slot: salad.slots.findIndex((s) => s.role === role),
        component: `${role}-${id}`,
      })),
    });
    // Every component a combination names is in the base: a slot's filling or its alternative.
    const ids = new Set(base.components?.map((c) => c.id));
    for (const c of framework.combinations ?? [])
      for (const pick of c.choose) expect(ids.has(pick.component), pick.component).toBe(true);
    expect(framework.questions?.every((q) => q.judgement === true)).toBe(true);
  });

  test('a recipe part is named by its recipe id in the file and by its component id in the base', () => {
    const base = build(tacos);
    const picks = must(base.framework?.combinations).flatMap((c) => c.choose);
    const ids = new Set(base.components?.map((c) => c.id));
    expect(picks.length).toBeGreaterThan(0);
    for (const pick of picks) {
      expect(ids.has(pick.component), pick.component).toBe(true);
      expect(base.components?.find((c) => c.id === pick.component)?.role).toBe(
        base.slots[pick.slot]?.role,
      );
    }
  });

  test('control: a frame without any of the texts has no `framework`', () => {
    const bare: FrameFile = {
      ...salad,
      slots: salad.slots.map((slot) => {
        const bare = { ...slot };
        delete bare.why;
        return bare;
      }),
      taste: undefined,
      combinations: undefined,
      questions: undefined,
    };
    expect(build(bare).framework).toBeUndefined();
  });

  test('the levers are the taste effects of the engine; at most four questions', () => {
    expect(LEVERS).toEqual([...TASTE_EFFECTS]);
    expect(MAX_QUESTIONS).toBe(4);
  });
});

describe('the build refuses, with every reason', () => {
  const combination = (choose: Record<string, string>) => ({
    name: { en: 'A test', de: 'Ein Test' },
    choose,
  });

  test('a combination naming an option the slot lacks', () => {
    expect(
      problemsOf({
        ...salad,
        combinations: [combination({ starch: TOMATOES }), combination({ vegetable: TOMATOES })],
      }),
    ).toEqual([`combinations[0] names ${TOMATOES}, which the slot starch lacks`]);
  });

  test('a combination naming a recipe part the slot lacks, a role no slot has, a slot without a choice', () => {
    expect(
      problemsOf({
        ...tacos,
        combinations: [
          combination({ main: 'guacamole' }),
          combination({ garnish: 'guacamole', acid: 'pico-de-gallo' }),
        ],
      }),
    ).toEqual([
      'combinations[0] names guacamole, which the slot main lacks',
      'combinations[1] names the role garnish, which no slot has',
      'combinations[1] names the slot acid, which offers no choice',
    ]);
  });

  test('one combination, four, a name missing, the same choice twice, nothing chosen', () => {
    const one = [combination({ starch: BULGUR })];
    expect(problemsOf({ ...salad, combinations: one })).toEqual([
      'combinations is not a list of two or three',
    ]);
    expect(problemsOf({ ...salad, combinations: [...one, ...one, ...one, ...one] })).toEqual([
      'combinations is not a list of two or three',
    ]);
    expect(
      problemsOf({
        ...salad,
        combinations: [
          { name: { en: 'Only English', de: '' }, choose: { starch: BULGUR } },
          combination({ starch: BULGUR }),
          combination({}),
        ],
      }),
    ).toEqual([
      'combinations[0] has no name in both languages',
      'combinations[1] chooses what another combination chooses',
      'combinations[2] chooses nothing',
    ]);
  });

  test('two combinations that fill every slot the same, one naming the shipped filling', () => {
    // The screen presses every combination whose fillings the dish shows: both would be pressed.
    const shippedVegetable = must(salad.slots[1]?.options?.[0]);
    expect(
      problemsOf({
        ...salad,
        combinations: [
          combination({ starch: BULGUR }),
          combination({ starch: BULGUR, vegetable: shippedVegetable }),
        ],
      }),
    ).toEqual(['combinations[1] chooses what another combination chooses']);
    // Control: a different vegetable is another combination.
    expect(
      problemsOf({
        ...salad,
        combinations: [
          combination({ starch: BULGUR }),
          combination({ starch: BULGUR, vegetable: TOMATOES }),
        ],
      }),
    ).toEqual([]);
  });

  test('a technique that does not exist, a why without text', () => {
    const slots = salad.slots.map((slot, i) =>
      i === 0
        ? { ...slot, why: { ...must(slot.why), technique: 'juggling' } }
        : i === 1
          ? { ...slot, why: { text: { en: 'Crunch.', de: ' ' } } }
          : slot,
    );
    expect(problemsOf({ ...salad, slots })).toEqual([
      'slots[0]: why names the technique juggling, which does not exist',
      'slots[1]: why has no text in both languages',
    ]);
  });

  test('a question without a source or judgement mark, or with both; five questions', () => {
    const q = must(salad.questions?.[0]);
    const unmarked = { ...q };
    delete unmarked.judgement;
    const source = { title: 'A book', place: 'p. 1', sentence: 'A sentence.' };
    expect(
      problemsOf({
        ...salad,
        questions: [
          unmarked,
          { ...q, source },
          { ...unmarked, source: { title: 'A book', place: ' ', sentence: '' } },
        ],
      }),
    ).toEqual([
      'questions[0] names no source and is not marked as a judgement',
      'questions[1] is marked as a judgement and names a source',
      'questions[2] names no source and is not marked as a judgement',
    ]);
    expect(problemsOf({ ...salad, questions: [q, q, q, q, q] })).toEqual([
      'questions is not a list of one to 4',
    ]);
    // Control: a question with a source and no mark is shown with it.
    expect(problemsOf({ ...salad, questions: [{ ...unmarked, source }] })).toEqual([]);
  });

  test('a lever that is no taste, a lever twice, none, five, a taste without text', () => {
    expect(
      problemsOf({
        ...salad,
        taste: { levers: ['salty', 'crunchy', 'salty'], text: { en: 'Taste.', de: '' } },
      }),
    ).toEqual([
      'taste has no text in both languages',
      'taste names the lever crunchy, which is no taste',
      'taste names a lever twice',
    ]);
    expect(problemsOf({ ...salad, taste: { levers: [], text: must(salad.taste).text } })).toEqual([
      'taste names no lever',
    ]);
    const text = must(salad.taste).text;
    expect(
      problemsOf({ ...salad, taste: { levers: ['salty', 'sour', 'fat', 'sweet', 'hot'], text } }),
    ).toEqual(['taste names more than 4 levers']);
    // Control: four are allowed.
    expect(
      problemsOf({ ...salad, taste: { levers: ['salty', 'sour', 'fat', 'sweet'], text } }),
    ).toEqual([]);
  });
});

describe('every shipped frame says why, how to taste and what cooks ask', () => {
  test('each slot has a why; each frame a taste step and questions; a frame with a choice two or three combinations', () => {
    for (const frame of FRAMES) {
      const framework = must(frame.framework);
      expect(
        framework.why?.map((w) => w.slot),
        frame.id,
      ).toEqual(frame.slots.map((_, i) => i));
      expect(framework.taste, frame.id).toBeDefined();
      expect(framework.questions?.length, frame.id).toBeGreaterThan(0);
      const hasChoice = fillingChoices(frame, 'en').length > 0;
      expect(framework.combinations !== undefined, frame.id).toBe(hasChoice);
    }
  });

  test('every text in both languages keeps the wording rule', () => {
    for (const frame of FRAMES) {
      const framework = must(frame.framework);
      const texts = [
        ...(framework.why ?? []).map((w) => w.text),
        must(framework.taste).text,
        ...(framework.combinations ?? []).map((c) => c.name),
        ...(framework.questions ?? []).flatMap((q) => [q.question, q.answer]),
      ];
      for (const text of texts) {
        expect(text.en.match(FORBIDDEN), `${frame.id}: ${text.en}`).toBeNull();
        expect(text.de.match(FORBIDDEN_DE), `${frame.id}: ${text.de}`).toBeNull();
      }
    }
  });
});

describe('the views of the dish screen', () => {
  test('why per slot names the role and the technique the app knows', () => {
    const whys = whyViews(frameOf('grain-salad'), 'de', TECHNIQUES);
    expect(whys[0]).toMatchObject({ slot: 0, role: 'starch', technique: { id: 'boil' } });
    expect(whys[0]?.text).toBe(salad.slots[0]?.why?.text.de);
  });

  test('"Taste and adjust" follows the steps and uses the lines that bring a lever', () => {
    const frame = frameOf('grain-salad');
    const cooked = asChosen(frame);
    const shown = dishView(cooked, 2, 'en', nameOf);
    if (!shown.ok) throw new Error(shown.code);
    const step = must(
      tasteStep(cooked, shown.view.components, [], 'en', TASTE_EFFECTS_TABLE, parentOf, 'Taste'),
    );
    expect(step).toMatchObject({ number: 1, component: 'Taste', note: false });
    expect(step.text).toBe(salad.taste?.text.en);
    const used = step.lines.map((l) => l.ingredient);
    // Salt (salty), the vinaigrette's vinegar (sour) and oil (fat) are levers of the salad.
    expect(used).toContain('fdc-173468');
    // Control: the barley and the cucumber bring none of salty, sour and fat by the table.
    expect(used).not.toContain('fdc-170284');
    expect(used).not.toContain('fdc-169225');
    expect(new Set(used).size).toBe(used.length);
    // Control: a dish without the texts has no such step.
    expect(
      tasteStep(must(CLASSICS[0]), [], [], 'en', TASTE_EFFECTS_TABLE, parentOf, 'Taste'),
    ).toBeUndefined();
  });

  test('the levers are the ones the taste text turns: the tacos add no fat, the pizza adds sugar', () => {
    // The step lists the lines that bring a lever; a lever the text never turns pulls in lines the
    // cook is not told to change (lard and oil in the tacos).
    const taco = frameOf('tacos');
    const cooked = asChosen(taco);
    const shown = dishView(cooked, 4, 'en', nameOf);
    if (!shown.ok) throw new Error(shown.code);
    const step = must(
      tasteStep(cooked, shown.view.components, [], 'en', TASTE_EFFECTS_TABLE, parentOf, 'Taste'),
    );
    const used = step.lines.map((l) => l.ingredient);
    expect(used).not.toContain('fdc-171401');
    // Control: the salt and the jalapeño the text adds are still there.
    expect(used).toContain('fdc-173468');
    expect(used.some((id) => nameOf(id ?? '').startsWith('Peppers, jalapeno'))).toBe(true);
    expect(taco.framework?.taste?.levers).toEqual(['salty', 'sour', 'hot']);
    expect(frameOf('pizza-margherita').framework?.taste?.levers).toEqual(['salty', 'sweet', 'fat']);
  });

  test('every combination of every frame can be chosen, and then it alone is the one shown', () => {
    resetChoices();
    let chosen = 0;
    for (const frame of FRAMES) {
      combinationChoices(frame, 'en').forEach(({ shown }, k) => {
        // False where the dish shows it already (as shipped, or the one chosen before).
        expect(chooseCombination(frame, 'en', k), frame.id).toBe(!shown || k > 0);
        const now = combinationChoices(frame, 'en').map((c) => c.shown);
        expect(now, frame.id).toEqual(now.map((_, i) => i === k));
        chosen++;
      });
      expect(chooseCombination(frame, 'en', 99), frame.id).toBe(false);
    }
    expect(chosen).toBeGreaterThan(10);
    resetChoices();
  });

  test('a combination fills each slot with a choice; a slot it does not name keeps the shipped filling', () => {
    resetChoices();
    const frame = frameOf('rice-bowl');
    const views = combinationViews(frame, 'en');
    const partial = must(views.find((v) => v.choose.size < fillingChoices(frame, 'en').length));
    for (const c of fillingChoices(frame, 'en')) {
      const shipped = must(frame.slots[c.slotIndex]?.ref).id;
      chooseFilling(frame, c.slotIndex, combinationFilling(partial, c.slotIndex, shipped));
    }
    for (const c of fillingChoices(frame, 'en')) {
      const shipped = must(frame.slots[c.slotIndex]?.ref).id;
      expect(c.current).toBe(partial.choose.get(c.slotIndex) ?? shipped);
    }
    resetChoices();
  });

  test('questions carry the mark of their basis', () => {
    expect(questionViews(frameOf('tacos'), 'de').every((q) => q.source === undefined)).toBe(true);
  });
});
