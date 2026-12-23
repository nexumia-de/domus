// The note of a technique: what to watch and, behind a tap, why and the sources. The cook page
// shows it at the first step that uses the technique; "What each part brings" on a frame's page
// opens it as a page of its own.
import Adw from 'gi://Adw?version=1';
import { pickText, type Technique } from '@culina/engine';
import { column, textRow, titled, type Page, type Ui } from './context';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function techniqueGroup(ui: Ui, technique: Technique): any {
  const { s } = ui;
  const group = new Adw.PreferencesGroup({
    title: s.classics.noteHeading(pickText(technique.name, ui.lang)),
  });
  group.add(textRow(pickText(technique.watch, ui.lang)));
  const more = new Adw.ExpanderRow({ title: s.classics.noteMore, use_markup: false });
  more.add_row(textRow(pickText(technique.why, ui.lang)));
  for (const source of technique.sources) {
    const line = s.classics.noteSource(
      s.classics.noteLevel[source.level ?? technique.level],
      source.title,
      source.place,
    );
    more.add_row(
      textRow(source.isbn === undefined ? line : s.classics.noteSourceBook(line, source.isbn)),
    );
  }
  group.add(more);
  return group;
}

export function techniquePage(ui: Ui, technique: Technique): Page {
  const title = pickText(technique.name, ui.lang);
  const { scrolled, body } = column();
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(titled(title).header);
  body.append(techniqueGroup(ui, technique));
  const page = new Adw.NavigationPage({ title, tag: `technique-${technique.id}`, child: view });
  return { page, update: () => undefined };
}
