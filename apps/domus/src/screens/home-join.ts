// Joining from Home: one button that opens the form for the pasted invite link. The form is
// closed until then, so "Join with a link" is on the page once.
import { h } from '../dom';
import { fragmentOf, parseInviteText } from '../logic/invite';
import type { Ctx } from './context';
import { buttonRow, textField, uid } from './parts';

export interface HomeJoin {
  /** The button that opens and closes the form; the caller places it. */
  toggle: HTMLButtonElement;
  form: HTMLFormElement;
}

export function homeJoin(ctx: Ctx): HomeJoin {
  const { t } = ctx;
  const id = uid('join');
  const form = h('form', {
    id,
    class: 'join-form',
    novalidate: true,
    hidden: true,
    'aria-label': t.home.joinTitle,
    'data-testid': 'join-form',
  });
  const field = textField(t.home.joinLabel, {
    hint: t.home.joinHint,
    inputmode: 'url',
    testid: 'join-input',
  });
  const problem = h('p', { class: 'field-error', role: 'alert', 'data-testid': 'join-problem' });
  const submit = h('button', { type: 'submit', class: 'button' }, t.home.joinButton);
  form.append(field.element, problem, buttonRow(submit));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const parsed = parseInviteText(field.input.value);
    if (!parsed.ok) {
      problem.textContent = t.join.errors[parsed.error];
      field.input.focus();
      return;
    }
    const fragment = fragmentOf(field.input.value);
    field.input.value = '';
    ctx.go(fragment);
  });

  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'button',
      'aria-expanded': 'false',
      'aria-controls': id,
      'data-testid': 'join-open',
    },
    t.home.join,
  );
  toggle.addEventListener('click', () => {
    form.hidden = !form.hidden;
    toggle.setAttribute('aria-expanded', String(!form.hidden));
    if (!form.hidden) {
      field.input.focus();
      field.input.scrollIntoView({ block: 'center' });
    }
  });
  return { toggle, form };
}
