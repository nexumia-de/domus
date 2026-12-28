import type { Action, Route } from '../router';
import { classicsScreen } from './classics/classics-list';
import { historyScreen } from './history';
import { importScreen } from './import/import-screen';
import { cookClassicScreen, cookComponentScreen, cookDishScreen } from './component-cook';
import { componentsScreen } from './components';
import { cookScreen } from './cook/cook-screen';
import { cookListScreen } from './cook/cook-list';
import { browseScreen } from './cook/browse-screen';
import { cookingNowScreen } from './cook/cooking-now';
import { randomDishScreen } from './dish-random';
import { classicScreen } from './dish-detail';
import { dishesScreen } from './dishes';
import { componentEditor } from './editor/component-editor';
import { dishEditor } from './editor/dish-editor';
import { ratiosScreen } from './ratios';
import { settingsScreen } from './settings';
import { techniquesScreen } from './techniques';
import { varietyScreen } from './variety';
import { stockAddScreen } from './stock/stock-add';
import { staplesScreen } from './stock/staples-setup';
import { stockEditScreen } from './stock/stock-edit';
import { stockScreen } from './stock/stock-screen';

const SCREENS: Record<Route, (param?: string) => HTMLElement> = {
  classics: classicsScreen,
  classic: classicScreen,
  ratios: ratiosScreen,
  techniques: techniquesScreen,
  variety: () => varietyScreen(),
  components: componentsScreen,
  dishes: dishesScreen,
  // #/cook/use-up is replaced by #/cook before a screen is drawn (cookRedirect in main.ts).
  cook: () => cookListScreen(),
  browse: () => browseScreen(),
  stock: stockScreen,
  settings: settingsScreen,
};

const EDITORS: Partial<Record<Route, (id?: string) => HTMLElement>> = {
  components: componentEditor,
  dishes: dishEditor,
};

export const renderScreen = (route: Route, param?: string, action?: Action): HTMLElement => {
  if (action === 'cook' && route === 'classic') return cookClassicScreen(param);
  if (action === 'cook' && route === 'components') return cookComponentScreen(param);
  if (action === 'cook' && route === 'dishes') return cookDishScreen(param);
  if (action === 'random' && route === 'dishes') return randomDishScreen();
  if (action === 'import' && route === 'settings') return importScreen();
  if (route === 'cook' && action === 'with') return cookScreen(param);
  if (route === 'cook' && action === 'have') return cookingNowScreen('have');
  if (route === 'cook' && action === 'now') return cookingNowScreen('cooking');
  if (route === 'stock' && action === 'add') return stockAddScreen();
  if (route === 'stock' && action === 'staples') return staplesScreen();
  if (route === 'stock' && action === 'edit') return stockEditScreen(param);
  if (action === 'history' && (route === 'components' || route === 'dishes')) {
    return historyScreen(route, param);
  }
  return action === undefined ? SCREENS[route](param) : (EDITORS[route] ?? SCREENS[route])(param);
};
