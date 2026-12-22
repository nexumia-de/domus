// The Join a Space group of the native apps' preferences: the invitation link and the token an
// invitation without access needs, each with an apply button that joins. What is wrong is said at
// the field to change. What joining does is in join.ts.
import Adw from 'gi://Adw?version=1';
import type { Store } from '@nexumia-de/hospes';
import { fieldMessage } from './field-message';
import { joinByLink } from './join';
import { editOnTap } from './rows';
import type { SpacesHost } from './spaces';
import type { SharedTexts } from './texts';
import { dialogToasts } from './toasts';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface JoinGroupOptions {
  host: Pick<SpacesHost, 'choose' | 'wake'>;
  store: Store;
  texts: Pick<SharedTexts, 'join' | 'preferences' | 'failure'>;
  /** The preferences dialog the group is in; it closes when the space is joined. */
  dialog: any;
  /** A toast in the main window, for what is said after the dialog closed. */
  toast: (text: string) => void;
}

export function joinGroup(o: JoinGroupOptions): any {
  const { host, texts: t, dialog } = o;
  const group = new Adw.PreferencesGroup({ title: t.join.title, description: t.join.description });
  const link = editOnTap(new Adw.EntryRow({ title: t.join.link, show_apply_button: true }));
  const token = editOnTap(
    new Adw.PasswordEntryRow({ title: t.join.token, show_apply_button: true }),
  );
  const atLink = fieldMessage(link);
  const atToken = fieldMessage(token);
  const toasts = dialogToasts(dialog);
  let joining = false;
  const join = (): void => {
    if (joining) return;
    joining = true;
    toasts.dismiss();
    void joinByLink(o.store, link.get_text(), token.get_text())
      .then(
        (done) => {
          atLink.clear();
          atToken.clear();
          if (!done.ok) {
            const at = done.error === 'needs-token' ? atToken : atLink;
            if (!at.say(t.join.errors[done.error])) toasts.say(t.join.errors[done.error]);
            return;
          }
          o.toast(t.join.joined(done.name ?? t.preferences.unnamedSpace));
          dialog.close();
          // The joined space is shown, and its loop starts with the next look.
          void host.choose(done.id).then(() => host.wake());
        },
        () => toasts.say(t.failure.write),
      )
      .finally(() => (joining = false));
  };
  // What the token field says is about the link as it was.
  link.connect('changed', atToken.clear);
  for (const row of [link, token]) {
    row.connect('apply', join);
    // Enter in a field that did not change since its last apply (no apply button then).
    row.connect('entry-activated', join);
  }
  for (const row of [atLink.line, link, atToken.line, token]) group.add(row);
  return group;
}
