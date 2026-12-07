// A prefill ("Make it a dish", "Save as dish", a ratio's "Make a recipe") took the place of an
// unfinished new record: say so, and Undo puts the unfinished one back as the draft (issue 139).
import { keepDraft } from '../../notebook';
import { showToast } from '../../shell/toast';
import { strings } from '../../strings';
import type { DraftSession } from './draft-session';

export const offerReplacedBack = (
  session: DraftSession,
  key: string,
  replaced: unknown,
  message: string,
  restart: () => void,
): void => {
  showToast(message, {
    label: strings.editor.undo,
    // The prefilled form's session ends first, so it cannot write over the draft put back.
    run: () =>
      void session
        .close()
        .then(() => keepDraft(key, replaced))
        .then(restart),
  });
};
