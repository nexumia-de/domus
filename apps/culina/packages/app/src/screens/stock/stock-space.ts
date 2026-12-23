// The part of the Stock screen that says whose stock it is: the used space (a choice when the
// device has more than one) and the way to the Household app, where spaces are made, shared and
// given a storage. How it is kept in step is the sync icon in the header (shell/frame.ts).
import { householdHref } from '@nexumia-de/hospes';
import { chooseStockSpace, stockSpaces } from '../../notebook';
import { el } from '../../shell/el';
import { clearToast } from '../../shell/toast';
import { strings } from '../../strings';
import { selectField } from '../fields';

const t = strings.stock;

export const stockSpaceSection = (): HTMLElement | undefined => {
  const { spaces, used } = stockSpaces();
  if (used === undefined) return undefined;
  const box = el('section', 'stock-space');
  if (spaces.length > 1) {
    const choice = selectField(
      t.spaceLabel,
      spaces.map((space) => ({ value: space.id, label: space.name })),
      used.id,
    );
    choice.control.addEventListener('change', () => {
      // An Undo still on the screen is about the space before (issue 241).
      clearToast();
      void chooseStockSpace(choice.control.value);
    });
    box.append(choice.wrap);
  } else {
    box.append(el('p', 'stock-space-name', `${t.spaceLabel} ${used.name}`));
  }
  // The Household app is at the root of the address; it opens the space that is used.
  const household = el('a', 'btn quiet new-link stock-household', t.household);
  household.href = householdHref(used.id);
  box.append(el('p', 'note-quiet', t.spaceHint), household);
  return box;
};
