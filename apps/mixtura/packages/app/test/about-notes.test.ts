// About says in words how well the numbers are known (strings.about.numbersNotes). The words are
// written by hand, so this pins the data they speak of: when it fails, change the texts in both
// languages with it. It does not check the wording.
import { expect, test } from 'vitest';
import { DILUTION, ROOT_TEMPLATES } from '@mixtura/engine';

test('the dilution is as well known as About says', () => {
  const evidence = Object.fromEntries(DILUTION.map((m) => [m.id, m.evidence]));
  expect(evidence).toEqual({
    none: 'derived',
    stir: 'secondary',
    shake: 'secondary',
    build: 'assumption',
    blend: 'assumption',
  });
});

test('the usual ranges are a model that no source has confirmed', () => {
  for (const template of ROOT_TEMPLATES) {
    expect(template.usual?.evidence, template.id).toBe('assumption');
  }
});
