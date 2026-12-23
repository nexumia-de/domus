// The list of "What I have" and "Cooking now" (the web app's src/screens/cook/cooking-rows.ts): one row per
// ingredient with what in the pan it goes with and when it goes in; a tap on a row ticks it.
// Ranked, the rows stand in the web app's sections (strong fit, good fit, might work, everything
// else), each showing a few and a "Show N more"; what a search found is one list. When to add is
// said in "Cooking now" only.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import {
  COOKING_PAGE,
  SECTION_MORE,
  sectionsOf,
  phaseWords,
  type CookingRow,
  type Phase,
  type Section,
} from '@culina/app/core';
import { withoutPeriod } from '../without-period';
import type { Ui } from './context';

export interface ListShown {
  /** How many rows each section shows now. */
  sections: Record<Section, number>;
  /** How many rows a search shows now. */
  plain: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function cookingList(
  ui: Ui,
  phase: Phase,
  rows: readonly CookingRow[],
  ranked: boolean,
  shown: ListShown,
  on: { add(id: string): void; more(section: Section | 'plain'): void },
): any[] {
  const t = phaseWords(ui.s.cooking, phase);
  const row = (item: CookingRow): any => {
    const line = new Adw.ActionRow({
      use_markup: false,
      activatable: true,
      subtitle_lines: 0,
      css_classes: ['culina-target'],
    });
    line.set_title(item.name);
    const parts = [
      item.alias === undefined ? undefined : ui.s.cook.startFoundThrough(item.alias),
      item.proven.length > 0
        ? t.rowProven(item.proven.join(', '))
        : item.with.length > 0
          ? t.rowWith(item.with.join(', '))
          : undefined,
    ];
    const stage = phase === 'cooking' ? ui.cookingNow.stageOf(item.ingredient) : undefined;
    if (stage !== undefined)
      parts.push(
        stage.note === undefined
          ? withoutPeriod(stage.text)
          : [stage.text, stage.note].map(withoutPeriod).join(' · '),
      );
    const subtitle = parts.filter((part): part is string => part !== undefined).join('\n');
    if (subtitle !== '') line.set_subtitle(subtitle);
    line.add_suffix(new Gtk.Image({ icon_name: 'list-add-symbolic', valign: Gtk.Align.CENTER }));
    line.update_property([Gtk.AccessibleProperty.LABEL], [`${t.addLead} ${item.name}`]);
    line.connect('activated', () => on.add(item.ingredient));
    return line;
  };
  const more = (left: number, step: number, which: Section | 'plain'): any => {
    const button = new Gtk.Button({
      label: t.more(Math.min(step, left)),
      halign: Gtk.Align.CENTER,
      css_classes: ['flat', 'culina-target'],
    });
    button.connect('clicked', () => on.more(which));
    return button;
  };
  const out: any[] = [];
  if (!ranked) {
    if (rows.length === 0) return out;
    const group = new Adw.PreferencesGroup({ title: t.foundHeading });
    for (const item of rows.slice(0, shown.plain)) group.add(row(item));
    out.push(group);
    if (rows.length > shown.plain) out.push(more(rows.length - shown.plain, COOKING_PAGE, 'plain'));
    return out;
  }
  for (const { section, rows: own } of sectionsOf(rows)) {
    const count = shown.sections[section];
    const group = new Adw.PreferencesGroup({ title: t.sections[section] });
    for (const item of own.slice(0, count)) group.add(row(item));
    out.push(group);
    if (own.length > count) out.push(more(own.length - count, SECTION_MORE, section));
  }
  return out;
}
