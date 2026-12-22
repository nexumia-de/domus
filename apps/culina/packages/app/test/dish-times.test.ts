// The time band of every shipped dish and frame (data/dish-times.json) and the derived timed
// minutes. The shipped files are read from disk; no browser.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { entryOfClassic } from '../src/browse/entry';
import { matchesFilter } from '../src/browse/filter';
import { CRAVINGS } from '../src/dishes/cravings';
import { activeMinutes, TIME_BANDS, timeBandOf, timedIds } from '../src/dishes/time';

const data = join(import.meta.dirname, '..', 'data');
const idsIn = (dir: string): string[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .map((f) => (JSON.parse(readFileSync(join(dir, f), 'utf8')) as { id: string }).id);
const shipped = [...idsIn(join(data, 'classics')), ...idsIn(join(data, 'frames'))];

test('every shipped dish, base and frame has a band, and the file names nothing else', () => {
  expect(shipped.length).toBeGreaterThan(140);
  expect(shipped.filter((id) => timeBandOf(id) === undefined)).toEqual([]);
  expect(timedIds().filter((id) => !shipped.includes(id))).toEqual([]);
  for (const id of timedIds()) expect(TIME_BANDS).toContain(timeBandOf(id));
});

test('the timed steps are summed, the lower end of a range, rounded up', () => {
  expect(activeMinutes([])).toBe(0);
  expect(activeMinutes([{}, { seconds: 600 }, { seconds: 90 }])).toBe(12);
});

test('the entry carries the band, the filter and the craving "quick" read it', () => {
  const classic = {
    id: 'raita',
    name: { en: 'Raita', de: 'Raita' },
    country: 'in',
    persons: { value: 4, basis: 'settled' },
    components: [],
    slots: [],
  } as never;
  const entry = entryOfClassic(classic, () => undefined, 'en');
  expect(entry.time).toBe('quick');
  expect(matchesFilter(entry, { quick: true })).toBe(true);
  expect(matchesFilter({ ...entry, time: 'long' }, { quick: true })).toBe(false);
  expect(CRAVINGS[0]?.id).toBe('quick');
  expect(CRAVINGS[0]?.test(entry)).toBe(true);
});

test('a dish whose steps make the cook wait for hours or a day is long', () => {
  // The waiting a cook must plan decides the band (the note of data/dish-times.json): these words
  // in the English steps of a shipped dish say so. Not proved: dishes that wait without saying so.
  const waits =
    /the day before|overnight|several hours|at least \d+ hours|let it rise|fill a mould with the mass and let it cool|when it is cold or nearly cold/i;
  const dir = join(data, 'classics');
  const slow = readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.json'))
    .map(
      (f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as { id: string; components?: unknown },
    )
    .filter((c) => waits.test(JSON.stringify(c.components ?? [])))
    .map((c) => c.id);
  expect(slow.length).toBeGreaterThan(4);
  expect(slow.filter((id) => timeBandOf(id) !== 'long')).toEqual([]);
});
