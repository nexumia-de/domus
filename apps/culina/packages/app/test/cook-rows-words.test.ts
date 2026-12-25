// The finder's wording found by a tester in German (2026-11-21): role words keep their capital in
// German sentences, a shipped ratio card is named as on the Ratios screen, and a group or a whole in
// stock that covers a line is named. The rows are built in English here (the test language); the
// German strings are checked on their own. Not proved: the German screen (e2e/everyday-stock.mjs).
import type { MakeableCandidate, MakeableLineReport } from '@culina/engine';
import { expect, test } from 'vitest';
import { cookStringsDe } from '../src/de/strings-cook';
import { appStringsDe } from '../src/de/strings-app';
import { cookRow } from '../src/cook/rows';
import type { Lookup } from '../src/cook/lookup';

const look: Lookup = {
  name: (ref) =>
    ({ egg: 'Egg', 'egg-whole': 'Egg, whole', 'egg-yolk': 'Egg, yolk' })[ref.id] ?? ref.id,
  itemRef: () => undefined,
};

const template: MakeableCandidate = {
  kind: 'template',
  id: 'pasta-dough',
  name: 'Pasta dough (engine name)',
  complete: false,
  lacking: 1,
  lines: [
    {
      index: 0,
      role: 'flour',
      optional: false,
      status: 'missing',
      items: [],
    },
    {
      index: 1,
      role: 'egg',
      ref: { kind: 'ingredient', id: 'egg' },
      optional: false,
      status: 'have',
      source: 'stock',
      items: ['s1'],
      through: { rule: 'group', asked: 'egg-whole', inStock: 'egg', itemId: 's1' },
    },
  ],
  roles: ['egg', 'fat'],
  usedItems: ['s1'],
  substitutions: [],
};

test('a shipped ratio card is named by the strings, a role in a sentence in lower case in English', () => {
  const row = cookRow(template, look, () => []);
  expect(row.name).toBe('Pasta dough');
  expect(row.reason).toContain('covers egg, fat');
  expect(row.lacks).toEqual(['flour']);
});

test('a food in two lines is named once (issue 302): missing, and short with both amounts needed', () => {
  const line = (
    index: number,
    id: string,
    more: Partial<MakeableLineReport> & Pick<MakeableLineReport, 'status'>,
  ): MakeableLineReport => ({
    index,
    ref: { kind: 'ingredient' as const, id },
    optional: false,
    items: [],
    ...more,
  });
  const g = (value: number) => ({ value, unit: 'g' as const });
  const holds = (itemId: string, id: string, value: number) => ({
    items: [itemId],
    have: g(value),
    holds: [{ itemId, ref: { kind: 'ingredient' as const, id }, value }],
  });
  const butter = holds('s2', 'butter', 10);
  const row = cookRow(
    {
      ...template,
      kind: 'dish',
      lacking: 3,
      lines: [
        line(0, 'crumbs', { status: 'missing', need: g(80) }),
        line(1, 'butter', { status: 'short', need: g(30), ...butter }),
        line(2, 'crumbs', { status: 'missing' }),
        line(3, 'butter', { status: 'short', need: g(40), ...butter }),
        line(4, 'egg', { status: 'missing' }),
        line(5, 'thyme', { status: 'missing', optional: true }),
        // There by itself, from the same 10 g: its need counts as well (issue 334).
        line(6, 'butter', { status: 'have', need: g(5), ...butter }),
      ],
    },
    look,
    () => [],
  );
  expect(row.lacks).toEqual(['crumbs', 'butter (10 g in stock, 75 g needed)', 'Egg']);
  // Two short lines of different stock (raw and cooked): both stocks, as the shopping list reads it.
  const states = [
    line(0, 'onion', { status: 'short', need: g(50), ...holds('raw', 'onion', 20) }),
    line(1, 'onion', { status: 'short', need: g(80), ...holds('cooked', 'onion', 30) }),
  ];
  expect(cookRow({ ...template, lines: states }, look, () => []).lacks).toEqual([
    'onion (50 g in stock, 130 g needed)',
  ]);
  // One item behind two foods is in the row of the food it is itself (issue 336).
  const kinds = [
    line(0, 'butter', { status: 'short', need: g(50), ...holds('s3', 'salted butter', 20) }),
    line(1, 'salted butter', { status: 'short', need: g(80), ...holds('s3', 'salted butter', 20) }),
  ];
  expect(cookRow({ ...template, lines: kinds }, look, () => []).lacks).toEqual([
    'butter (0 g in stock, 50 g needed)',
    'salted butter (20 g in stock, 80 g needed)',
  ]);
});

test('a group in stock that covers a line is named', () => {
  const row = cookRow(template, look, () => []);
  expect(row.substitutions).toEqual(['Egg in stock counts for Egg, whole']);
  const part = cookRow(
    {
      ...template,
      lines: [
        {
          index: 0,
          ref: { kind: 'ingredient', id: 'egg-yolk' },
          optional: false,
          status: 'have',
          items: ['s1'],
          through: { rule: 'part', asked: 'egg-yolk', inStock: 'egg-whole', itemId: 's1' },
        },
      ],
    },
    look,
    () => [],
  );
  expect(part.substitutions).toEqual(['Egg, yolk from the Egg, whole in stock']);
});

test('German keeps the capital of a noun and has the German name of the ratio card', () => {
  expect(cookStringsDe.roleInSentence('Fett')).toBe('Fett');
  expect(
    cookStringsDe.reasonRoles(['Fett', 'Mehl'].map(cookStringsDe.roleInSentence).join(', ')),
  ).toBe('Rollen: Fett, Mehl');
  expect(appStringsDe.ratios.seed['pasta-dough']?.name).toBe('Nudelteig');
});
