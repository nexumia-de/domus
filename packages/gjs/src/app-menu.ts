// The main menu of a native app and what it opens: the app's own entries, Preferences, Report a
// Problem (report-dialog.ts) and About. Developer, licence, website and the support link are
// the same in every app; the rest is a parameter.
import Adw from 'gi://Adw?version=1';
import Gio from 'gi://Gio';
import Gtk from 'gi://Gtk?version=4.0';
import { installReport, reportIssueUrl, type ReportOptions } from './report-dialog';

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface MenuEntry {
  label: string;
  /** The name of the action, without `app.`. */
  action: string;
  run: () => void;
  /** Keyboard shortcuts, such as `<Control>r`. */
  accels?: readonly string[];
}

export interface AppMenuOptions {
  /** The window About is shown over. */
  window: any;
  /** The labels of the two entries every app has besides Report a Problem. */
  labels: { preferences: string; about: string };
  /** Entries of the app's own, above Preferences. */
  entries?: readonly MenuEntry[];
  showPreferences: () => void;
  /** The Report a Problem dialog; its app name and version are About's too. */
  report: ReportOptions;
  about: {
    comments: string;
    /** The words of the support link. */
    support: string;
    /** A notice for data that is not the project's own, under Legal. */
    legal?: { title: string; notice: string };
  };
}

function showAbout(appId: string, o: AppMenuOptions): void {
  const { report, about } = o;
  const dialog = new Adw.AboutDialog({
    application_name: report.appName,
    application_icon: appId,
    version: report.version,
    developer_name: 'nexumia',
    comments: about.comments,
    license_type: Gtk.License.AGPL_3_0,
    website: 'https://github.com/nexumia-de/domus',
    issue_url: reportIssueUrl(report.app, report.version),
  });
  dialog.add_link(about.support, 'https://liberapay.com/suitably');
  if (about.legal) {
    dialog.add_legal_section(about.legal.title, null, Gtk.License.CUSTOM, about.legal.notice);
  }
  dialog.present(o.window);
}

/** Adds the actions to `application` and returns the menu (`Gio.Menu`) for the header's button. */
export function installAppMenu(application: any, o: AppMenuOptions): any {
  const menu = new Gio.Menu();
  const add = (entry: MenuEntry): void => {
    menu.append(entry.label, `app.${entry.action}`);
    const action = new Gio.SimpleAction({ name: entry.action });
    action.connect('activate', () => entry.run());
    application.add_action(action);
    if (entry.accels) application.set_accels_for_action(`app.${entry.action}`, [...entry.accels]);
  };
  for (const entry of o.entries ?? []) add(entry);
  add({ label: o.labels.preferences, action: 'preferences', run: o.showPreferences });
  menu.append(o.report.texts.open, 'app.report-problem');
  installReport(application, o.report);
  add({
    label: o.labels.about,
    action: 'about',
    run: () => showAbout(application.get_application_id(), o),
  });
  return menu;
}
