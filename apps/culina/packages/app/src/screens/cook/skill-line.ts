// One quiet line under the ideas of Today: the skill to practise next and a dish to practise it
// with (src/skills/path.ts). Nothing when every skill is learned or none can be practised.
import { pickText } from '@culina/engine';
import { techniques } from '../../classics/content';
import { currentLang } from '../../classics/lang';
import { el } from '../../shell/el';
import { skillPathNow } from '../../skills/now';
import { strings } from '../../strings';

const t = strings.classics.techniques;

export const skillLine = (): { element: HTMLElement; update: () => void } => {
  const element = el('p', 'note-quiet cook-skill');
  element.hidden = true;
  const update = (): void => {
    const next = skillPathNow().next;
    const technique = techniques().find((x) => x.id === next?.id);
    const dish = next?.dishes[0];
    element.hidden = technique === undefined || dish === undefined;
    if (technique === undefined || dish === undefined) return element.replaceChildren();
    // One link, to the dish: the line is a touch target of its own.
    const link = el(
      'a',
      'row-link cook-skill-dish',
      `${t.nextSkill} ${pickText(technique.name, currentLang())} · ${t.tryDish} ${dish.name}`,
    );
    link.href = dish.href;
    element.replaceChildren(link);
  };
  return { element, update };
};
