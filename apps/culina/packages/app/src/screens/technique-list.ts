// The Skills screen, #/techniques: the techniques in the stages of the learning path
// (src/skills/path.ts), each with where the cook stands (learned, practised in n dishes, new), a
// line per stage ("3 of 7") and, under the skill to practise next, up to three dishes to practise
// it with. Derived each time; nothing is stored but the learned mark. It sits under Mine.
import { pickText } from '@culina/engine';
import { currentLang } from '../classics/lang';
import { techniques } from '../classics/content';
import { PRACTISE_WITH, type SkillRow } from '../skills/path';
import { skillPathNow } from '../skills/now';
import { hashFor, NAV_ROUTE } from '../router';
import { el } from '../shell/el';
import { pageHead } from '../shell/page-head';
import { strings } from '../strings';

const t = strings.classics.techniques;

const stateText = (skill: SkillRow): string =>
  skill.state === 'learned'
    ? t.stateLearned
    : skill.state === 'practised'
      ? t.statePractised(skill.practised)
      : t.stateNew;

export const techniqueList = (note?: string): HTMLElement => {
  const lang = currentLang();
  const screen = el('section', 'screen technique-list');
  const path = skillPathNow();
  const names = new Map(techniques().map((x) => [x.id, pickText(x.name, lang)]));
  pageHead({
    title: t.title,
    back: { label: strings.notebook.backToMine, href: hashFor(NAV_ROUTE.mine) },
  });
  if (note !== undefined) screen.append(el('p', 'note-quiet', note));
  screen.append(el('p', 'note-quiet', t.listIntro));
  for (const stage of path.stages) {
    if (stage.total === 0) continue;
    const head = el('h2', 'technique-stage-heading', t.stageNames[stage.id]);
    const progress = el(
      'span',
      'note-quiet technique-stage-progress',
      t.stageProgress(stage.done, stage.total),
    );
    head.append(' ', progress);
    const list = el('ul', 'rows');
    list.setAttribute('aria-label', t.stageNames[stage.id]);
    for (const skill of stage.skills) {
      const link = el('a', 'row-link technique-row');
      link.href = hashFor('techniques', skill.id);
      link.dataset['state'] = skill.state;
      link.append(el('span', 'technique-name', names.get(skill.id) ?? skill.id));
      link.append(el('span', 'note-quiet technique-count', stateText(skill)));
      if (skill.state === 'learned')
        link.append(el('span', 'note-quiet technique-learned-mark', t.learnedMark));
      const item = el('li');
      item.append(link);
      if (path.next?.id === skill.id && path.next.dishes.length > 0) {
        item.dataset['next'] = 'true';
        const practise = el(
          'p',
          'note-quiet technique-practise',
          `${t.nextMark} · ${t.practiseWith}`,
        );
        const dishes = el('ul', 'technique-practise-list');
        for (const dish of path.next.dishes.slice(0, PRACTISE_WITH)) {
          const a = el('a', 'row-link technique-practise-dish', dish.name);
          a.href = dish.href;
          const row = el('li');
          row.append(a);
          dishes.append(row);
        }
        item.append(practise, dishes);
      }
      list.append(item);
    }
    screen.append(head, list);
  }
  return screen;
};
