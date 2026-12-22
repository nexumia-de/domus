// One sentence stands without its period on the native pages (P8, issue 207): the web app's texts
// and the content keep theirs, the pages take it off (src/without-period.ts). Checked on the
// shipped content; the pages need GTK, so their source is read. Not proved: the pages drawn.
import { readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { shippedContent } from '@culina/app/make-classics.mjs';
import { withoutPeriod } from '../src/without-period';

test('one sentence loses its period, two sentences and an abbreviation keep theirs', () => {
  expect(withoutPeriod('Cold from the fridge.')).toBe('Cold from the fridge');
  expect(withoutPeriod('Nach E. Schmidt, Das Buch (1907).')).toBe(
    'Nach E. Schmidt, Das Buch (1907)',
  );
  expect(withoutPeriod('Data: FlavorDB. Which one stands for which is our judgement.')).toBe(
    'Data: FlavorDB. Which one stands for which is our judgement.',
  );
  expect(withoutPeriod('30 bis 40 Sek.')).toBe('30 bis 40 Sek.');
  expect(withoutPeriod('Cook')).toBe('Cook');
});

/** Every `note` of the shipped content in both languages. */
function notesIn(value: unknown, found: string[] = []): string[] {
  if (value === null || typeof value !== 'object') return found;
  for (const [key, inner] of Object.entries(value)) {
    if (key === 'note' && inner !== null && typeof inner === 'object')
      found.push(...Object.values(inner).filter((text) => typeof text === 'string'));
    else notesIn(inner, found);
  }
  return found;
}

test('every shipped note that still ends with a period has a second sentence', () => {
  const notes = notesIn(shippedContent());
  expect(notes.filter((note) => note.endsWith('.')).length).toBeGreaterThan(100);
  const kept = notes.map(withoutPeriod).filter((note) => note.endsWith('.'));
  // "No. 1", "Nr. 1", "S. 795" and "p. 795" end no sentence.
  const one = kept.filter(
    (note) => !/[.!?] \p{Lu}/u.test(note.replace(/\b(No|Nr|S|p)\. /g, '$1 ')),
  );
  expect([...new Set(one)]).toEqual([]);
});

test('the pages draw status pages and the notes of a line through what takes it off', () => {
  const folder = new URL('../src/ui/', import.meta.url);
  for (const file of readdirSync(folder)) {
    const source = readFileSync(new URL(file, folder), 'utf8');
    if (file === 'context.ts') continue;
    expect(source, file).not.toMatch(/new Adw\.StatusPage/);
  }
  expect(readFileSync(new URL('lines.ts', folder), 'utf8')).toMatch(/notes\.map\(withoutPeriod\)/);
});
