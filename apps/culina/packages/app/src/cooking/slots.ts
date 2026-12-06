// "Save as dish" on "Cooking now": one slot per ingredient of the pan, without an amount. Each takes
// the first of the dish roles no slot has yet, as a tap in "Goes with" in the editor does, and
// "garnish" when they are all taken; the cook changes a role on the row. Pure.
import type { ComponentRef } from '@culina/engine';
import { openRoles } from '../dishes/roles';

export interface PanSlot {
  role: string;
  ref: ComponentRef;
}

export const slotsFromPan = (ingredients: readonly string[]): PanSlot[] => {
  const roles: string[] = [];
  return ingredients.map((id) => {
    const role = openRoles(roles)[0] ?? 'garnish';
    roles.push(role);
    return { role, ref: { kind: 'ingredient', id } };
  });
};
