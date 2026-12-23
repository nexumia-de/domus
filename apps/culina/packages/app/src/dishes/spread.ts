// The order of today's ideas out of their lanes, one lane per reason (docs/behaviour.md, Today's
// ideas): the lanes take turns, the first idea of all is a main course, and three ideas in a row,
// which are the three on the screen, share no food in season and are not the same course of the
// same cuisine, as long as the lanes have another dish. Pure.
import type { DishEntry } from '../browse/entry';
import type { Idea } from './ideas';

/** How many ideas stand on the screen at once. */
const SHOWN = 3;

/** Whether two dishes are too much alike to stand side by side. */
export const tooAlike = (
  a: DishEntry,
  b: DishEntry,
  inSeason: (entry: DishEntry) => readonly string[],
): boolean => {
  if (a.course !== undefined && a.course === b.course && a.cuisine !== undefined)
    if (a.cuisine === b.cuisine) return true;
  const foods = inSeason(b);
  return inSeason(a).some((name) => foods.includes(name));
};

/**
 * Every idea of the lanes, each once.
 *
 * The lane of the first group that waited longest gives its first idea that differs from the ones
 * just before; when none of its ideas does, the next lane is asked, then the groups behind. When
 * no lane has one, the first idea of the lane whose turn it is comes all the same: no dish is lost.
 *
 * @param groups - Groups of lanes: a lane of a later group has its turn when the earlier groups are
 *   empty or have no idea that differs.
 * @param before - The ideas already placed; the first new ones differ from the last of them.
 * @param leads - Whether a dish may be the first idea of all (with none before); when no dish of the
 *   lanes may, the first of them is it.
 */
export const spread = (
  groups: readonly (readonly (readonly Idea[])[])[],
  before: readonly Idea[],
  inSeason: (entry: DishEntry) => readonly string[],
  leads: (entry: DishEntry) => boolean = () => true,
): Idea[] => {
  const placed = [...before];
  let queue = groups.flatMap((lanes, group) => lanes.map((l) => ({ group, ideas: [...l] })));
  for (;;) {
    queue = queue.filter((l) => l.ideas.length > 0);
    const first = queue[0];
    if (first === undefined) return placed.slice(before.length);
    const last = placed.slice(1 - SHOWN);
    const fits = (idea: Idea): boolean =>
      placed.length === 0
        ? leads(idea.entry)
        : last.every((x) => !tooAlike(x.entry, idea.entry, inSeason));
    const from = queue.find((l) => l.ideas.some(fits)) ?? first;
    placed.push(...from.ideas.splice(Math.max(0, from.ideas.findIndex(fits)), 1));
    // To the back of its group: the lane that waited longest is the next one asked.
    queue = [...queue.filter((l) => l !== from), from].sort((a, b) => a.group - b.group);
  }
};
