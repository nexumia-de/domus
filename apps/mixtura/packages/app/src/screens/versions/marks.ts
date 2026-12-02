// The household's mark and the tasting notes of one version as the two cards the spec screen
// and the version screen show (docs/tasting.md).

import { preferredCard } from '../../components/preferred-card';
import { tastingCard } from '../../components/tasting-card';
import { type ScreenContext } from '../../screen';
import { say } from '../../shell/frame';
import { strings } from '../../strings';
import {
  canWriteNote,
  notesOf,
  preferredSpecId,
  setPreferred,
  tastingState,
  writeNote,
} from '../../tasting/state';
import type { BrowseModel } from '../browse/model';

export interface MarkCards {
  preferred: HTMLElement | null;
  tasting: HTMLElement | null;
}

/**
 * The cards of the version `specId` of a drink. The mark is offered where there is more than one
 * version to choose from; the notes everywhere, once they are read.
 */
export function markCards(
  context: ScreenContext,
  model: BrowseModel,
  lineageId: string,
  specId: string,
): MarkCards {
  const state = tastingState(context);
  if (state.kind !== 'ready') return { preferred: null, tasting: null };
  const t = strings.tasting;
  const many = model.versionsOf(lineageId).length > 1;
  return {
    preferred: many
      ? preferredCard({ preferred: preferredSpecId(state, lineageId) === specId }, (on) =>
          setPreferred(context, lineageId, on ? specId : undefined).catch(() =>
            say(t.preferredFailed),
          ),
        )
      : null,
    tasting: tastingCard(
      {
        specId,
        notes: notesOf(state, specId),
        canWrite: canWriteNote(state),
        spaceId: state.spaceId,
      },
      (id, text) =>
        void writeNote(context, id, text).then(
          (written) => !written && say(t.choosePerson),
          () => say(t.failed),
        ),
    ),
  };
}
