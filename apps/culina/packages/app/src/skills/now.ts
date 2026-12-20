// The learning path as the notebook has it now: the techniques of the loaded content, the learned
// marks, the days dishes were cooked and the steps of every dish. Read when a screen is drawn.
import { techniques } from '../classics/content';
import { cookedDaysByKey } from '../dishes/cooked-days';
import { cookedByFamily, cookedDishes, learnedSkills, listDishes } from '../notebook';
import { practisingDishes } from '../techniques/dishes';
import { skillPath, type SkillPath } from './path';

export const skillPathNow = (): SkillPath =>
  skillPath(
    new Set(techniques().map((x) => x.id)),
    learnedSkills(),
    practisingDishes(),
    new Set(cookedDaysByKey(listDishes(), cookedByFamily(), cookedDishes().shipped).keys()),
  );
