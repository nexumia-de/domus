// What a framework says (docs/classic-format.md, What a frame says; issue 71): per slot why it is
// there and its technique, a last step "Taste and adjust" with the levers of the dish, two or
// three named combinations of fillings, and up to four questions, each sourced or marked as the
// app's judgement. The frame file holds them by role and by part or option id; the composed base
// holds them by slot index and component id (`framework`), so the dish screen needs no frame file.
// Pure: no file access, no clock.

/** The effects a cook can turn at the end: the taste effects of the taste-effect table (`TASTE_EFFECTS` of the engine). */
export const LEVERS = ['sour', 'salty', 'sweet', 'bitter', 'umami', 'hot', 'fresh', 'fat'];

/** At most this many questions per frame. */
export const MAX_QUESTIONS = 4;

/** At most this many levers per frame. */
export const MAX_LEVERS = 4;

const isText = (text) =>
  typeof text === 'object' &&
  text !== null &&
  ['en', 'de'].every((lang) => typeof text[lang] === 'string' && text[lang].trim() !== '');

const hasSource = (source) =>
  typeof source === 'object' &&
  source !== null &&
  ['title', 'place', 'sentence'].every(
    (field) => typeof source[field] === 'string' && source[field].trim() !== '',
  );

/** The reasons a slot's `why` cannot be shown, empty when it can: a text and a technique the app knows. */
const whyProblems = (why, techniques) => {
  const problems = [];
  if (!isText(why?.text)) problems.push('why has no text in both languages');
  if (why?.technique !== undefined && !techniques.has(why.technique))
    problems.push(`why names the technique ${why.technique}, which does not exist`);
  return problems;
};

const tasteProblems = (taste) => {
  const problems = [];
  if (!isText(taste.text)) problems.push('taste has no text in both languages');
  if (!Array.isArray(taste.levers) || taste.levers.length === 0)
    return [...problems, 'taste names no lever'];
  if (taste.levers.length > MAX_LEVERS) problems.push(`taste names more than ${MAX_LEVERS} levers`);
  for (const lever of taste.levers)
    if (!LEVERS.includes(lever)) problems.push(`taste names the lever ${lever}, which is no taste`);
  if (new Set(taste.levers).size !== taste.levers.length)
    problems.push('taste names a lever twice');
  return problems;
};

/**
 * The combinations by slot index and component id, or the reasons they cannot be: two or three,
 * each named, each choosing per role one filling that the one slot of that role offers.
 *
 * @param combinations - The frame file's `combinations`.
 * @param fillings - Per slot of the frame (by index): its role and, from part or option id to
 *   component id, the fillings it offers, the shipped one first; undefined for a slot that failed.
 */
const combinationsOf = (combinations, fillings) => {
  const problems = [];
  if (!Array.isArray(combinations) || combinations.length < 2 || combinations.length > 3)
    return { problems: ['combinations is not a list of two or three'] };
  const out = [];
  const seen = new Set();
  combinations.forEach((combination, k) => {
    const at = `combinations[${k}]`;
    if (!isText(combination?.name)) problems.push(`${at} has no name in both languages`);
    const choose = Object.entries(combination?.choose ?? {});
    if (choose.length === 0) return void problems.push(`${at} chooses nothing`);
    const picks = [];
    for (const [role, id] of choose) {
      const slots = fillings.flatMap((f, i) => (f?.role === role ? [i] : []));
      if (slots.length !== 1) {
        problems.push(
          `${at} names the role ${role}, which ${slots.length === 0 ? 'no slot has' : 'two slots have'}`,
        );
        continue;
      }
      const [slot] = slots;
      const offered = fillings[slot].by;
      if (offered.size < 2) problems.push(`${at} names the slot ${role}, which offers no choice`);
      else if (!offered.has(id)) problems.push(`${at} names ${id}, which the slot ${role} lacks`);
      else picks.push({ slot, component: offered.get(id) });
    }
    if (picks.length < choose.length) return;
    picks.sort((a, b) => a.slot - b.slot);
    // Compared by what the dish then shows: a slot the combination does not name keeps its shipped
    // filling, so naming the shipped filling is the same choice as naming nothing for that slot.
    const key = fillings
      .flatMap((f, i) => {
        if (f === undefined || f.by.size < 2) return [];
        const shipped = f.by.values().next().value;
        return [`${i}=${picks.find((p) => p.slot === i)?.component ?? shipped}`];
      })
      .join(' ');
    if (seen.has(key)) problems.push(`${at} chooses what another combination chooses`);
    seen.add(key);
    out.push({ name: combination.name, choose: picks });
  });
  return problems.length > 0 ? { problems } : { problems, combinations: out };
};

const questionProblems = (questions) => {
  if (!Array.isArray(questions) || questions.length === 0 || questions.length > MAX_QUESTIONS)
    return [`questions is not a list of one to ${MAX_QUESTIONS}`];
  return questions.flatMap((q, k) => {
    const at = `questions[${k}]`;
    const problems = [];
    if (!isText(q?.question) || !isText(q?.answer))
      problems.push(`${at} has no question and answer in both languages`);
    const judgement = q?.judgement === true;
    if (!judgement && !hasSource(q?.source))
      problems.push(`${at} names no source and is not marked as a judgement`);
    if (judgement && q?.source !== undefined)
      problems.push(`${at} is marked as a judgement and names a source`);
    return problems;
  });
};

/**
 * What a frame says, for its composed base, or the reasons it cannot be shown.
 *
 * @param frame - The frame file.
 * @param fillings - Per slot of the frame, as for the combinations.
 * @param techniques - The ids of the techniques the app knows.
 * @returns `{ problems, framework }`: `framework` absent when the frame says nothing of it or has problems.
 */
export const frameTexts = (frame, fillings, techniques) => {
  const problems = [];
  const why = [];
  frame.slots.forEach((slot, i) => {
    if (slot.why === undefined) return;
    const found = whyProblems(slot.why, techniques);
    if (found.length > 0) return void problems.push(...found.map((p) => `slots[${i}]: ${p}`));
    why.push({
      slot: i,
      text: slot.why.text,
      ...(slot.why.technique === undefined ? {} : { technique: slot.why.technique }),
    });
  });
  if (frame.taste !== undefined) problems.push(...tasteProblems(frame.taste));
  let combinations;
  if (frame.combinations !== undefined) {
    const found = combinationsOf(frame.combinations, fillings);
    problems.push(...found.problems);
    combinations = found.combinations;
  }
  if (frame.questions !== undefined) problems.push(...questionProblems(frame.questions));
  if (problems.length > 0) return { problems };
  const framework = {
    ...(why.length === 0 ? {} : { why }),
    ...(frame.taste === undefined
      ? {}
      : { taste: { levers: frame.taste.levers, text: frame.taste.text } }),
    ...(combinations === undefined ? {} : { combinations }),
    ...(frame.questions === undefined
      ? {}
      : {
          questions: frame.questions.map((q) => ({
            question: q.question,
            answer: q.answer,
            ...(q.judgement === true ? { judgement: true } : { source: q.source }),
          })),
        }),
  };
  return Object.keys(framework).length === 0 ? { problems } : { problems, framework };
};
