// The technique screens: the list at #/techniques and a page at #/techniques/<id>.
import { techniques } from '../classics/content';
import { strings } from '../strings';
import { techniqueList } from './technique-list';
import { techniquePage } from './technique-page';

export const techniquesScreen = (param?: string): HTMLElement => {
  if (param === undefined) return techniqueList();
  // The techniques the loaded content has (a newer pack may add some), not only the shipped ones.
  const technique = techniques().find((x) => x.id === param);
  return technique === undefined
    ? techniqueList(strings.classics.techniques.unknown)
    : techniquePage(technique);
};
