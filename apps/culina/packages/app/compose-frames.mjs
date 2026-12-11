// Composes the frames of data/frames/<id>.json into bases (docs/classic-format.md, A frame).
// A frame is the project's own composition (docs/decisions/building-kit.md): it names, per
// slot, the shipped recipes that can fill it, and brings no recipe of its own. Composing copies
// each recipe's one component into the frame, scaled to the frame's persons, with where it comes
// from; the first recipe of a slot fills it, the others are its alternatives by the rule of a
// base (the same role, reached by no slot). The result is a dish file like any other, so Keep,
// Swap, the finder and the views need nothing new. A slot may also be a role with a ratio and a
// choice of catalogue ingredients (`options`, docs/decisions/frameworks.md): its grams are derived
// here from its share of the frame's mass per person, and each option becomes a component of one
// ingredient line. What the frame says around its slots (why, taste and adjust, combinations,
// questions) is checked and carried by ./frame-texts.mjs. Pure: no file access, no clock.

import { frameTexts } from './frame-texts.mjs';

/** Scales an amount by a factor, to three significant digits (0.333 tsp, 12.5 g, 1250 ml). */
const scaleAmount = (amount, factor) => {
  if (amount === undefined || factor === 1) return amount;
  const round = (n) => Number((n * factor).toPrecision(3));
  return {
    ...amount,
    value: round(amount.value),
    ...(amount.max === undefined ? {} : { max: round(amount.max) }),
  };
};

/** The grams of a slot with `parts`: its share of the frame's mass for all the persons, to three significant digits. */
export const slotGrams = (parts, totalParts, gramsPerPerson, persons) =>
  Number(((parts * gramsPerPerson * persons) / totalParts).toPrecision(3));

const isPositive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

/** The name of a catalogue record as the app shows it (`displayName`): the kitchen name, else the German one, else the canonical. */
const nameOfRecord = (record) => ({
  en: record['x-kitchen']?.en ?? record.name,
  de: record['x-kitchen']?.de ?? record.names?.de?.name ?? record.name,
});

/**
 * The reasons a slot with `options` cannot be built, empty when it can: its options are known
 * catalogue ids, it holds no recipe parts and no plain ingredient or amount, and it has exactly one of `parts` (a share) and
 * `perPerson` (a starting amount, for a seasoning).
 */
const optionProblems = (slot, catalogue) => {
  const problems = [];
  if (Array.isArray(slot.parts)) problems.push('has options and recipe parts');
  if (slot.ingredient !== undefined || slot.amount !== undefined)
    problems.push('has options and an ingredient or amount');
  if (!Array.isArray(slot.options) || slot.options.length === 0)
    return [...problems, 'options is not a list of at least one ingredient'];
  const seen = new Set();
  for (const id of slot.options) {
    if (!catalogue.has(id)) problems.push(`unknown option ${id}`);
    if (seen.has(id)) problems.push(`option ${id} is named twice`);
    seen.add(id);
  }
  const share = slot.parts !== undefined && !Array.isArray(slot.parts);
  if (share && slot.perPerson !== undefined) problems.push('has parts and perPerson');
  else if (share && !isPositive(slot.parts)) problems.push('parts is not a positive number');
  else if (!share && !Array.isArray(slot.parts) && slot.perPerson === undefined)
    problems.push('has options but neither parts nor perPerson');
  if (
    slot.perPerson !== undefined &&
    (!isPositive(slot.perPerson.value) || typeof slot.perPerson.unit !== 'string')
  )
    problems.push('perPerson is not an amount above zero with a unit');
  return problems;
};

/**
 * The one component of a recipe that a frame can take, or the reason it cannot: the recipe must
 * be the project's own (no source units, nothing settled), with one slot filled by its one
 * component, whose lines name ingredients only.
 */
const partOf = (recipe) => {
  if (recipe.source?.own !== true)
    return { problem: 'follows a source; a frame takes own recipes' };
  const components = recipe.components ?? [];
  const slot = recipe.slots.length === 1 ? recipe.slots[0] : undefined;
  if (
    components.length !== 1 ||
    slot?.ref?.kind !== 'component' ||
    slot.ref.id !== components[0].id
  )
    return { problem: 'is not one component in one slot' };
  if (components[0].lines.some((line) => line.ref?.kind === 'component'))
    return { problem: 'has a line that names a component' };
  return { component: components[0] };
};

/**
 * One frame as a base.
 *
 * @param frame - A frame file: id, name, originalName, country, course, persons, slots, note.
 * @param recipes - The shipped recipes by id.
 * @param catalogue - The catalogue's records by id, for the options of a slot.
 * @param techniques - The ids of the techniques the app knows, for the slots' `why`.
 * @returns `{ ok: true, classic }`, or `{ ok: false, problems }` naming each slot and recipe.
 */
export const composeFrame = (frame, recipes, catalogue = new Map(), techniques = new Set()) => {
  const problems = [];
  const components = [];
  const slots = [];
  // Per slot of the frame: its role and the fillings it offers (part or option id to component
  // id, the shipped one first), which the combinations name.
  const fillings = [];
  const taken = new Set();
  let vegetarian = true;
  const shares = frame.slots.filter((s) => s.options !== undefined && isPositive(s.parts));
  const totalParts = shares.reduce((sum, s) => sum + s.parts, 0);
  if (shares.length > 0 && !isPositive(frame.gramsPerPerson))
    problems.push('gramsPerPerson is not a positive number');
  frame.slots.forEach((slot, i) => {
    if (slot.options !== undefined) {
      const found = optionProblems(slot, catalogue);
      if (found.length > 0) return void problems.push(...found.map((p) => `slots[${i}]: ${p}`));
      fillings[i] = {
        role: slot.role,
        by: new Map(slot.options.map((id) => [id, `${slot.role}-${id}`])),
      };
      // Each option is a component of one line; the first fills the slot, the others are its
      // alternatives by the rule of a base (the same role, reached by no slot).
      const amount =
        slot.perPerson === undefined
          ? {
              value: slotGrams(slot.parts, totalParts, frame.gramsPerPerson, frame.persons),
              unit: 'g',
            }
          : {
              ...slot.perPerson,
              value: Number((slot.perPerson.value * frame.persons).toPrecision(3)),
            };
      slot.options.forEach((id, j) => {
        components.push({
          id: `${slot.role}-${id}`,
          name: nameOfRecord(catalogue.get(id)),
          role: slot.role,
          lines: [{ key: slot.role, ref: { kind: 'ingredient', id }, amount }],
          // The slot's steps are the same whichever ingredient fills it; they use the line by its key.
          ...(slot.steps === undefined ? {} : { steps: slot.steps }),
        });
        if (j === 0)
          slots.push({
            role: slot.role,
            ref: { kind: 'component', id: `${slot.role}-${id}` },
            ...(slot.optional === true ? { optional: true } : {}),
          });
      });
      return;
    }
    if (slot.ingredient !== undefined) {
      // A slot filled by a plain ingredient (the cheese of a pizza): no recipe behind it.
      fillings[i] = { role: slot.role, by: new Map([[slot.ingredient, undefined]]) };
      slots.push({
        role: slot.role,
        ref: { kind: 'ingredient', id: slot.ingredient },
        ...(slot.amount === undefined ? {} : { amount: slot.amount }),
        ...(slot.optional === true ? { optional: true } : {}),
      });
      return;
    }
    if (!Array.isArray(slot.parts) || slot.parts.length === 0) {
      problems.push(`slots[${i}]: names neither parts nor an ingredient`);
      return;
    }
    const by = new Map();
    fillings[i] = { role: slot.role, by };
    slot.parts.forEach((id, j) => {
      const recipe = recipes.get(id);
      if (recipe === undefined) return void problems.push(`slots[${i}]: no shipped recipe ${id}`);
      if (taken.has(id)) return void problems.push(`slots[${i}]: ${id} is named twice`);
      const part = partOf(recipe);
      if (part.component === undefined)
        return void problems.push(`slots[${i}]: ${id} ${part.problem}`);
      taken.add(id);
      by.set(id, part.component.id);
      const factor = frame.persons / recipe.persons.value;
      components.push({
        ...part.component,
        // The recipe's name, not the component's: in the frame it stands for the whole recipe.
        name: recipe.name,
        role: slot.role,
        lines: part.component.lines.map((line) =>
          line.amount === undefined ? line : { ...line, amount: scaleAmount(line.amount, factor) },
        ),
        from: {
          recipe: recipe.id,
          name: recipe.name,
          source: recipe.source,
          vegetarian: recipe.vegetarian === true,
        },
      });
      if (j === 0) {
        if (recipe.vegetarian !== true) vegetarian = false;
        slots.push({
          role: slot.role,
          ref: { kind: 'component', id: part.component.id },
          ...(slot.optional === true ? { optional: true } : {}),
        });
      }
    });
  });
  const ids = components.map((c) => c.id);
  for (const id of new Set(ids.filter((x, k) => ids.indexOf(x) !== k)))
    problems.push(`component id ${id} comes from two slots or recipes`);
  const texts = frameTexts(frame, fillings, techniques);
  problems.push(...texts.problems);
  if (problems.length > 0) return { ok: false, problems };
  const withOptions = frame.slots.some((slot) => slot.options !== undefined);
  return {
    ok: true,
    classic: {
      id: frame.id,
      kind: 'base',
      frame: true,
      name: frame.name,
      originalName: frame.originalName,
      country: frame.country,
      vegetarian: frame.vegetarian ?? vegetarian,
      course: frame.course,
      source: { own: true, year: frame.year },
      persons: { value: frame.persons, basis: 'stated' },
      components,
      slots,
      settled: [],
      check: {
        method: 'second-reader',
        note: withOptions
          ? "A framework: its shares by mass, amounts per person and ingredients to choose from are the project's own, written by an AI model and read a second time by another agent; each recipe it takes was read a second time in its own file. Cooked by nobody."
          : 'A frame: put together by the project from shipped recipes, each read a second time in its own file. The combination itself was read by nobody and cooked by nobody.',
      },
      ...(frame.note === undefined ? {} : { note: frame.note }),
      ...(texts.framework === undefined ? {} : { framework: texts.framework }),
    },
  };
};

/**
 * Every frame as a base, in the order given.
 *
 * @param frames - The frame files.
 * @param classics - The shipped recipes (dish files).
 * @param catalogue - The catalogue's records by id; the options of a slot must be in it.
 * @param techniques - The ids of the techniques the app knows.
 * @returns The composed bases; throws with every problem when a frame cannot be composed.
 */
export const composeFrames = (frames, classics, catalogue = new Map(), techniques = new Set()) => {
  const recipes = new Map(classics.map((c) => [c.id, c]));
  const out = [];
  const problems = [];
  for (const frame of frames) {
    if (recipes.has(frame.id)) problems.push(`${frame.id}: a shipped recipe has this id`);
    const composed = composeFrame(frame, recipes, catalogue, techniques);
    if (composed.ok) out.push(composed.classic);
    else problems.push(...composed.problems.map((p) => `${frame.id}: ${p}`));
  }
  if (problems.length > 0) throw new Error(`frames: ${problems.join('; ')}`);
  return out;
};
