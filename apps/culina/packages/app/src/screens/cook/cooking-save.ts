// "Save as dish" on Cooking now: copies the pan's catalogue ingredients into the notebook, then opens
// a new dish with one slot each. Nothing of the pan is written to the stock.
import { adoptEntry } from '../../catalogue/adopt';
import { slotsFromPan } from '../../cooking/slots';
import { setDishPrefill } from '../../editor/prefill';
import { getIngredient } from '../../notebook';
import type { IngredientRecord } from '../../records';
import { hashFor } from '../../router';
import { showToast } from '../../shell/toast';
import { strings } from '../../strings';
import { storeText } from '../editor/store-text';

const t = strings.cooking;

/**
 * @param pan - The ids in the pan now.
 * @param catalogue - The catalogue now (it is read after the screen opens).
 * @returns The action of the button: a second tap while the first is still copying does nothing, it
 *   would copy the same entries again.
 */
export const saver = (
  pan: () => string[],
  catalogue: () => ReadonlyMap<string, IngredientRecord>,
): (() => Promise<void>) => {
  let saving = false;
  const adoptAndOpen = async (): Promise<void> => {
    const ids = pan();
    for (const id of ids) {
      const entry = catalogue().get(id);
      if (getIngredient(id) !== undefined || entry === undefined) continue;
      const done = await adoptEntry(entry, catalogue());
      if (!done.ok) return showToast(`${t.saveProblem} ${storeText(done.error.code)}`);
    }
    setDishPrefill({ slots: slotsFromPan(ids) });
    window.location.hash = hashFor('dishes', undefined, 'new');
  };
  return async () => {
    if (saving) return;
    saving = true;
    try {
      await adoptAndOpen();
    } finally {
      saving = false;
    }
  };
};
