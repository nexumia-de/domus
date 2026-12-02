// What can be done with one person of a space: rename, merge into another person (someone who
// was added twice), remove. Merge and remove ask first and say how many personal records (ratings)
// they carry. See docs/persons.md.
import {
  countPersonalRecords,
  mergePersons,
  removePerson,
  renamePerson,
  type Person,
} from '@nexumia-de/hospes';
import { cleanName } from '../logic/names';
import { h } from '../dom';
import type { Ctx } from './context';
import { busy, button, buttonRow, textField } from './parts';

/**
 * One person as a panel that opens: rename, merge, remove.
 * @param done Runs after a change (the screen syncs the space and draws again).
 */
export async function personPanel(
  ctx: Ctx,
  spaceId: string,
  person: Person,
  others: readonly Person[],
  isDevice: boolean,
  done: () => Promise<void>,
): Promise<HTMLElement> {
  const { t } = ctx;
  const count = await countPersonalRecords(ctx.deps.store, { spaceId, personId: person.id });

  const name = textField(t.person.renameLabel, {
    value: person.name,
    testid: 'person-rename-input',
  });
  const error = h('p', { class: 'field-error', role: 'alert' });
  const save = h(
    'button',
    { type: 'submit', class: 'button', 'data-testid': 'person-rename' },
    t.person.rename,
  );
  const renameForm = h('form', { novalidate: true }, name.element, error, buttonRow(save));
  renameForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (cleanName(name.input.value) === undefined) {
      error.textContent = t.space.invalidName;
      name.input.focus();
      return;
    }
    void busy([save], async () => {
      await renamePerson(spaceId, person.id, name.input.value, ctx.deps);
      await done();
    });
  });

  const panel = h('details', { class: 'person-panel', 'data-testid': 'person-panel' });
  panel.append(
    h(
      'summary',
      {},
      h('span', {}, person.name),
      isDevice ? h('span', { class: 'hint' }, `· ${t.person.thisDevice}`) : null,
    ),
    renameForm,
  );

  // Merge and remove each open a question; the answer runs the change.
  const question = h('div', { class: 'confirm', hidden: true, 'data-testid': 'person-confirm' });
  const ask = (title: string, text: string, label: string, run: () => Promise<void>): void => {
    const confirmButton = button(label, () => void busy([confirmButton], run), {
      danger: true,
      testid: 'person-confirm-yes',
    });
    question.replaceChildren(
      h('h2', { tabindex: '-1' }, title),
      h('p', {}, text),
      buttonRow(
        button(t.common.cancel, () => (question.hidden = true), { testid: 'person-confirm-no' }),
        confirmButton,
      ),
    );
    question.hidden = false;
    question.querySelector<HTMLElement>('h2')?.focus();
  };

  const target = h('select', { 'data-testid': 'person-merge-target', id: `merge-${person.id}` });
  for (const other of others) target.append(h('option', { value: other.id }, other.name));
  const [first] = others;
  if (first) {
    const into = (): Person => others.find((o) => o.id === target.value) ?? first;
    // The question names one person; another choice closes it, so the answer never merges elsewhere.
    target.addEventListener('change', () => (question.hidden = true));
    panel.append(
      h(
        'div',
        { class: 'field' },
        h('label', { for: `merge-${person.id}` }, t.person.mergeInto),
        target,
      ),
      buttonRow(
        button(
          t.person.merge,
          () => {
            const chosen = into();
            ask(
              t.person.mergeTitle(person.name, chosen.name),
              t.person.mergeText(count),
              t.person.mergeConfirm,
              async () => {
                await mergePersons(spaceId, person.id, chosen.id, ctx.deps);
                await done();
              },
            );
          },
          { testid: 'person-merge' },
        ),
      ),
    );
  }
  panel.append(
    buttonRow(
      button(
        t.person.remove,
        () =>
          ask(
            t.person.removeTitle(person.name),
            t.person.removeText(count),
            t.person.removeConfirm,
            async () => {
              await removePerson(spaceId, person.id, ctx.deps);
              await done();
            },
          ),
        { danger: true, testid: 'person-remove' },
      ),
    ),
    question,
  );
  return panel;
}
