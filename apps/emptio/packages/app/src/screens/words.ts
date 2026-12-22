// The words that give a new entry its category (issue 163): the household's own can be added,
// moved to another category (added again) and removed; the built-in ones are shown to be read.
import { drawIcon } from '@nexumia-de/hospes/frame';
import { wordKey } from '@nexumia-de/list';
import { h } from '../dom';
import { TRASH_ICON } from '../icons';
import { categoriesOf } from '../list/categories';
import { builtInWords, categoryNow, ownWords, removeWord, setWord } from '../list/words';
import type { Ctx, Screen } from './context';

export function wordsScreen(ctx: Ctx): Screen {
  const { app, t } = ctx;
  const word = h('input', {
    id: 'new-word',
    class: 'field',
    type: 'text',
    maxlength: 80,
    autocomplete: 'off',
    'aria-describedby': 'word-now',
  });
  const category = h('select', { class: 'field' });
  /** The person chose a category; until then the choice follows what the word is recognised as. */
  let chosen = false;
  const now = h('p', { id: 'word-now', class: 'muted word-now', 'aria-live': 'polite' });
  const own = h('ul', { class: 'words' });
  const builtIn = h('div', {});

  const categories = () => categoriesOf(app.state().changes, ctx.lang, t.categories.unnamed);

  function drawNow(): void {
    const found = categoryNow(word.value, app.state(), categories());
    now.textContent = found === undefined ? '' : t.words.now(found.name);
    if (!chosen && found !== undefined) category.value = found.id;
  }

  /** The categories to choose from; the choice stays where it still exists. */
  function drawChoices(): void {
    const was = category.value;
    const shown = categories().filter((c) => !c.hidden);
    category.replaceChildren(...shown.map((c) => h('option', { value: c.id }, c.name)));
    if (shown.some((c) => c.id === was)) category.value = was;
    else chosen = false;
  }

  function drawOwn(): void {
    // The rows are made again: the focus goes back to the same word's button, or to the row that
    // took the place of a removed one.
    const buttons = () => [...own.querySelectorAll<HTMLButtonElement>('button')];
    const at = buttons().findIndex((b) => b === document.activeElement);
    const focused = buttons()[at]?.dataset.word;
    const all = ownWords(app.state().words, categories());
    own.replaceChildren(
      ...(all.length === 0 ? [h('li', { class: 'muted' }, t.words.none)] : []),
      ...all.map(({ word: text, category: { id, name } }) => {
        const remove = h(
          'button',
          {
            type: 'button',
            class: 'danger category-remove',
            title: t.words.remove,
            'aria-label': t.words.removeOf(text),
            'data-word': text,
          },
          drawIcon(TRASH_ICON),
        );
        remove.addEventListener('click', () => {
          void app
            .act((deps, spaceId) => removeWord(deps, spaceId, text).then(() => true))
            .then((done) => {
              if (done === undefined) return ctx.say(t.failure.write);
              ctx.say(t.words.removed(text), {
                label: t.list.undo,
                run: () =>
                  void app.act((deps, spaceId) =>
                    setWord(deps, spaceId, id, text, { ifFree: true }),
                  ),
              });
            });
        });
        return h(
          'li',
          { class: 'word' },
          h('span', { class: 'word-text' }, text, h('span', { class: 'word-category' }, name)),
          remove,
        );
      }),
    );
    if (at < 0) return;
    const rows = buttons();
    const next =
      rows.find((b) => b.dataset.word === focused) ?? rows[Math.min(at, rows.length - 1)];
    (next ?? word).focus();
  }

  function drawBuiltIn(): void {
    // What is open stays open, and the focus on its heading.
    const open = new Set(
      [...builtIn.querySelectorAll<HTMLElement>('details[open]')].map((d) => d.dataset.category),
    );
    const focused = document.activeElement?.closest<HTMLElement>('.built-in')?.dataset.category;
    builtIn.replaceChildren(
      ...builtInWords(app.state().words, categories(), ctx.lang).map(({ category: c, words }) =>
        h(
          'details',
          { class: 'built-in', 'data-category': c.id, open: open.has(c.id) },
          h('summary', {}, c.name),
          h('p', { class: 'muted' }, words.join(', ')),
        ),
      ),
    );
    if (focused !== undefined) {
      builtIn
        .querySelector<HTMLElement>(`[data-category="${CSS.escape(focused)}"] summary`)
        ?.focus();
    }
  }

  let drawn = '';
  function update(): void {
    // A cycle that only changes the sync status draws nothing here.
    const { changes, words } = app.state();
    const signature = JSON.stringify([changes, words]);
    if (signature !== drawn) {
      drawn = signature;
      drawChoices();
      drawOwn();
      drawBuiltIn();
    }
    drawNow();
  }

  word.addEventListener('input', drawNow);
  category.addEventListener('change', () => {
    chosen = true;
  });
  const form = h(
    'form',
    { class: 'word-form', novalidate: true },
    h('label', { class: 'form-label', for: 'new-word' }, t.words.addLabel),
    word,
    now,
    h(
      'label',
      { class: 'form-field' },
      h('span', { class: 'form-label' }, t.words.category),
      category,
    ),
    h('button', { type: 'submit', class: 'primary' }, t.words.add),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (wordKey(word.value) === '') {
      ctx.say(t.words.needed);
      return word.focus();
    }
    const id = category.value;
    const name = categories().find((c) => c.id === id)?.name ?? t.categories.unnamed;
    void app
      .act((deps, spaceId) => setWord(deps, spaceId, id, word.value))
      .then((stored) => {
        if (stored === undefined) return ctx.say(t.failure.write);
        if (stored === null) return ctx.say(t.words.gone);
        word.value = '';
        chosen = false;
        drawNow();
        word.focus();
        ctx.say(t.words.added(stored, name));
      });
  });

  const node = h(
    'div',
    { class: 'screen screen-words' },
    h('p', { class: 'muted' }, t.words.intro),
    form,
    h('h2', {}, t.words.own),
    own,
    h('h2', {}, t.words.builtIn),
    h('p', { class: 'muted' }, t.words.builtInIntro),
    builtIn,
  );
  update();
  return { node, title: () => t.words.title, update };
}
