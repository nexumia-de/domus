// The learning path, derived (docs/skills-path.md): per technique learned, practised in n cooked
// dishes, or new; per stage how many are done; and what to practise next with up to three dishes.
// Nothing is stored but the learned mark. No points, no streaks. Pure: the state comes in.
import type { DishEntry } from '../browse/entry';
import type { PractisingDish } from '../techniques/practising';
import { STAGES, type Stage, type StageId } from './stages';

export type SkillState = 'learned' | 'practised' | 'new';

export interface SkillRow {
  id: string;
  state: SkillState;
  /** How many dishes the cook cooked whose steps use it (each dish once, however often). */
  practised: number;
}

export interface StageRow {
  id: StageId;
  skills: SkillRow[];
  /** Skills learned or practised. */
  done: number;
  total: number;
}

export interface NextSkill {
  id: string;
  /** Up to three dishes to practise it with. */
  dishes: DishEntry[];
}

export interface SkillPath {
  stages: StageRow[];
  /** Absent when every skill is learned. */
  next?: NextSkill;
}

/** How many dishes `next` offers. */
export const PRACTISE_WITH = 3;

/** Quick dishes first, then never cooked, then by name (so the answer does not change by chance). */
const preferred = (a: DishEntry, b: DishEntry, cooked: ReadonlySet<string>): number =>
  Number(b.time === 'quick') - Number(a.time === 'quick') ||
  Number(cooked.has(a.key)) - Number(cooked.has(b.key)) ||
  a.name.localeCompare(b.name);

/**
 * @param known - The ids of the techniques that exist (a stage lists only these; a test keeps each
 *   shipped one in a stage).
 * @param learned - The techniques the cook marked as learned.
 * @param dishes - Every dish with the techniques its steps name.
 * @param cooked - The keys of the entries the cook has cooked.
 * @param stages - The stages (the shipped ones unless a test gives its own).
 * @param offered - Whether a dish may be offered to practise with (not "Not for me", the
 *   "Without meat and fish" filter); a skill no offered dish uses is passed over for `next`.
 */
export const skillPath = (
  known: ReadonlySet<string>,
  learned: ReadonlySet<string>,
  dishes: readonly PractisingDish[],
  cooked: ReadonlySet<string>,
  stages: readonly Stage[] = STAGES,
  offered: (entry: DishEntry) => boolean = () => true,
): SkillPath => {
  const practised = new Map<string, number>();
  for (const dish of dishes) {
    if (!cooked.has(dish.entry.key)) continue;
    for (const id of dish.techniques) practised.set(id, (practised.get(id) ?? 0) + 1);
  }
  const rowOf = (id: string): SkillRow => {
    const n = practised.get(id) ?? 0;
    return { id, state: learned.has(id) ? 'learned' : n > 0 ? 'practised' : 'new', practised: n };
  };
  const rows: StageRow[] = stages.map((stage) => {
    const skills = stage.techniques.filter((id) => known.has(id)).map(rowOf);
    return {
      id: stage.id,
      skills,
      done: skills.filter((s) => s.state !== 'new').length,
      total: skills.length,
    };
  });
  const all = rows.flatMap((r) => r.skills);
  // The next skill: the first one not learned that no cooked dish has used; failing that, the first
  // one not learned. A skill without a dish that uses it cannot be practised and is passed over.
  const offer = dishes.filter((d) => offered(d.entry));
  const usable = (s: SkillRow): boolean => offer.some((d) => d.techniques.has(s.id));
  const next =
    all.find((s) => s.state === 'new' && usable(s)) ??
    all.find((s) => s.state === 'practised' && usable(s));
  if (next === undefined) return { stages: rows };
  return {
    stages: rows,
    next: {
      id: next.id,
      dishes: offer
        .filter((d) => d.techniques.has(next.id))
        .map((d) => d.entry)
        .sort((a, b) => preferred(a, b, cooked))
        .slice(0, PRACTISE_WITH),
    },
  };
};
