// What a dish of "What it can become" says it lacks, in the web app and in the native Linux app.
import { strings } from '../strings';
import type { PanDish } from './pan-dishes';

/** At most this many lacking foods are named; more say how many. */
const NAMED = 2;

/** "lacks: coconut milk", "lacks 3 more", or nothing when the dish lacks nothing. */
export const lacksLine = (dish: Pick<PanDish, 'lacking' | 'lacks'>): string | undefined =>
  dish.lacking === 0
    ? undefined
    : dish.lacking <= NAMED && dish.lacks.length === dish.lacking
      ? strings.cook.becomeLacks(dish.lacks.join(', '))
      : strings.cook.becomeLacksMore(dish.lacking);
