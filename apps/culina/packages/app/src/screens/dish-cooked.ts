// The date a dish was cooked, on the page of a dish, own or shipped (docs/behaviour.md#the-date-a-dish-was-cooked):
// "Last cooked: 18 Nov 2026" or that none is kept, "Cooked today" and, while a day is kept, "Clear
// the date". The day is the dish's (its family's), whichever version is on screen. After either
// action the box is drawn again and the status line, which says what was done, takes the focus.
import type { FavouriteOrigin } from '@culina/engine';
import { clearCooked, clearVerdict, cookedOn, markCooked } from '../notebook';
import { formatDate } from '../shared/locale';
import { el } from '../shell/el';
import { strings } from '../strings';
import { storeText } from './editor/store-text';
import { verdictLine, verdictPrompt } from './dish-verdict';

const t = strings.dishes;

export const cookedSection = (origin: FavouriteOrigin, dishId: string): HTMLElement => {
  const box = el('section', 'dish-cooked');
  let message: string | undefined;
  let busy = false;
  let asking = false;

  const act = (work: () => Promise<{ ok: boolean; text: string }>): void => {
    if (busy) return;
    busy = true;
    void work().then((done) => {
      busy = false;
      message = done.text;
      draw(true);
    });
  };

  function draw(moveFocus: boolean): void {
    const date = cookedOn(origin, dishId);
    const line = el(
      'p',
      'muted dish-cooked-line',
      date === undefined ? t.cookedNone : t.cookedLine(formatDate(date)),
    );
    const actions = el('div', 'actions dish-cooked-actions');
    const today = el('button', 'btn quiet dish-cooked-today', t.cookedToday);
    today.type = 'button';
    today.addEventListener('click', () =>
      act(async () => {
        const done = await markCooked(origin, dishId);
        asking = done.ok;
        return done.ok
          ? { ok: true, text: t.cookedKept(formatDate(done.date)) }
          : { ok: false, text: storeText(done.error.code) };
      }),
    );
    actions.append(today);
    if (date !== undefined) {
      const clear = el('button', 'btn quiet dish-cooked-clear', t.cookedClear);
      clear.type = 'button';
      clear.addEventListener('click', () =>
        act(async () => {
          const done = await clearCooked(origin, dishId);
          return done.ok
            ? { ok: true, text: t.cookedCleared }
            : { ok: false, text: storeText(done.error.code) };
        }),
      );
      actions.append(clear);
    }
    const status = el('p', 'note-quiet dish-cooked-status');
    status.setAttribute('role', 'status');
    status.tabIndex = -1;
    status.textContent = message ?? '';
    message = undefined;
    const last = verdictLine(origin, dishId);
    const verdict = el('div', 'dish-verdict');
    if (asking) {
      verdict.append(
        verdictPrompt(origin, dishId, (text, kept) => {
          asking = false;
          message = kept ? text : undefined;
          draw(true);
        }),
      );
    } else {
      verdict.append(el('p', 'muted dish-verdict-line', last ?? t.verdictNoneYet));
      const change = el(
        'button',
        'btn quiet dish-verdict-change',
        last === undefined ? t.verdictGive : t.verdictChange,
      );
      change.type = 'button';
      change.addEventListener('click', () => {
        asking = true;
        draw(false);
        box.querySelector<HTMLElement>('.verdict-note')?.focus();
      });
      const row = el('div', 'actions dish-verdict-actions', undefined);
      row.append(change);
      if (last !== undefined) {
        const remove = el('button', 'btn quiet dish-verdict-remove', t.verdictRemove);
        remove.type = 'button';
        remove.addEventListener('click', () =>
          act(async () => {
            const done = await clearVerdict(origin, dishId);
            return done.ok
              ? { ok: true, text: t.verdictRemoved }
              : { ok: false, text: storeText(done.error.code) };
          }),
        );
        row.append(remove);
      }
      verdict.append(row);
    }
    box.replaceChildren(line, actions, verdict, status);
    if (moveFocus) status.focus();
  }

  draw(false);
  return box;
};
