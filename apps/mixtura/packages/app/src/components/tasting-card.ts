// The tasting notes of a version: who wrote what, and the field for this person's own note
// (docs/tasting.md). Used on the spec screen, on one version and, as a list, in the history.
import { h } from '../dom';
import { householdHref } from '@nexumia-de/hospes';
import { strings } from '../strings';
import type { TastingLine } from '../tasting/state';
import { TASTING_MAX } from '../tasting/source';

export interface TastingCardVM {
  specId: string;
  notes: readonly TastingLine[];
  /** False in a shared space whose person this device has not chosen yet. */
  canWrite: boolean;
  spaceId: string;
}

/** What was typed and not saved yet, by version: a redraw (a sync, a toast) keeps it. */
const typed = new Map<string, string>();

/** The notes as a list, empty when there are none. */
export function tastingList(notes: readonly TastingLine[]): HTMLElement | null {
  if (notes.length === 0) return null;
  return h(
    'ul',
    { class: 'tasting-list', 'data-tasting-list': '' },
    ...notes.map((n) =>
      h(
        'li',
        { class: 'tasting-note' },
        h(
          'span',
          { class: 'tasting-author' },
          strings.tasting.author(n.mine ? strings.tasting.you : n.author),
        ),
        ' ',
        h('span', { class: 'tasting-text' }, n.text),
      ),
    ),
  );
}

export function tastingCard(
  vm: TastingCardVM | undefined,
  write: (specId: string, text: string) => void,
): HTMLElement | null {
  if (!vm) return null;
  const t = strings.tasting;
  const mine = vm.notes.find((n) => n.mine)?.text ?? '';
  const input = h('textarea', {
    class: 'input input--area',
    id: `tasting-${vm.specId}`,
    name: 'tasting',
    rows: 2,
    maxlength: TASTING_MAX,
    placeholder: t.placeholder,
    'data-tasting-input': '',
    oninput: (event) => typed.set(vm.specId, (event.target as HTMLTextAreaElement).value),
  });
  input.value = typed.get(vm.specId) ?? mine;
  const send = (text: string): void => {
    typed.delete(vm.specId);
    write(vm.specId, text);
  };
  return h(
    'section',
    { class: 'card tasting-card', 'aria-labelledby': 'tasting-title', 'data-tasting': '' },
    h('h2', { id: 'tasting-title' }, t.title),
    tastingList(vm.notes) ?? h('p', { class: 'note' }, t.none),
    vm.canWrite
      ? h(
          'div',
          { class: 'field' },
          h('label', { for: `tasting-${vm.specId}` }, t.label),
          input,
          h(
            'div',
            { class: 'tasting-actions' },
            h(
              'button',
              {
                type: 'button',
                class: 'btn btn--tonal',
                'data-action': 'tasting-save',
                onclick: () => send(input.value),
              },
              t.save,
            ),
            mine !== '' &&
              h(
                'button',
                {
                  type: 'button',
                  class: 'btn',
                  'data-action': 'tasting-clear',
                  onclick: () => send(''),
                },
                t.clear,
              ),
          ),
        )
      : h(
          'p',
          { class: 'note' },
          t.choosePerson,
          ' ',
          h('a', { class: 'line-link', href: householdHref(vm.spaceId) }, t.openHousehold),
        ),
  );
}
