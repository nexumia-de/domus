// "Today" of the notebook is the device's calendar day, not the UTC day (issue #147): every date the
// app writes or counts from (a version, a tasting note, a batch made, the stock's days left, a
// dish cooked) reads `today()`. Shortly after midnight in Germany the UTC day is still yesterday.
// What it does not prove: an injected clock and zone, not a real device's clock; the screens that
// write a batch's day are checked by e2e/meal-prep.mjs in the browser's own zone.
import { describe, expect, test } from 'vitest';
import { makeVariation, today, versionRecord } from '../src/notebook';
import { state } from '../src/notebook/state';
import { startWithStock } from './stock-helpers';

const SOURCE = 'example-pan-sauce';

describe('today is the device calendar day', () => {
  test('Berlin at 00:30 on 25 Nov (UTC still 24 Nov) is 25 Nov', async () => {
    await startWithStock({ now: () => '2026-11-24T23:30:00.000Z' });
    state.timeZone = 'Europe/Berlin';
    expect(today()).toBe('2026-11-25');
  });

  test('Berlin in summer at 01:30 (UTC+2, UTC still the day before) is the local day', async () => {
    await startWithStock({ now: () => '2026-07-14T23:30:00.000Z' });
    state.timeZone = 'Europe/Berlin';
    expect(today()).toBe('2026-07-15');
  });

  test('New York at 23:30 on 24 Nov (UTC already 25 Nov) is 24 Nov', async () => {
    await startWithStock({ now: () => '2026-11-25T04:30:00.000Z' });
    state.timeZone = 'America/New_York';
    expect(today()).toBe('2026-11-24');
  });

  test('control: at noon UTC Berlin and UTC agree', async () => {
    await startWithStock({ now: () => '2026-11-24T12:00:00.000Z' });
    state.timeZone = 'Europe/Berlin';
    expect(today()).toBe('2026-11-24');
  });

  test('a version made at 00:30 in Berlin is dated that day', async () => {
    await startWithStock({ now: () => '2026-11-24T23:30:00.000Z' });
    state.timeZone = 'Europe/Berlin';
    const made = await makeVariation('components', SOURCE, 'Sauce (variation)');
    if (!made.ok) throw new Error(made.error.code);
    expect(versionRecord('components', made.id)?.version.date).toBe('2026-11-25');
  });
});
