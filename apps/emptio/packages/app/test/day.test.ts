// A day as the entry screen says it (src/list/day.ts, issue 103): "today" instead of a date, else
// "1 Dec 2026" / "1. Dez. 2026", never the ISO form it showed before ("Added by hand on
// 2026-12-01."). The day is the device's local one; the time zone is set here for the test. What
// this does not prove: the ICU data of the GNOME runtime that the native app runs on.
import { afterEach, expect, test } from 'vitest';
import { dayText } from '../src/list/day';
import { stringsEn } from '../src/strings';
import { stringsDe } from '../src/strings-de';

const zone = process.env.TZ;
afterEach(() => {
  process.env.TZ = zone;
});

test('the same day is today: no date, and the words say "today"', () => {
  const now = '2026-12-01T18:00:00.000Z';
  expect(dayText('2026-12-01T09:00:00.000Z', now, 'en')).toBeUndefined();
  expect(stringsEn.entry.typed(undefined)).toBe('Added by hand today.');
  expect(stringsEn.entry.boughtOn(undefined)).toBe('Bought today.');
  expect(stringsDe.entry.typed(undefined)).toBe('Heute von Hand hinzugefügt.');
  expect(stringsDe.entry.boughtOn(undefined)).toBe('Heute gekauft.');
});

test('another day is a short date in the language of the app, not ISO', () => {
  const now = '2026-12-02T12:00:00.000Z';
  expect(dayText('2026-12-01T12:00:00.000Z', now, 'en')).toBe('1 Dec 2026');
  expect(dayText('2026-12-01T12:00:00.000Z', now, 'de')).toBe('1. Dez. 2026');
  expect(stringsEn.entry.typed('1 Dec 2026')).toBe('Added by hand on 1 Dec 2026.');
  expect(stringsDe.entry.boughtOn('1. Dez. 2026')).toBe('Gekauft am 1. Dez. 2026.');
});

test('the day is the local day: late at night in Berlin is already the next day', () => {
  process.env.TZ = 'Europe/Berlin';
  // 00:30 on 2 December in Berlin; the UTC date is still 1 December.
  expect(dayText('2026-12-01T23:30:00.000Z', '2026-12-02T08:00:00.000Z', 'en')).toBeUndefined();
  expect(dayText('2026-12-01T22:30:00.000Z', '2026-12-02T08:00:00.000Z', 'en')).toBe('1 Dec 2026');
});

test('a time that is no date is shown as its first ten characters (control)', () => {
  expect(dayText('someday', '2026-12-02T08:00:00.000Z', 'en')).toBe('someday');
});
