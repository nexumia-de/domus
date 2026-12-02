// Today's learning point of a dish (docs/behaviour.md#todays-learning-point): the first technique
// in step order that is not learned, the mark that "Yes, mark as learned" writes, and how many of
// the shipped dishes get a point. What it does not prove: the screens (e2e/learning-point.mjs).
import { beforeEach, describe, expect, test } from 'vitest';
import { TECHNIQUES } from '@culina/engine';
import type { Technique } from '@culina/engine';
import { asChosen } from '../src/classics/choices';
import { CLASSICS, FRAMES } from '../src/classics';
import { learningPoint, type PointStep } from '../src/classics/learning-point';
import { learnedSkills, setLearned, startNotebook } from '../src/notebook';
import { freshFactory } from './store-helpers';
import { must } from './must';

const byId = (id: string): Technique => must(TECHNIQUES.find((t) => t.id === id));
const step = (id?: string): PointStep => (id === undefined ? {} : { technique: byId(id) });
const idOf = (steps: readonly PointStep[], learned: string[] = []): string | undefined =>
  learningPoint(steps, new Set(learned))?.technique.id;

describe('the choice', () => {
  const steps = [step(), step('knife-cuts'), step('sweat'), step('knife-cuts'), step('simmer')];

  test('is the first technique in step order, with the step that uses it first', () => {
    expect(learningPoint(steps, new Set())).toEqual({ technique: byId('knife-cuts'), at: 1 });
  });

  test('skips a learned one and takes the next in step order, not the next in the list', () => {
    expect(idOf(steps, ['knife-cuts'])).toBe('sweat');
    expect(learningPoint(steps, new Set(['knife-cuts']))?.at).toBe(2);
    expect(idOf(steps, ['knife-cuts', 'sweat'])).toBe('simmer');
  });

  test('a learned technique that comes later does not change the point', () => {
    expect(idOf(steps, ['simmer'])).toBe('knife-cuts');
  });

  test('is none when every technique is learned', () => {
    expect(idOf(steps, ['knife-cuts', 'sweat', 'simmer'])).toBeUndefined();
  });

  test('is none when the steps name no technique, or there are no steps', () => {
    expect(idOf([step(), step()])).toBeUndefined();
    expect(idOf([])).toBeUndefined();
  });

  test('is the same every time for the same steps and the same learned set', () => {
    const first = learningPoint(steps, new Set(['sweat']));
    for (let i = 0; i < 20; i += 1) expect(learningPoint(steps, new Set(['sweat']))).toEqual(first);
  });
});

describe('"Yes, mark as learned"', () => {
  beforeEach(async () => {
    await startNotebook({ indexedDB: freshFactory(), now: () => '2026-12-02T08:00:00.000Z' });
  });

  const steps = [step('knife-cuts'), step('sweat')];

  test('writes the skill state of the point, and the next point is the next technique', async () => {
    const point = must(learningPoint(steps, learnedSkills()));
    expect(point.technique.id).toBe('knife-cuts');
    expect((await setLearned(point.technique.id, true)).ok).toBe(true);
    expect([...learnedSkills()]).toEqual(['knife-cuts']);
    expect(learningPoint(steps, learnedSkills())?.technique.id).toBe('sweat');
    await setLearned('sweat', true);
    expect(learningPoint(steps, learnedSkills())).toBeUndefined();
  });
});

describe('the shipped dishes', () => {
  const pointOf = (dish: (typeof CLASSICS)[number]): boolean => {
    const steps = (asChosen(dish).components ?? []).flatMap((component) =>
      (component.steps ?? []).map((s) => ({
        technique: TECHNIQUES.find((t) => t.id === s.technique),
      })),
    );
    return learningPoint(steps, new Set()) !== undefined;
  };

  // The counts written in docs/behaviour.md#todays-learning-point; change them there too.
  test('110 of the 134 shipped recipes and 13 of the 13 frames get a point with nothing learned', () => {
    expect(CLASSICS.length).toBe(134);
    expect(CLASSICS.filter(pointOf).length).toBe(110);
    expect(FRAMES.length).toBe(13);
    expect(FRAMES.filter(pointOf).length).toBe(13);
  });
});
