// The address of Household as the apps link to it (one folder above each app).
import { expect, test } from 'vitest';
import { householdHref } from '../src/household';

const id = '0123456789abcdef0123456789abcdef';

test('Household, one space, and its Connect a storage', () => {
  expect(householdHref()).toBe('../');
  expect(householdHref(id)).toBe(`../#/spaces/${id}`);
  expect(householdHref(id, 'connect')).toBe(`../#/spaces/${id}/connect`);
});
