// "Something off?": a button that opens a sheet (a modal <dialog> in the look of the filter of Dishes
// sheet) with short fixes for a dish that went wrong, one problem per disclosure. The fixes are
// cooking/rescue-data.ts, the project's own judgement (docs/rescue.md); the sheet shows no origin.
import { RESCUE } from '../cooking/rescue-data';
import { currentLang } from '../classics/lang';
import { icon } from '../icons/icons';
import { el } from '../shell/el';
import { strings } from '../strings';
import { nextId } from './fields';

const t = strings.cooktools;

/** The button and its sheet; the sheet goes where the button goes, so leaving the page drops it. */
export const rescueButton = (): HTMLElement => {
  const lang = currentLang();
  const wrap = el('div', 'cook-rescue');
  const open = el('button', 'btn quiet cook-rescue-open', t.rescueButton);
  open.type = 'button';
  const dialog = el('dialog', 'filter-sheet cook-rescue-sheet');
  const heading = el('h2', 'filter-sheet-title', t.rescueTitle);
  heading.id = nextId('cook-rescue');
  dialog.setAttribute('aria-labelledby', heading.id);
  const cross = el('button', 'btn quiet icon-btn filter-sheet-close');
  cross.type = 'button';
  cross.setAttribute('aria-label', strings.browse.sheetClose);
  cross.title = strings.browse.sheetClose;
  cross.append(icon('close'));
  const head = el('div', 'filter-sheet-head');
  head.append(heading, cross);
  const body = el('div', 'filter-sheet-body cook-rescue-body');
  body.append(el('p', 'note-quiet', t.rescueIntro));
  for (const item of RESCUE) {
    const more = el('details', 'cook-rescue-case');
    more.dataset.rescue = item.id;
    more.append(el('summary', undefined, item.title[lang]));
    const list = el('ul', 'cook-rescue-lines');
    list.append(...item.lines[lang].map((line) => el('li', undefined, line)));
    more.append(list);
    body.append(more);
  }
  dialog.append(head, body);
  const close = (): void => {
    if (dialog.open) dialog.close();
  };
  cross.addEventListener('click', close);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });
  open.addEventListener('click', () => {
    if (!dialog.open) dialog.showModal();
  });
  wrap.append(open, dialog);
  return wrap;
};
