// The status line of a space, with plain words of the test's own, so the file's
// rules (which kind says what, offline, the unknown failure, the age) are pinned
// apart from any app's wording. A date is said in the locale the words name, on the device's
// local day; the time zone is set here for the test. What this does not prove: the ICU data of
// the GNOME runtime the native apps run on.
import { afterEach, expect, test } from 'vitest';
import { ago, statusText, type StatusWords } from '../src/status-text';

const words: StatusWords = {
  deviceOnly: 'device',
  syncing: 'syncing',
  never: 'never',
  offline: 'offline',
  inStep: (when) => `in step ${when}`,
  failed: (why) => `failed ${why}`,
  justNow: 'now',
  minutes: (n) => `${n} min`,
  hours: (n) => `${n} h`,
  failures: { other: 'other', unreachable: 'unreachable' },
  locale: 'en-GB',
};
const at = '2026-11-20T09:00:00.000Z';
const zone = process.env.TZ;
afterEach(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

test('the age is just now, minutes, hours, then the date', () => {
  expect(ago(words, at, '2026-11-20T09:00:59Z')).toBe('now');
  expect(ago(words, at, '2026-11-20T09:05:10Z')).toBe('5 min');
  expect(ago(words, at, '2026-11-20T12:00:00Z')).toBe('3 h');
  expect(ago(words, at, '2026-11-22T12:00:00Z')).toBe('20 Nov 2026');
  expect(ago(words, at, '2026-11-20T08:00:00Z')).toBe('now');
});

test('after a day the date is the local day in the language of the words, never ISO or UTC', () => {
  process.env.TZ = 'Europe/Berlin';
  // 00:30 on 20 November in Berlin; the UTC date is still 19 November.
  const lateAt = '2026-11-19T23:30:00.000Z';
  const now = '2026-11-22T12:00:00Z';
  expect(ago(words, lateAt, now)).toBe('20 Nov 2026');
  expect(ago({ ...words, locale: 'de-DE' }, lateAt, now)).toBe('20. Nov. 2026');
  expect(statusText(words, { kind: 'in-step', at: lateAt }, now, true)).toBe('in step 20 Nov 2026');
});

test('each kind says its own words, and offline hides a failure', () => {
  const now = '2026-11-20T09:05:10Z';
  expect(statusText(words, undefined, now, true)).toBe('');
  expect(statusText(words, { kind: 'device-only' }, now, true)).toBe('device');
  expect(statusText(words, { kind: 'syncing' }, now, true)).toBe('syncing');
  expect(statusText(words, { kind: 'never' }, now, true)).toBe('never');
  expect(statusText(words, { kind: 'never' }, now, false)).toBe('offline');
  expect(statusText(words, { kind: 'in-step', at }, now, true)).toBe('in step 5 min');
  expect(statusText(words, { kind: 'failed', failure: 'unreachable' }, now, true)).toBe(
    'failed unreachable',
  );
  expect(statusText(words, { kind: 'failed', failure: 'bad' }, now, true)).toBe('failed other');
  expect(statusText(words, { kind: 'failed', failure: 'unreachable' }, now, false)).toBe('offline');
});
