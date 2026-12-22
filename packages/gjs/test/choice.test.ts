// A choice kept as text: what the preferences file may hold besides a known choice.
import { expect, test } from 'vitest';
import { STYLES, choiceOf } from '../src/choice';

test('a known choice is taken, anything else is the first of the list', () => {
  expect(choiceOf(STYLES, 'dark')).toBe('dark');
  expect(choiceOf(STYLES, null)).toBe('system');
  expect(choiceOf(STYLES, '')).toBe('system');
  expect(choiceOf(STYLES, 'Dark')).toBe('system');
  expect(choiceOf(['metric', 'us', 'imperial'], 'us')).toBe('us');
  expect(choiceOf(['metric', 'us', 'imperial'], 'dark')).toBe('metric');
});
