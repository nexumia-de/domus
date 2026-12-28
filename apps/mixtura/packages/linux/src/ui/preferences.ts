// Preferences: the style and the units, which space's bottles are shown and how each is
// kept in step, leaving and creating a space (the shared group of `@nexumia-de/gjs`), and
// joining a space by its invitation link.
import Adw from 'gi://Adw?version=1';
import { choiceRow, joinGroup, spacesGroup, styleRow, type CreateDeps } from '@nexumia-de/gjs';
import { statusText, type Store } from '@nexumia-de/hospes';
import { PREFS } from '../session';
import type { Ui } from './context';

export const UNIT_SYSTEMS = ['metric', 'us', 'imperial'] as const;

export function showPreferences(ui: Ui, store: Store, setup: CreateDeps): void {
  const { session, t, prefs } = ui;
  const p = t.preferences;
  const dialog = new Adw.PreferencesDialog({ title: t.menu.preferences });
  const page = new Adw.PreferencesPage();

  const look = new Adw.PreferencesGroup({ title: p.appearance });
  look.add(styleRow({ texts: t, prefs, key: PREFS.style }));
  // Pages that are open show the old units until they are opened again.
  look.add(
    choiceRow({
      title: p.units,
      choices: UNIT_SYSTEMS,
      labels: p.unitSystems,
      prefs,
      key: PREFS.units,
    }),
  );
  page.add(look);

  page.add(
    spacesGroup({
      host: session,
      store,
      setup,
      texts: t,
      intro: p.spacesIntro,
      subtitle: (space) => statusText(t.status, session.status(space.id), ui.now(), true),
      dialog,
      toast: (text) => ui.toast(text),
      clearToast: ui.clearToast,
      targetClass: 'mixtura-target',
    }),
  );

  page.add(joinGroup({ host: session, store, texts: t, dialog, toast: (text) => ui.toast(text) }));

  dialog.add(page);
  dialog.present(ui.window);
}
