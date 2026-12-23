// Undo of a tick, an untick or "Save staples" changes what the screen shows, so it says nothing when
// it worked, nor when the thing was out of the stock already. A write that failed is said.
import type { Result } from '../../store/types';
import { showToast } from '../../shell/toast';
import { storeText } from '../editor/store-text';

export const sayFailedUndo = (back: Result): void => {
  if (!back.ok && back.error.code !== 'not-found') showToast(storeText(back.error.code));
};
