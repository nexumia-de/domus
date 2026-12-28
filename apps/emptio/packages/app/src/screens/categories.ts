// The categories of the shown space: rename (a tap on the row), show or hide (a switch), add
// and remove.
import { OTHER_CATEGORY } from '@nexumia-de/list';
import { drawIcon } from '@nexumia-de/hospes/frame';
import { button, h } from '../dom';
import { PENCIL_ICON, TRASH_ICON } from '../icons';
import { addCategory, removeCategory, renameCategory, setCategoryHidden } from '../list/actions';
import { categoriesOf, type Category } from '../list/categories';
import { hashFor } from '../router';
import type { Ctx, Screen } from './context';

export function categoriesScreen(ctx: Ctx): Screen {
  const { app, t } = ctx;
  const list = h('ul', { class: 'categories' });
  /** The category whose name is being typed; the list is not redrawn under it. */
  let renaming: string | undefined;

  const failed = (done: unknown): void => {
    if (done === undefined) ctx.say(t.failure.write);
  };

  function row(category: Category): HTMLElement {
    if (renaming === category.id) {
      const input = h('input', {
        class: 'field',
        type: 'text',
        maxlength: 80,
        value: category.name,
        'aria-label': t.categories.nameOf(category.name),
      });
      const form = h(
        'form',
        { class: 'category-rename', novalidate: true },
        input,
        h('button', { type: 'submit', class: 'primary' }, t.categories.save),
        button(t.categories.cancel, () => {
          renaming = undefined;
          refocus = { id: category.id, part: 'name' };
          draw();
        }),
      );
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        renaming = undefined;
        refocus = { id: category.id, part: 'name' };
        void app
          .act((deps, spaceId) =>
            renameCategory(deps, spaceId, category.id, input.value, category.starting).then(
              () => true,
            ),
          )
          .then((done) => {
            failed(done);
            // An unchanged name changes nothing, so no update draws the row again.
            draw();
          });
      });
      queueMicrotask(() => input.focus());
      return h('li', { class: 'category' }, form);
    }
    // A tap on the row renames; a switch shows or hides a starting category, an own one has
    // Remove (a bin); the last one has neither. As the native page: one control column, no ragged
    // rows (issue 103).
    const name = h(
      'button',
      {
        type: 'button',
        class: 'category-name',
        'aria-label': t.categories.renameOf(category.name),
        'data-category': category.id,
        'data-part': 'name',
      },
      h('span', { class: 'category-label' }, category.name),
      category.hidden ? h('span', { class: 'tag' }, t.categories.hidden) : null,
      drawIcon(PENCIL_ICON),
    );
    name.addEventListener('click', () => {
      renaming = category.id;
      draw();
    });
    return h(
      'li',
      { class: category.hidden ? 'category category-hidden' : 'category' },
      name,
      category.id === OTHER_CATEGORY
        ? null
        : category.starting
          ? shownSwitch(category)
          : removeButton(category),
    );
  }

  /** An own category's Remove: a bin as narrow as a switch, so the names keep their width. */
  function removeButton(category: Category): HTMLElement {
    const remove = h(
      'button',
      {
        type: 'button',
        class: 'danger category-remove',
        title: t.categories.remove,
        'aria-label': t.categories.removeOf(category.name),
        'data-category': category.id,
        'data-part': 'remove',
      },
      drawIcon(TRASH_ICON),
    );
    remove.addEventListener('click', () => {
      void app
        .act((deps, spaceId) => removeCategory(deps, spaceId, category.id).then(() => true))
        .then((done) => {
          if (done === undefined) return ctx.say(t.failure.write);
          ctx.say(t.categories.removed(category.name));
        });
    });
    return remove;
  }

  function shownSwitch(category: Category): HTMLElement {
    const shown = h('input', {
      type: 'checkbox',
      role: 'switch',
      class: 'switch',
      checked: !category.hidden,
      'aria-label': t.categories.shownOf(category.name),
      'data-category': category.id,
      'data-part': 'shown',
    });
    shown.addEventListener('change', () => {
      void app
        .act((deps, spaceId) =>
          setCategoryHidden(deps, spaceId, category.id, !shown.checked).then(() => true),
        )
        .then(failed);
    });
    return shown;
  }

  /** The control that gets the focus after the next redraw, by category and part. */
  let refocus: { id: string; part: string } | undefined;

  function draw(): void {
    // The rows are made again: the focus goes back to the same control of the same category.
    const active = document.activeElement;
    const was = active instanceof HTMLElement && list.contains(active) ? active.dataset : undefined;
    const keep =
      refocus ??
      (was?.category !== undefined && was.part !== undefined
        ? { id: was.category, part: was.part }
        : undefined);
    refocus = undefined;
    // The place of the focused row, for a category that is gone after the redraw (removed here
    // or on another device): the row that takes its place gets the focus (issue 125).
    const place = keep === undefined ? -1 : rowIndexOf(keep.id);
    const categories = categoriesOf(app.state().changes, ctx.lang, t.categories.unnamed);
    list.replaceChildren(...categories.map(row));
    if (keep === undefined) return;
    const same = list.querySelector<HTMLElement>(
      `[data-category="${CSS.escape(keep.id)}"][data-part="${keep.part}"]`,
    );
    if (same !== null) return same.focus();
    const rows = list.querySelectorAll<HTMLElement>('[data-part="name"]');
    (rows[Math.min(place, rows.length - 1)] ?? name).focus();
  }

  /** The position of a category's row in the list as drawn; -1 when it has none. */
  function rowIndexOf(id: string): number {
    return [...list.querySelectorAll<HTMLElement>('[data-part="name"]')].findIndex(
      (control) => control.dataset.category === id,
    );
  }

  const name = h('input', {
    id: 'new-category',
    class: 'field',
    type: 'text',
    maxlength: 80,
    autocomplete: 'off',
  });
  const form = h(
    'form',
    { class: 'add-row', novalidate: true },
    name,
    h('button', { type: 'submit', class: 'primary' }, t.categories.add),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void app
      .act((deps, spaceId) => addCategory(deps, spaceId, name.value))
      .then((done) => {
        if (done === undefined) return ctx.say(t.failure.write);
        if (done !== null) name.value = '';
      });
  });

  const node = h(
    'div',
    { class: 'screen screen-categories' },
    h('p', { class: 'muted' }, t.categories.intro),
    // Before the list, which is longer than a phone's screen (issue 163).
    h('p', {}, h('a', { class: 'plain-link', href: hashFor.words }, t.words.open)),
    list,
    h('label', { class: 'form-label', for: 'new-category' }, t.categories.addLabel),
    form,
  );
  draw();
  return {
    node,
    title: () => t.categories.title,
    update() {
      if (renaming === undefined) draw();
    },
  };
}
