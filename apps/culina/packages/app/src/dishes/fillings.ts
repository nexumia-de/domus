// The other fillings of a frame: per slot the component in it or one of its alternatives, and the
// frame as cooked with one of them. Asked by "Without shopping" (./without-shopping.ts) and "What it
// can become" (./pan-dishes.ts), which let the finder judge each filling. Pure.
import { chooseAlternative, slotAlternatives, withoutAlternatives } from '@culina/engine';
import type { Classic } from '@culina/engine';

/** Slot index to the id of the component that fills it. */
export type Filling = ReadonlyMap<number, string>;

/** Every other filling of a frame, the fewest slots changed first, then in the order of the file. */
export const otherFillings = (frame: Classic): Filling[] => {
  let all: Map<number, string>[] = [new Map()];
  frame.slots.forEach((slot, index) => {
    const others = slotAlternatives(frame, slot);
    if (others.length === 0) return;
    all = all.flatMap((f) => [f, ...others.map((c) => new Map(f).set(index, c.id))]);
  });
  // The sort is stable, so the order of the file breaks a tie.
  return all.filter((f) => f.size > 0).sort((a, b) => a.size - b.size);
};

/** The frame as cooked with the filling, or undefined when a slot did not take its component. */
export const filled = (frame: Classic, filling: Filling): Classic | undefined => {
  let out = frame;
  for (const [index, id] of filling) out = chooseAlternative(out, index, id);
  const taken = [...filling].every(([index, id]) => out.slots[index]?.ref?.id === id);
  return taken ? withoutAlternatives(out) : undefined;
};
