// My dishes under Mine: the list (dishes-pane.ts), and the detail of an own dish beside it or as
// its own screen.
import { getDish, notebook } from '../notebook';
import { strings } from '../strings';
import { dishDetail } from './dish-detail';
import { dishesExtras, dishesPane } from './dishes-pane';
import { notebookScreen } from './notebook-screen';

export const dishesScreen = (param?: string): HTMLElement =>
  notebookScreen(
    {
      route: 'dishes',
      pane: (options) => dishesPane({ ...options, currentOrigin: 'own' }),
      detail: (id) => {
        const dish = getDish(id);
        return dish === undefined ? undefined : dishDetail(notebook(), dish);
      },
      unknown: strings.dishes.unknown,
      chooseOne: strings.dishes.chooseOne,
      extras: dishesExtras(),
    },
    param,
  );
