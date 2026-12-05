// Every dish with the techniques its steps name: the shipped dishes and frames as the cook
// chose them (`dishClassics`), and the dishes of the notebook with the steps of their components
// as cooking reads them. Read when a technique screen is drawn, never stored.
import { dishEntries } from '../browse/entries';
import { dishClassics } from '../classics/content';
import { dishParts } from '../components/steps-view';
import { listDishes, notebook } from '../notebook';
import { techniquesOfSteps, type PractisingDish } from './practising';

/** Nothing is read as ready in stock: a technique counts however the dish is cooked today. */
const NOTHING_READY = { fromStock: () => '' };

export const practisingDishes = (): PractisingDish[] => {
  const nb = notebook();
  const own = new Map(listDishes().map((d) => [d.id, d]));
  const shipped = new Map(dishClassics().map((c) => [c.id, c]));
  return dishEntries().flatMap((entry): PractisingDish[] => {
    if (entry.origin === 'shipped') {
      const classic = shipped.get(entry.id);
      if (classic === undefined) return [];
      const steps = (classic.components ?? []).flatMap((c) => c.steps ?? []);
      return [{ entry, techniques: techniquesOfSteps(steps) }];
    }
    const dish = own.get(entry.id);
    if (dish === undefined) return [];
    const parts = dishParts(nb, dish, dish.portions ?? 1, NOTHING_READY);
    return [{ entry, techniques: techniquesOfSteps(parts.flatMap((p) => p.steps)) }];
  });
};
