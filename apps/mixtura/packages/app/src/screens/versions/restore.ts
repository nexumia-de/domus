// Restore as New Version: the chosen version's content is copied forward as
// the next version with the note "Restored from vN". The older versions are
// untouched, but the household's mark moves to the new version when it was on the restored one
// (docs/tasting.md). The write path is the store's `restoreVersion`.

import { replace } from '../../navigation';
import { type ScreenContext } from '../../screen';
import { newUserId, restoreVersion, systemClock } from '../../store';
import { say } from '../../shell/frame';
import { reasonOf } from '../../error-text';
import { strings } from '../../strings';
import { movePreferred } from '../../tasting/state';
import { refreshBrowse } from '../browse/load';
import { versionStrings as vs } from './strings';

export async function restore(context: ScreenContext, lineageId: string, n: number): Promise<void> {
  const { store, data } = context;
  const local = data.local();
  if (!local) return;
  try {
    const copied = (await local.specs.versionsOf(lineageId)).find((v) => v.version === n);
    const saved = await restoreVersion(
      local,
      lineageId,
      n,
      { id: newUserId(), at: systemClock() },
      vs.restoredNote(n),
    );
    if (!saved) return;
    // The copy is the same recipe: when the household made that version, it makes the copy now.
    const markFailed = copied
      ? await movePreferred(context, lineageId, copied.id, saved.id).then(
          () => false,
          () => true,
        )
      : false;
    await refreshBrowse(store, data.catalog());
    replace(store, `#/drinks/${encodeURIComponent(lineageId)}/versions`);
    const said = vs.restored(saved.name, n, saved.version);
    say(markFailed ? `${said}. ${strings.tasting.preferredFailed}` : said);
  } catch (error) {
    say(vs.restoreFailed(reasonOf(error)));
  }
}
