// The time of a dish: the band the project judged for every shipped dish and frame
// (data/dish-times.json, docs/dish-times.md), and the active time derived from the steps that carry
// a time. Pure.
import file from '../../data/dish-times.json';

export type TimeBand = 'quick' | 'medium' | 'long';

export const TIME_BANDS: readonly TimeBand[] = ['quick', 'medium', 'long'];

const bands = file.bands as Readonly<Record<string, TimeBand>>;

/** The band of a shipped dish or frame; undefined for a dish the project did not judge (an own one). */
export const timeBandOf = (id: string): TimeBand | undefined => bands[id];

/** The ids that have a band, for the test that every shipped dish has one. */
export const timedIds = (): string[] => Object.keys(bands);

/**
 * The minutes of the steps that carry a time, summed and rounded up to a whole minute (the lower
 * end of a range, as the timer takes it); 0 when no step carries one.
 */
export const activeMinutes = (steps: readonly { seconds?: number }[]): number =>
  Math.ceil(steps.reduce((sum, s) => sum + (s.seconds ?? 0), 0) / 60);
