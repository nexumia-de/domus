// The list of "What I have" and "Cooking now" (the web app's src/screens/cook/cooking-rows.ts): one row per
// ingredient with what in the pan it goes with and when it goes in; a tap on a row ticks it.
// Ranked, the rows stand in the web app's groups by role (issue 210: another vegetable, a protein …),
// each a row that folds, or, with the switch above them, all in one list by fit (strong fit, good
// fit, might work, everything else); each part shows a few and a "Show N more". What a search found
// is one list. When to add is said in "Cooking now" only.
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import {
  COOKING_PAGE,
  SECTION_MORE,
  fitWord,
  partHeading,
  phaseWords,
  type CookingRow,
  type ListPart,
  type Phase,
} from '@culina/app/core';
import { withoutPeriod } from '@nexumia-de/gjs/periods';
import type { Ui } from './context';

export interface ListShown {
  /** How many rows each part shows now. */
  parts: Record<ListPart, number>;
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
  on: {
    add(id: string): void;
    more(part: ListPart | 'plain'): void;
    /** The groups by role that are folded; changed here, as a fold draws nothing anew. */
    closed: Set<ListPart>;
    /** The group "What fits" with the switch "all in one list", kept by the page across a draw. */
    head: any;
  },
): any[] {
  const t = phaseWords(ui.s.cooking, phase);
  /** `fit`: the row says its fit itself, as no heading does. */
  const row = (item: CookingRow, fit = false): any => {
    const line = new Adw.ActionRow({
      use_markup: false,
      activatable: true,
      subtitle_lines: 0,
      css_classes: ['culina-target'],
    });
    line.set_title(item.name);
    const reason =
      item.proven.length > 0
        ? t.rowProven(item.proven.join(', '))
        : item.with.length > 0
          ? t.rowWith(item.with.join(', '))
          : undefined;
    const word = fit ? fitWord(item, t) : undefined;
    const parts = [
      item.alias === undefined ? undefined : ui.s.cook.startFoundThrough(item.alias),
      word === undefined || reason === undefined ? reason : `${word} · ${reason}`,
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
  const more = (left: number, step: number, which: ListPart | 'plain'): any => {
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
  const oneList = ui.cookingNow.oneList();
  out.push(on.head);
  for (const { part, rows: own } of ui.cookingNow.parts(rows)) {
    const count = shown.parts[part];
    const title = partHeading(part, oneList, ui.s);
    const button = own.length > count ? more(own.length - count, SECTION_MORE, part) : undefined;
    const group = new Adw.PreferencesGroup(oneList ? { title } : {});
    out.push(group);
    if (button !== undefined) out.push(button);
    if (oneList) {
      for (const item of own.slice(0, count)) group.add(row(item));
      continue;
    }
    const fold = new Adw.ExpanderRow({
      title,
      subtitle: t.groupCount(own.length),
      use_markup: false,
      expanded: !on.closed.has(part),
    });
    for (const item of own.slice(0, count)) fold.add_row(row(item, true));
    const folded = (): void => {
      const open = fold.get_expanded();
      if (open) on.closed.delete(part);
      else on.closed.add(part);
      button?.set_visible(open);
    };
    fold.connect('notify::expanded', folded);
    folded();
    group.add(fold);
  }
  return out;
}
