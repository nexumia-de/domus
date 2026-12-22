// The Join a Space group of the native apps' preferences: the invitation link with its apply
// button and the token an invitation without access needs. What joining does is in join.ts.
import Adw from 'gi://Adw?version=1';
import type { Store } from '@nexumia-de/hospes';
import { joinByLink } from './join';
import { editOnTap } from './rows';
import type { SpacesHost } from './spaces';
import type { SharedTexts } from './texts';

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
  const token = editOnTap(new Adw.PasswordEntryRow({ title: t.join.token }));
  link.connect('apply', () => {
    void joinByLink(o.store, link.get_text(), token.get_text()).then(
      (done) => {
        if (!done.ok) return dialog.add_toast(new Adw.Toast({ title: t.join.errors[done.error] }));
        o.toast(t.join.joined(done.name ?? t.preferences.unnamedSpace));
        dialog.close();
        // The joined space is shown, and its loop starts with the next look.
        void host.choose(done.id).then(() => host.wake());
      },
      () => dialog.add_toast(new Adw.Toast({ title: t.failure.write })),
    );
  });
  group.add(link);
  group.add(token);
  return group;
}
