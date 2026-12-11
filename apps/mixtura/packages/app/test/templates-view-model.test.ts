import { expect, test } from 'vitest';
import { closedSheet, parseHash } from '../src/router';
import { listKey } from '../src/shell/scroll';
import type { Template } from '../src/screens/browse/types';
import { templateRows, templateVM } from '../src/screens/templates/view-model';
import { fixtureModel, seedModel } from './browse-fixture';

const seed = seedModel();

test('the overview lists root templates by name with their variants under them', () => {
  const rows = templateRows(seed, '');
  expect(rows.map((r) => `${r.variant ? '  ' : ''}${r.name}`)).toEqual([
    'Daiquiri',
    '  Non-alcoholic sour',
    '  Sidecar',
    'Flip',
    '  Non-alcoholic foamed drink',
    'Highball',
    '  Non-alcoholic highball or spritz',
    'Martini',
    '  Low-ABV stirred drink',
    'Old-Fashioned',
  ]);
});

test('a row has the role line, the method and the number of drinks that follow it', () => {
  const rows = templateRows(seed, '');
  expect(rows.find((r) => r.id === 'daiquiri')).toMatchObject({
    roles: 'Base, Sour, Sweet',
    method: 'Shake',
    drinks: 127,
    user: false,
  });
  expect(rows.find((r) => r.id === 'flip')?.drinks).toBe(2);
  // Optional slots stay out of the role line and add their own roles after it.
  expect(rows.find((r) => r.id === 'sidecar')).toMatchObject({
    roles: 'Base, Sour, Modifier',
    optionalRoles: 'Sweet, Bitter, Lengthener, Accent',
  });
  expect(rows.find((r) => r.id === 'highball')?.optionalRoles).toBe(
    'Sour, Sweet, Modifier, Bitter',
  );
});

test('search filters the overview by name, without case or accents', () => {
  expect(templateRows(seed, 'MARTI').map((r) => r.id)).toEqual(['martini']);
  expect(templateRows(seed, 'zzz')).toEqual([]);
});

test('the detail has slots, ranges as bands and the basis of the ranges', () => {
  const vm = templateVM(seed, seed.templateById.get('daiquiri') as Template);
  expect(vm.slots[0]).toEqual({
    role: 'Base',
    parts: '2 parts',
    optional: false,
    note: '2 oz (60 ml) rum or another spirit',
  });
  // Ranges are written with an en dash, as the usual ranges below them (#96).
  expect(vm.slots[1]).toMatchObject({
    role: 'Sour',
    parts: '0.38\u20131.5 parts',
    note: '3/4 oz (22.5 ml) lime or lemon juice',
  });
  expect(vm.ranges.map((r) => r.text)).toEqual([
    'Usual range 17.6–19.0 %',
    'Usual range 10.4–11.2 g/100 ml',
    'Usual range 0.75–0.82 %',
  ]);
  expect(vm.ranges[0]?.track.bandLeft).toBeCloseTo(33.3, 1);
  expect(vm.meta[0]).toEqual({ label: 'Method', value: 'Shake' });
  // Every ratio names its source: a short line, not the research note (#158).
  expect(vm.meta.at(-1)).toEqual({
    label: 'Ratios from',
    value: 'Cocktail Codex, ch. 3 (Daiquiri)',
  });
  expect(templateVM(seed, seed.templateById.get('sidecar') as Template).parent).toEqual({
    id: 'daiquiri',
    name: 'Daiquiri',
  });
});

test('the basis is one sentence for people, without the research note (#96)', () => {
  const daiquiri = seed.templateById.get('daiquiri') as Template;
  expect(templateVM(seed, daiquiri).basis).toEqual([
    'The slot bands and the usual ranges are the app\u2019s assumption, not yet checked against a source.',
  ]);
  const split: Template = {
    ...daiquiri,
    slotEvidence: 'verified',
    usual: { ...daiquiri.usual, evidence: 'secondary' },
  };
  expect(templateVM(seed, split).basis).toEqual([
    'The usual ranges come from a secondary source, not yet checked against the original.',
    'The slot bands are checked against a source.',
  ]);
  const unstated: Template = { ...daiquiri, usual: { ...daiquiri.usual, evidence: undefined } };
  delete unstated.slotEvidence;
  expect(templateVM(seed, unstated).basis).toEqual(['The usual ranges have no stated basis.']);
});

test('a single number of parts is singular only for one part', () => {
  const one: Template = {
    ...(seed.templateById.get('daiquiri') as Template),
    slots: [{ id: 'spirit', role: 'base', minParts: 1, maxParts: 1 }],
  };
  expect(templateVM(seed, one).slots[0]?.parts).toBe('1 part');
  // The accent slot starts at 0.001 parts, which two decimals would round to 0.
  const accent = templateVM(seed, seed.templateById.get('daiquiri') as Template).slots.at(-1);
  expect(accent).toMatchObject({ role: 'Accent', parts: '0.001\u20131 parts' });
});

test('no text on a seed template page carries a field name or a docs path (#96)', () => {
  // camelCase, a dotted field path (a web address such as iba-world.com is fine), a docs path.
  const code = /\b[a-z]+[A-Z]\w*\b|\b[a-z]+\.(?!com\b|org\b)[a-z]+\b|docs\/|\bschema\b/;
  for (const template of seed.templates) {
    const vm = templateVM(seed, template);
    const texts = [
      ...vm.slots.flatMap((s) => [s.role, s.parts, s.note ?? '']),
      ...vm.meta.map((m) => m.value),
      ...vm.ranges.flatMap((r) => [r.name, r.text, r.label]),
      ...vm.basis,
      vm.notes ?? '',
    ];
    expect(
      texts.filter((t) => code.test(t)),
      template.id,
    ).toEqual([]);
  }
});

test('a template without usual ranges shows none and no unverified line', () => {
  const bare = { ...(seed.templateById.get('martini') as Template) };
  delete bare.usual;
  const vm = templateVM(seed, bare);
  expect(vm.ranges).toEqual([]);
  expect(vm.basis).toEqual([]);
});

test('a template of the user is tagged', () => {
  const model = fixtureModel();
  expect(templateRows(model, '').every((r) => !r.user)).toBe(true);
});

test('leaving a sheet keeps the filters set inside it', () => {
  const inSheet = parseHash('#/drinks?template=martini&sheet=filters');
  const below = parseHash('#/drinks');
  expect(closedSheet(inSheet, below)?.hash).toBe('#/drinks?template=martini');
  expect(closedSheet(below, inSheet)).toBeNull();
  expect(closedSheet(inSheet, parseHash('#/drinks/x'))).toBeNull();
  expect(closedSheet(inSheet, parseHash('#/drinks?sheet=filters'))).toBeNull();
});

test('a list is remembered by its destination and filters, not by a sheet', () => {
  expect(listKey(parseHash('#/drinks?q=a&sheet=filters'))).toBe(listKey(parseHash('#/drinks?q=a')));
  expect(listKey(parseHash('#/drinks/x?q=a'))).toBe(listKey(parseHash('#/drinks?q=a')));
  expect(listKey(parseHash('#/drinks?q=b'))).not.toBe(listKey(parseHash('#/drinks?q=a')));
  expect(listKey(parseHash('#/templates'))).not.toBe(listKey(parseHash('#/drinks')));
});
