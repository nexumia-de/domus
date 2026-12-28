// "Get ready", the screen before step 1 of the cooking mode: every ingredient with its amount for
// the chosen portions, grouped by component, to tick off while taking it out, the total of the
// timed steps and "Start cooking". The ticks are the session's (classics/session.ts): never
// stored, never written to the stock.
import type { StepView } from '../classics/cook-view';
import type { ComponentView, LineView } from '../classics/dish-view';
import { ticksOf } from '../classics/session';
import { el } from '../shell/el';
import { strings } from '../strings';
import { partHeading } from './classics/recipe';
import { timeWords } from './cook-time-words';

const t = strings.cooktools;

const row = (id: string, key: string, line: LineView): HTMLElement => {
  const ticks = ticksOf(id);
  const item = el('li', 'cook-ready-line');
  const label = el('label', 'cook-ready-label choice');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = ticks.has(key);
  box.setAttribute('aria-label', t.tickLabel(line.name));
  box.addEventListener('change', () => {
    if (box.checked) ticks.add(key);
    else ticks.delete(key);
    item.classList.toggle('cook-ready-done', box.checked);
  });
  item.classList.toggle('cook-ready-done', box.checked);
  const written = line.amount ?? line.amountWord;
  label.append(box);
  if (written !== undefined) label.append(el('span', 'recipe-amount num', written));
  label.append(el('span', 'recipe-name', line.name));
  if (line.optional) label.append(el('span', 'muted', strings.classics.optional));
  item.append(label);
  return item;
};

const group = (
  id: string,
  prefix: string,
  heading: HTMLElement | undefined,
  lines: readonly LineView[],
) => {
  const box = el('section', 'cook-ready-group');
  if (heading !== undefined) box.append(heading);
  const list = el('ul', 'recipe-lines cook-ready-list');
  list.setAttribute('aria-label', heading?.textContent ?? t.readyTitle);
  list.append(...lines.map((line, i) => row(id, `${prefix}:${line.key ?? i}`, line)));
  box.append(list);
  return box;
};

/**
 * @param id - The dish or component being cooked; the ticks are kept under it.
 * @param components - The ingredient lines per component.
 * @param slots - A dish's own slots.
 * @param steps - The steps, for the total of their times.
 * @param onStart - "Start cooking".
 */
export const readyScreen = (
  id: string,
  components: readonly ComponentView[],
  slots: readonly LineView[],
  steps: readonly StepView[],
  onStart: () => void,
): HTMLElement => {
  const box = el('div', 'cook-ready');
  const heading = el('h2', 'cook-step-heading', t.readyTitle);
  heading.tabIndex = -1;
  box.append(heading, el('p', 'note-quiet', t.readyIntro));
  const seconds = steps.reduce((sum, s) => sum + (s.seconds ?? 0), 0);
  if (seconds > 0) box.append(el('p', 'cook-facts', t.readyTime(timeWords(seconds))));
  const plain = components.filter((c) => c.plain === true).flatMap((c) => c.lines);
  if (plain.length > 0) box.append(group(id, 'plain', undefined, plain));
  components.forEach((c, i) => {
    if (c.lines.length > 0 && c.plain !== true)
      box.append(group(id, `c${i}`, partHeading(c), c.lines));
  });
  if (slots.length > 0)
    box.append(group(id, 'slots', el('h3', undefined, strings.classics.dishHeading), slots));
  if (box.querySelector('li') === null) box.append(el('p', 'note-quiet', t.readyNone));
  const start = el('button', 'btn primary cook-ready-start', t.readyStart);
  start.type = 'button';
  start.addEventListener('click', onStart);
  const bar = el('div', 'cook-buttons cook-ready-buttons');
  bar.append(start);
  box.append(bar);
  return box;
};
