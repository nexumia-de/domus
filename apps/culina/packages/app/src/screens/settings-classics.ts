// Settings for the classics: the skills marked as learned, each with "Teach again". The language
// of the whole app (its texts, the dishes and the notes) is the frame's choice on the settings page.
import { pickText } from '@culina/engine';
import { techniques } from '../classics/content';
import { currentLang } from '../classics/lang';
import { learnedSkills, setLearned } from '../notebook';
import { el } from '../shell/el';
import { strings } from '../strings';
import { storeText } from './editor/store-text';

const t = strings.classics;

const skillsSection = (): HTMLElement => {
  const section = el('section', 'skills-section');
  const status = el('p', 'note-quiet');
  status.setAttribute('role', 'status');
  status.tabIndex = -1;
  const list = el('ul', 'rows skill-list');
  list.setAttribute('aria-label', t.skillsListLabel);
  const none = el('p', 'note-quiet skills-none', t.skillsNone);
  const names = new Map(techniques().map((x) => [x.id, pickText(x.name, currentLang())]));
  const draw = (): void => {
    const ids = [...learnedSkills()].sort();
    none.hidden = ids.length > 0;
    list.hidden = ids.length === 0;
    list.replaceChildren(
      ...ids.map((id) => {
        const name = names.get(id) ?? id;
        const item = el('li', 'skill-row');
        item.dataset.technique = id;
        const button = el('button', 'btn quiet', t.teachAgain);
        button.type = 'button';
        button.setAttribute('aria-label', t.teachAgainLabel(name));
        button.addEventListener('click', () => {
          void setLearned(id, false).then((done) => {
            status.textContent = done.ok ? t.taughtAgain(name) : storeText(done.error.code);
            draw();
            status.focus();
          });
        });
        item.append(el('span', 'skill-name', name), button);
        return item;
      }),
    );
  };
  draw();
  section.append(el('h2', undefined, t.skillsHeading), none, list, status);
  return section;
};

/** The part of the settings that belongs to the classics (the language is the frame's, settings.ts). */
export const classicsSettings = (): HTMLElement => skillsSection();
