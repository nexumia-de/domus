// The two pages over one set of ticked ingredients: "What I have", pushed from Cook (the web app's
// #/cook/have, docs/behaviour.md#what-i-have), and "Cooking now", pushed from it by "Cook with these"
// (#/cook/now). Top to bottom: what is ticked (a row per ingredient, each to take out with Undo;
// "Start over" with Undo), a few common foods while nothing is ticked, the dishes it can become
// (./become-list.ts, worked out beside the page), in "Cooking now" what the
// pan may still need (closed), the quiet lines, what fits by role (or in one list by fit, a switch); the search is in the bottom
// bar, as on the stock page, and what it finds stands alone. Nothing ticked here is written to the
// stock. What is shown is `ui.cookingNow` (src/cooking-now.ts): nothing is ranked here.
import Adw from 'gi://Adw?version=1';
import GLib from 'gi://GLib';
import Gtk from 'gi://Gtk?version=4.0';
import {
  COOKING_PAGE,
  SECTION_MORE,
  freshClosed,
  freshCounts,
  needText,
  needsSummary,
  phaseWords,
  type ListPart,
  type Phase,
  type StarterChoice,
  type TasteView,
} from '@culina/app/core';
import { withoutPeriod } from '@nexumia-de/gjs/periods';
import { becomeList } from './become-list';
import { barButton, clear, column, text, textRow, titled, type Page, type Ui } from './context';
import { cookingList, type ListShown } from './cooking-list';

const fresh = (): ListShown => ({ parts: freshCounts(), plain: COOKING_PAGE });

/* eslint-disable @typescript-eslint/no-explicit-any */
export function cookingNowPage(ui: Ui, phase: Phase): Page {
  const { cookingNow, s } = ui;
  const cooking = phase === 'cooking';
  const t = phaseWords(s.cooking, phase);
  const head = titled(t.title);
  const { scrolled, body } = column();
  const search = new Gtk.SearchEntry({
    hexpand: true,
    placeholder_text: t.searchLabel,
    css_classes: ['culina-target'],
  });
  search.update_property([Gtk.AccessibleProperty.LABEL], [t.searchLabel]);
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(head.header);
  const bar = new Gtk.Box({ spacing: 6, css_classes: ['toolbar'] });
  bar.append(search);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));
  const tag = cooking ? 'cooking-now' : 'what-i-have';
  const page = new Adw.NavigationPage({ title: t.title, tag, child: view });

  const become = becomeList(ui);
  /** Shown, not under another page: only then are the dishes worked out. */
  let onTop = false;
  let shown = fresh();
  /** "What it may still need" stays open across a redraw once opened. */
  let needsOpen = false;
  /** The groups by role that are folded, kept while the page is open. */
  const closed = new Set<ListPart>(freshClosed());
  const oneListRow = new Adw.SwitchRow({ title: t.oneList, active: cookingNow.oneList() });
  const listHead = new Adw.PreferencesGroup({ title: t.listHeading });
  listHead.add(oneListRow);
  oneListRow.connect('notify::active', () => {
    if (oneListRow.get_active() === cookingNow.oneList()) return;
    cookingNow.setOneList(oneListRow.get_active());
    shown = fresh();
    draw();
    // The page was drawn anew with the row in it: the focus stays on it.
    oneListRow.grab_focus();
  });
  let drawn = '';
  /** The last tick was one of the common foods: they stay to pick from (as on the web). */
  let picking = false;

  const draw = (force = false): void => {
    const query = search.get_text();
    const searching = query.trim() !== '';
    const now = cookingNow.view(query, phase);
    const oneList = cookingNow.oneList();
    // Changed on the other of the two pages.
    if (oneListRow.get_active() !== oneList) oneListRow.set_active(oneList);
    readData();
    // In the order the rows show, so "uses: …" names them in that order too.
    if (onTop) become.refresh(now.pan.map((line) => line.id));
    const signature = JSON.stringify([
      query,
      now,
      shown,
      picking,
      oneList,
      ui.session.dishFilter().meatFree,
    ]);
    if (!force && signature === drawn) return;
    drawn = signature;
    clear(body);
    // While a word is typed what it finds stands alone, at the top.
    if (!searching) {
      body.append(text(t.intro, 'dimmed'));
      if (cooking || now.pan.length > 0) body.append(panGroup(now.pan));
      if (!cooking && now.pan.length > 0)
        body.append(barButton(t.cookWith, true, () => ui.push(cookingNowPage(ui, 'cooking'))));
      if ((now.pan.length === 0 || picking) && now.starters.length > 0)
        body.append(starterGroup(now.starters));
      body.append(become.box);
      if (now.needs !== undefined) body.append(needsGroup(now.needs));
    }
    const notes: string[] = [];
    if (now.meatFree !== undefined)
      notes.push(
        [
          t.filterOn,
          ...(now.meatFree.unknown > 0 ? [t.filterUnknown(now.meatFree.unknown)] : []),
          t.filterWhere,
        ].join(' '),
      );
    if (now.note === 'loading') notes.push(s.pairing.loading);
    else if (now.note === 'not-loaded') notes.push(s.pairing.notLoaded);
    else if (now.note === 'unknown') notes.push(t.panUnknown);
    for (const note of notes) body.append(text(note, 'dimmed'));
    const list = cookingList(ui, phase, now.rows, now.ranked, shown, {
      add,
      more: (which) => {
        if (which === 'plain') shown = { ...shown, plain: shown.plain + COOKING_PAGE };
        else
          shown = {
            ...shown,
            parts: { ...shown.parts, [which]: shown.parts[which] + SECTION_MORE },
          };
        draw();
      },
      closed,
      head: listHead,
    });
    for (const part of list) body.append(part);
    if (now.rows.length === 0 && searching) body.append(text(t.noMatch, 'dimmed'));
    if (now.pan.length === 0) return;
    const foot = [
      ...(now.grouped ? [t.grouped] : []),
      t.basis,
      ...(oneList ? [] : [s.pairing.roleBasis]),
      s.pairing.limits,
      `${s.pairing.source} ${s.pairing.links}`,
      ...(cooking ? [s.stages.basis] : []),
    ];
    for (const line of foot) body.append(text(line, 'dimmed', 'caption'));
  };

  function panGroup(pan: readonly { id: string; name: string }[]): any {
    const group = new Adw.PreferencesGroup({
      title: t.panHeading,
      description: withoutPeriod(
        pan.length === 0 ? t.panEmpty : cooking && pan.length > 1 ? t.panOrder : '',
      ),
    });
    if (pan.length > 0) {
      const over = new Gtk.Button({
        label: t.startOver,
        valign: Gtk.Align.CENTER,
        css_classes: ['flat', 'culina-target'],
      });
      over.connect('clicked', startOver);
      group.set_header_suffix(over);
    }
    for (const line of pan) {
      const row = new Adw.ActionRow({ use_markup: false, css_classes: ['culina-target'] });
      row.set_title(line.name);
      const remove = new Gtk.Button({
        icon_name: 'list-remove-symbolic',
        tooltip_text: t.remove(line.name),
        valign: Gtk.Align.CENTER,
        css_classes: ['flat', 'circular', 'culina-target'],
      });
      remove.update_property([Gtk.AccessibleProperty.LABEL], [t.remove(line.name)]);
      remove.connect('clicked', () => take(line.id, line.name));
      row.add_suffix(remove);
      group.add(row);
    }
    return group;
  }

  /** The common foods, a button each; as many in a line as fit. */
  function starterGroup(choices: readonly StarterChoice[]): any {
    const group = new Adw.PreferencesGroup({ title: t.startersHeading });
    const flow = new Gtk.FlowBox({
      selection_mode: Gtk.SelectionMode.NONE,
      column_spacing: 6,
      row_spacing: 6,
      min_children_per_line: 2,
      max_children_per_line: 6,
    });
    for (const { id, name } of choices) {
      const button = new Gtk.Button({ label: name, css_classes: ['culina-target'] });
      button.update_property([Gtk.AccessibleProperty.LABEL], [`${t.have.addLead} ${name}`]);
      button.connect('clicked', () => add(id, true));
      // The button is what a finger or the keyboard reaches, not the cell around it.
      flow.append(new Gtk.FlowBoxChild({ child: button, focusable: false }));
    }
    group.add(flow);
    return group;
  }

  function needsGroup(needs: TasteView): any {
    const words = s.taste;
    const group = new Adw.PreferencesGroup();
    const fold = new Adw.ExpanderRow({
      title: words.heading,
      subtitle: withoutPeriod(needsSummary(needs, words)),
      use_markup: false,
      expanded: needsOpen,
    });
    fold.connect('notify::expanded', () => (needsOpen = fold.get_expanded()));
    const line = (label: string, dimmed = false): void =>
      fold.add_row(textRow(label, ...(dimmed ? ['dimmed'] : [])));
    if (needs.needs.length === 0) line(words.covered);
    for (const need of needs.needs) line(needText(need, words));
    if (needs.unknown.length > 0) line(words.unknown(needs.unknown.join(', ')), true);
    if (ui.session.dishFilter().meatFree === true)
      line(`${words.filter} ${words.filterLeftOut}`, true);
    if (needs.measured.length > 0) line(words.measured(needs.measured.join(', ')), true);
    line(`${needs.measured.length > 0 ? words.basisRest : words.basis} ${words.presence}`, true);
    group.add(fold);
    return group;
  }

  /**
   * The flavour data is read once the page shows the pan, after the page is drawn: the table ranks
   * until then. Asked on every draw, as a kept pan shows only once the catalogue is read.
   */
  let reading = false;
  function readData(): void {
    if (reading || ui.flavour.isRead() || cookingNow.pan().length === 0) return;
    reading = true;
    GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
      ui.flavour.loaded();
      reading = false;
      draw();
      return GLib.SOURCE_REMOVE;
    });
  }

  function add(id: string, fromStart = false): void {
    const searched = search.get_text() !== '';
    picking = fromStart;
    cookingNow.add(id);
    shown = fresh();
    // After a search on to the next word, with the keyboard still open. Before the page is drawn
    // anew: the tapped row goes with it, and GTK would hand its focus to a row that is left and
    // scroll there, away from the top.
    if (searched) search.grab_focus();
    // The food is ticked: the search is done, and what fits now shows. Clearing it draws the page
    // (search-changed); quiet while the text is set.
    quiet = true;
    search.set_text('');
    quiet = false;
    draw();
    // Back to the top, where the pan shows what was added.
    scrolled.get_vadjustment().set_value(0);
  }
  function take(id: string, name: string): void {
    const index = cookingNow.remove(id);
    draw();
    ui.toast(t.removed(name), {
      label: t.undo,
      run: () => {
        cookingNow.restore(id, index);
        draw();
      },
    });
  }
  function startOver(): void {
    const before = cookingNow.startOver();
    shown = fresh();
    draw();
    ui.toast(t.startedOver, {
      label: t.undo,
      run: () => {
        cookingNow.undoStartOver(before);
        picking = false;
        draw();
      },
    });
  }

  let quiet = false;
  search.connect('search-changed', () => {
    if (quiet) return;
    shown = fresh();
    draw();
  });
  // Also back from "Cooking now", where the pan may have changed, or from a dish.
  page.connect('showing', () => {
    onTop = true;
    draw();
  });
  page.connect('hiding', () => {
    onTop = false;
    become.drop();
  });
  draw(true);
  return { page, update: () => draw() };
}
