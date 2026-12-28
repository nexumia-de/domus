// "Save as my variation" and "My variations" on the page of a shipped dish
// (docs/behaviour.md#my-variation): a button that opens the name in place, offered as the dish's
// name with the chosen options, and the own dishes already based on this one with their verdicts.
// The one action that stores a frame's choice; the choice itself still lasts while the app is open.
import { pickText, wantedLines } from '@culina/engine';
import type { Classic, Lang } from '@culina/engine';
import { withChoices } from '../../classics/choices';
import { classicOf } from '../../classics/content';
import { NAME_MAX, variationName, variationsOn } from '../../classics/variation';
import { listDishes } from '../../notebook';
import type { DishRecord } from '../../records';
import { hashFor } from '../../router';
import { el } from '../../shell/el';
import { showToast } from '../../shell/toast';
import { strings } from '../../strings';
import { verdictLine } from '../dish-verdict';
import { nextId } from '../fields';
import { saveCopy } from './finish';

const t = strings.classics.variation;

const listOf = (classic: Classic): HTMLElement[] => {
  const variations = variationsOn(listDishes(), classic.id);
  if (variations.length === 0) return [];
  const heading = el('h2', undefined, t.heading);
  heading.id = 'my-variations-heading';
  const list = el('ul', 'rows my-variations');
  list.setAttribute('aria-labelledby', heading.id);
  for (const dish of variations) {
    const item = el('li');
    const a = el('a', 'entry-row row-link');
    a.href = hashFor('dishes', dish.id);
    a.append(el('span', 'entry-name', dish.name));
    const verdict = verdictLine('own', dish.id);
    if (verdict !== undefined) a.append(el('span', 'entry-meta', verdict));
    item.append(a);
    list.append(item);
  }
  return [heading, list];
};

/**
 * The block of one dish page. The form is made once and put into every new drawing, so that a
 * redraw (the portions, a choice, the names loaded) keeps what was typed and the focus; a name the
 * cook did not touch follows the choice.
 *
 * @returns What draws the block again.
 */
export const variationBlock = (
  classic: Classic,
  portions: () => number,
  lang: Lang,
): (() => HTMLElement[]) => {
  // A dish with an ingredient the catalogue lacks cannot be copied, as Keep.
  const can = wantedLines(classic).length === 0;
  const box = el('div', 'variation-save');
  const open = el('button', 'btn quiet variation-open', t.save);
  open.type = 'button';
  const form = el('form', 'variation-form');
  form.hidden = true;
  const field = el('input', 'field');
  field.type = 'text';
  field.maxLength = NAME_MAX;
  field.autocomplete = 'off';
  field.id = nextId('variation-name');
  const label = el('label', 'field-label', t.nameLabel);
  label.htmlFor = field.id;
  const actions = el('div', 'actions');
  const save = el('button', 'btn primary keep-button', t.confirm);
  save.type = 'submit';
  const cancel = el('button', 'btn quiet', t.cancel);
  cancel.type = 'button';
  actions.append(save, cancel);
  form.append(label, field, actions);
  const status = el('p', 'note-quiet');
  status.setAttribute('role', 'status');
  box.append(open, form, status);

  let typed = false;
  const show = (on: boolean): void => {
    form.hidden = !on;
    open.hidden = on;
    status.textContent = '';
  };
  open.addEventListener('click', () => {
    typed = false;
    field.value = variationName(classic, lang);
    show(true);
    field.focus();
    field.select();
    // Save must not stay behind the bar with "Cook step by step".
    form.scrollIntoView({ block: 'center' });
  });
  cancel.addEventListener('click', () => {
    show(false);
    open.focus();
  });
  field.addEventListener('input', () => (typed = true));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = field.value.trim();
    if (name === '') {
      status.textContent = t.needsName;
      field.focus();
      return;
    }
    saveCopy(withChoices(classic), portions(), lang, '.variation-save', {
      variation: { name },
      onKept: () => showToast(t.saved(name)),
    });
  });

  return () => {
    const focused = document.activeElement;
    if (!typed) field.value = variationName(classic, lang);
    // Moving a node takes its focus: given back once the page has the new drawing.
    if (focused instanceof HTMLElement && box.contains(focused))
      queueMicrotask(() => focused.focus());
    return [...(can ? [box] : []), ...listOf(classic)];
  };
};

/** "Based on: <frame>" on the page of an own dish; nothing when the app does not ship it any more. */
export const basedOnLine = (dish: DishRecord, lang: Lang): HTMLElement[] => {
  const classic = dish.basedOn === undefined ? undefined : classicOf(dish.basedOn);
  if (classic === undefined) return [];
  const line = el('p', 'based-on', `${t.basedOn} `);
  const link = el('a', 'touch-link family-link', pickText(classic.name, lang));
  link.href = hashFor('classic', classic.id);
  line.append(link);
  return [line];
};
