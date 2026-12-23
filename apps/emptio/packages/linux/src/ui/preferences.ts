// Preferences: the style, which space's list is shown and how each is kept in
// step, leaving and creating a space (the shared group of `@nexumia-de/gjs`),
// joining a space by its invitation link, and the KitchenOwl list of the shown
// space.
import Adw from 'gi://Adw?version=1';
import type { Store } from '@nexumia-de/hospes';
import { KEYS, statusText } from '@emptio/app/core';
import { dialogToasts, joinGroup, spacesGroup, styleRow, type CreateDeps } from '@nexumia-de/gjs';
import type { Ui } from './context';
import { kitchenowlGroup } from './kitchenowl-group';

export function showPreferences(ui: Ui, store: Store, setup: CreateDeps): void {
  const { app, n, prefs } = ui;
  const dialog = new Adw.PreferencesDialog({ title: n.menu.preferences });
  const page = new Adw.PreferencesPage();

  const look = new Adw.PreferencesGroup({ title: n.preferences.appearance });
  look.add(styleRow({ texts: n, prefs, key: KEYS.theme }));
  page.add(look);

  page.add(
    spacesGroup({
      host: app,
      store,
      setup,
      texts: n,
      intro: n.spacesIntro,
      subtitle: (space) => statusText(n.status, app.status(space.id), ui.now(), true),
      dialog,
      toast: (text) => ui.toast(text),
      clearToast: ui.clearToast,
      targetClass: 'emptio-target',
    }),
  );

  // Whether the app syncs by itself (docs/behaviour.md#sync); the choice of this device.
  const syncing = new Adw.PreferencesGroup({ title: ui.t.settings.sync });
  const auto = new Adw.SwitchRow({
    title: ui.t.settings.autoSync,
    subtitle: ui.t.settings.autoSyncHint,
    active: app.autoSync(),
  });
  const { say } = dialogToasts(dialog);
  auto.connect('notify::active', () => {
    if (auto.get_active() === app.autoSync()) return;
    if (!app.setAutoSync(auto.get_active())) {
      say(ui.t.settings.notKept);
    }
  });
  syncing.add(auto);
  page.add(syncing);

  page.add(joinGroup({ host: app, store, texts: n, dialog, toast: (text) => ui.toast(text) }));
  page.add(kitchenowlGroup(ui, dialog));

  dialog.add(page);
  dialog.present(ui.window);
}
