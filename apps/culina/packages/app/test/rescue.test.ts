// "Something off?" (docs/rescue.md): every case has two or three concrete lines in both languages,
// and nothing advises to scrape a burnt pot.
import { expect, test } from 'vitest';
import { RESCUE, RESCUE_ORIGIN, RESCUE_WRITTEN } from '../src/cooking/rescue-data';

test('the file names its origin and date', () => {
  expect(RESCUE_ORIGIN).toBe('project-own-judgement');
  expect(RESCUE_WRITTEN).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});

test('eleven cases with unique ids, a title and two or three lines in English and German', () => {
  expect(RESCUE).toHaveLength(11);
  expect(new Set(RESCUE.map((c) => c.id)).size).toBe(11);
  for (const item of RESCUE) {
    for (const lang of ['en', 'de'] as const) {
      expect(item.title[lang].length, item.id).toBeGreaterThan(2);
      expect(item.lines[lang].length, `${item.id} ${lang}`).toBeGreaterThanOrEqual(2);
      expect(item.lines[lang].length, `${item.id} ${lang}`).toBeLessThanOrEqual(3);
    }
    expect(item.lines.de.length).toBe(item.lines.en.length);
  }
});

test('a burnt bottom is not scraped but moved to a clean pot', () => {
  const burnt = RESCUE.find((c) => c.id === 'burnt-bottom');
  const en = burnt?.lines.en.join(' ') ?? '';
  expect(en).toContain('clean pot');
  expect(en.toLowerCase()).toContain('do not scrape');
  expect(burnt?.lines.de.join(' ')).toContain('sauberen Topf');
});
