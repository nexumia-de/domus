// What a frame says beside its choice (docs/behaviour.md#what-a-frame-says): "What each part
// brings", a row per slot that opens the note of its technique where it names one, and the
// questions, each opened by a tap, with where the answer comes from. The views are the web app's
// (`whyViews`, `questionViews`). They do not depend on what fills a slot or on the portions, so the
// dish page makes the groups once and an opened question stays open.
import { pickText, type Classic } from '@culina/engine';
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { questionViews, roleLabel, techniques, whyViews } from '@culina/app/core';
import { withoutPeriod } from '@nexumia-de/gjs/periods';
import { textRow, type Ui } from './context';
import { techniquePage } from './technique';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** @returns undefined for a dish that says nothing about its parts. */
export function whyGroup(ui: Ui, classic: Classic): any {
  const t = ui.s.classics.framework;
  const whys = whyViews(classic, ui.lang, techniques());
  if (whys.length === 0) return undefined;
  const group = new Adw.PreferencesGroup({ title: t.whyHeading });
  for (const why of whys) {
    const row = new Adw.ActionRow({ use_markup: false });
    row.set_title(roleLabel(why.role));
    const { technique } = why;
    const lines = [withoutPeriod(why.text)];
    if (technique !== undefined) {
      lines.push(`${t.whyTechnique} ${pickText(technique.name, ui.lang)}`);
      row.set_activatable(true);
      row.add_suffix(new Gtk.Image({ icon_name: 'go-next-symbolic' }));
      row.connect('activated', () => ui.push(techniquePage(ui, technique)));
    }
    row.set_subtitle(lines.join('\n'));
    group.add(row);
  }
  return group;
}

/** @returns undefined for a dish without questions. */
export function questionsGroup(ui: Ui, classic: Classic): any {
  const t = ui.s.classics.framework;
  const questions = questionViews(classic, ui.lang);
  if (questions.length === 0) return undefined;
  const group = new Adw.PreferencesGroup({ title: t.questionsHeading });
  for (const { question, answer, source } of questions) {
    const row = new Adw.ExpanderRow({ title: question, use_markup: false });
    row.add_row(textRow(answer));
    row.add_row(textRow(source === undefined ? t.judgement : t.sourced(source), 'dimmed'));
    group.add(row);
  }
  return group;
}
