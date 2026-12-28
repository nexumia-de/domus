// What the quick entry offers to tick: the notebook's own ingredients and components (heads),
// filtered by the search text over every name (shared/notebook-search). The catalogue is a section
// of its own (screens/editor).
import type { ComponentRef } from '@culina/engine';
import { appLang } from '../shared/locale';
import { displayName, type Named } from '../shared/names';
import { searchNotebook, type FoundItem, type Shipped } from '../shared/notebook-search';

export interface Candidate {
  ref: ComponentRef;
  name: string;
  record?: Named & { id: string };
}

const byName = (a: Candidate, b: Candidate): number =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || (a.name < b.name ? -1 : 1);

export const candidates = (
  ingredients: readonly (Named & { id: string })[],
  components: readonly { id: string; name: string }[],
  query: string,
  shipped: Shipped,
): FoundItem<Candidate>[] =>
  searchNotebook(
    [
      ...ingredients.map((i): Candidate => ({
        ref: { kind: 'ingredient', id: i.id },
        name: displayName(i, appLang),
        record: i,
      })),
      ...components.map((c): Candidate => ({ ref: { kind: 'component', id: c.id }, name: c.name })),
    ].sort(byName),
    query,
    shipped,
  );
