// "For the dish", without the parts a cook has just read: a slot filled by a component whose lines
// stand above under its name says nothing new, so its line is left out (docs/behaviour.md,
// Classics). One rule for a shipped dish (dish-view.ts) and one of the notebook (dishes/shown.ts).
// Pure: no DOM.
import type { ComponentView, LineView } from './dish-view';

/** A slot of a dish as a line, with the component that fills it where one does. */
export interface SlotLine {
  line: LineView;
  component?: string | undefined;
}

/** What a line says beyond its name: then it is worth a line of its own. */
const saysMore = (line: LineView): boolean =>
  line.amount !== undefined ||
  line.amountWord !== undefined ||
  line.note !== undefined ||
  line.settled;

/** The component marked as optional: on its heading, or on its one line where it has no heading. */
const asOptional = (c: ComponentView): ComponentView =>
  c.plain === true
    ? { ...c, lines: c.lines.map((line) => ({ ...line, optional: true })) }
    : { ...c, optional: true };

/** The ids of the components that the lines of these components name. */
export const componentsNamed = (
  components: readonly { lines: readonly { ref?: { kind: string; id: string } }[] }[],
): ReadonlySet<string> =>
  new Set(
    components.flatMap((c) =>
      c.lines.flatMap((l) => (l.ref?.kind === 'component' ? [l.ref.id] : [])),
    ),
  );

/**
 * Leaves out the slot lines that only repeat the name of a component listed above. "Optional" is
 * not lost with such a line: it moves to the component, unless something else of the dish needs it.
 *
 * @param components - The components as shown.
 * @param slots - The slots of the dish, in order.
 * @param named - The ids of the components that a line of a component of the dish names (`componentsNamed`).
 * @returns The components, marked where optional, and the lines left for "For the dish".
 */
export const withoutRepeats = (
  components: readonly ComponentView[],
  slots: readonly SlotLine[],
  named: ReadonlySet<string>,
): { components: ComponentView[]; slots: LineView[] } => {
  // A component without lines has no list above, so its slot is the only place that names it.
  const listed = new Set(components.filter((c) => c.lines.length > 0).map((c) => c.id));
  const repeats = ({ line, component }: SlotLine): boolean =>
    component !== undefined && listed.has(component) && !saysMore(line);
  const optional = (id: string): boolean => {
    const own = slots.filter((s) => s.component === id);
    return own.length > 0 && !named.has(id) && own.every((s) => s.line.optional && repeats(s));
  };
  return {
    components: components.map((c) => (optional(c.id) ? asOptional(c) : c)),
    slots: slots.filter((s) => !repeats(s)).map((s) => s.line),
  };
};
