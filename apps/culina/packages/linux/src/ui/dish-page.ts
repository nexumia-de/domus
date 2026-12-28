// A classic: the portions, the ingredients with the amounts for them (the engine's numbers), the
// method, and the source. "Cook step by step" is in the bottom bar. A shipped dish is shown as it
// is cooked (the session's `shown`: without the alternatives of its slots). A frame has more: under
// the ingredients "Choose what goes in" (./frame-choice.ts; choosing draws the dish again as chosen,
// and the cook page reads the same choice) and "What each part brings", "Taste and adjust" at the
// end of the method and the questions under it (./frame-says.ts). Nutrition and the handling and
// substitute notes of the web app are not here (docs/native-linux.md). "Goes with" is above the
// source, closed (./goes-with.ts).
import { pickText } from '@culina/engine';
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import { portionsOf, setPortions, type DishView } from '@culina/app/core';
import {
  barButton,
  clear,
  column,
  statusPage,
  text,
  textRow,
  titled,
  type Page,
  type Ui,
} from './context';
import { cookPage } from './cook-page';
import { frameChoice } from './frame-choice';
import { questionsGroup, whyGroup } from './frame-says';
import { goesWithGroup } from './goes-with';
import { lineList } from './lines';

const MAX_PORTIONS = 99;

/* eslint-disable @typescript-eslint/no-explicit-any */
export function dishPage(ui: Ui, id: string): Page {
  const { session, t, s } = ui;
  // As it is cooked: the full base would list its alternatives among the ingredients.
  const classic = session.dish(id);
  const title = classic ? pickText(classic.name, ui.lang) : id;
  const head = titled(title);
  const { scrolled, body } = column();
  const view = new Adw.ToolbarView({ content: scrolled });
  view.add_top_bar(head.header);
  const page = new Adw.NavigationPage({ title, tag: `dish-${id}`, child: view });
  if (classic === undefined) {
    body.append(statusPage({ title: s.classics.unknownDish, vexpand: true }));
    return { page, update: () => undefined };
  }

  /** The page's own title (the dish's name in full), once drawn. */
  let nameLabel: any;
  // The header names the dish only once the page's own title has scrolled away: while both show,
  // the header repeated it, cut off at 360 px, right above it in full (issue 103). The subtitle
  // (course, with or without meat) stays.
  const headerTitle = (): void => {
    const [drawn, bounds] = nameLabel?.compute_bounds(scrolled) ?? [false];
    // Before the title is allocated, also after a redraw, its bounds are empty: the header stays.
    if (drawn !== true || bounds.size.height === 0) return;
    head.title.set_title(bounds.origin.y + bounds.size.height <= 0 ? title : '');
  };
  scrolled.get_vadjustment().connect('value-changed', headerTitle);
  const cook = barButton(t.dish.cook, true, () => ui.push(cookPage(ui, classic.id)));
  const bar = new Gtk.Box({ spacing: 6, css_classes: ['toolbar'] });
  bar.append(cook);
  view.add_bottom_bar(new Adw.Clamp({ maximum_size: 600, child: bar }));

  const stepper = portionsRow();
  const portionGroup = new Adw.PreferencesGroup();
  portionGroup.add(stepper.row);
  let portions = portionsOf(classic.id);

  function portionsRow(): { row: any; set(n: number): void; minus: any; plus: any } {
    const row = new Adw.ActionRow({ use_markup: false });
    row.set_title(t.dish.portions);
    const minus = new Gtk.Button({
      icon_name: 'list-remove-symbolic',
      tooltip_text: s.classics.portionsFewer,
      valign: Gtk.Align.CENTER,
      css_classes: ['circular', 'culina-target'],
    });
    const plus = new Gtk.Button({
      icon_name: 'list-add-symbolic',
      tooltip_text: s.classics.portionsMore,
      valign: Gtk.Align.CENTER,
      css_classes: ['circular', 'culina-target'],
    });
    minus.update_property([Gtk.AccessibleProperty.LABEL], [s.classics.portionsFewer]);
    plus.update_property([Gtk.AccessibleProperty.LABEL], [s.classics.portionsMore]);
    const count = new Gtk.Label({ width_chars: 3, css_classes: ['title-3'] });
    row.add_suffix(minus);
    row.add_suffix(count);
    row.add_suffix(plus);
    return { row, set: (n) => count.set_label(String(n)), minus, plus };
  }
  stepper.minus.connect('clicked', () => change(portions - 1, stepper.minus));
  stepper.plus.connect('clicked', () => change(portions + 1, stepper.plus));

  const pairing = goesWithGroup(ui);

  const choice = frameChoice(ui, classic.id, draw);
  const why = whyGroup(ui, classic);
  const questions = questionsGroup(ui, classic);

  function change(next: number, button: any): void {
    portions = Math.max(1, Math.min(MAX_PORTIONS, next));
    setPortions(id, portions);
    draw();
    // At 1 or 99 the button is insensitive and cannot hold the focus: the other one takes it.
    if (!button.get_sensitive())
      (button === stepper.minus ? stepper.plus : stepper.minus).grab_focus();
  }

  function sourceGroup(shown: DishView): any {
    const { source, persons } = shown;
    const group = new Adw.ExpanderRow({ title: t.dish.source, use_markup: false });
    const line = (title: string): void => group.add_row(textRow(title));
    if (shown.frameParts !== undefined) {
      const framework = shown.frameOptions === true;
      line(framework ? s.classics.frameworkSource : s.classics.frameSource);
      if (framework && shown.frameParts.length > 0) line(s.classics.frameworkParts);
      for (const part of shown.frameParts)
        line(
          part.source.own === true
            ? s.classics.framePartOwn(part.name)
            : s.classics.framePartCited(
                part.name,
                part.source.author,
                part.source.title,
                part.source.year,
              ),
        );
      line(s.classics.ownPersons(persons.value));
      line(framework ? s.classics.frameworkChecked : s.classics.frameChecked);
    } else if (source.own === true) {
      line(s.classics.ownSource);
      line(s.classics.ownPersons(persons.value));
      line(s.classics.ownChecked);
    } else {
      line(s.classics.sourceLine(source.author, source.title, source.year));
      line(s.classics.sourcePlace(source.place));
      if (source.licence !== undefined) line(s.classics.sourceLicence(source.licence));
      line(
        persons.basis === 'stated'
          ? s.classics.personsStated(persons.value)
          : s.classics.personsSettled(persons.value),
      );
      line(s.classics.checkMethod[shown.check.method]);
      const url = source.url;
      const link = new Adw.ActionRow({ use_markup: false, activatable: true });
      link.set_title(s.classics.sourceLink);
      link.set_subtitle(url);
      link.add_suffix(new Gtk.Image({ icon_name: 'adw-external-link-symbolic' }));
      link.connect('activated', () => Gtk.show_uri(ui.window, url, 0));
      group.add_row(link);
    }
    if (shown.note !== undefined) line(s.classics.remarkDish(shown.note));
    for (const remark of shown.sourceRemarks.lines) {
      line(s.classics.remarkLine(remark.name, remark.original, remark.remark));
    }
    for (const step of shown.sourceRemarks.steps) {
      line(s.classics.remarkStep(step.number, step.remark));
    }
    return group;
  }

  // The page from top to bottom. A redraw fills only the four boxes again; the groups between them
  // stay where they are, so a tapped control keeps the focus and an opened row stays open.
  const section = (): any => new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 18 });
  const [top, ingredientBox, methodBox, foot] = [section(), section(), section(), section()];
  top.set_spacing(6);
  for (const part of [
    top,
    portionGroup,
    ingredientBox,
    // Under the ingredients, as on the web.
    choice?.widget,
    why,
    methodBox,
    questions,
    // "Goes with", closed, above the source, as the first of the web app's closed sections.
    pairing.group,
    foot,
  ])
    if (part !== undefined) body.append(part);

  function draw(): void {
    // The dish with the cook's choices of filling as they are now.
    const result = session.shown(id, portions, ui.nameOf);
    const shown = result?.ok === true ? result.dish.source : undefined;
    if (result?.ok !== true || shown === undefined) {
      clear(body);
      body.append(statusPage({ title: s.classics.portionsUnknown, vexpand: true }));
      return;
    }
    head.title.set_subtitle(
      `${s.classics.course[shown.course]} · ${shown.vegetarian ? s.classics.withoutMeat : s.classics.withMeat}`,
    );
    stepper.set(portions);
    stepper.minus.set_sensitive(portions > 1);
    stepper.plus.set_sensitive(portions < MAX_PORTIONS);
    for (const box of [top, ingredientBox, methodBox, foot]) clear(box);
    nameLabel = text(shown.name, 'title-2');
    top.append(nameLabel);
    top.append(text(s.classics.originalName(shown.originalName), 'dimmed'));
    const season = session.inSeason(
      [...shown.components.flatMap((c) => c.lines), ...shown.slots],
      ui.nameOf,
    );
    // Under the name, as on the web (it has no characters here); nothing for a dish with none.
    if (season.length > 0) {
      top.append(text(s.classics.seasonNow(season.join(', '))));
      top.append(text(s.classics.seasonBasis, 'dimmed'));
    }

    const ingredients = new Adw.PreferencesGroup({ title: t.dish.ingredients });
    const lists = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 18 });
    // One amount column for every group of the dish, not one width per group (issue 103).
    const amounts = new Gtk.SizeGroup({ mode: Gtk.SizeGroupMode.HORIZONTAL });
    ingredients.add(lists);
    ingredientBox.append(ingredients);
    // One list needs no heading; the pizza's dough and what goes on it do.
    const several = shown.components.length + (shown.slots.length > 0 ? 1 : 0) > 1;
    // A framework's ingredient parts: lines without a heading, first, as on the web.
    const plain = shown.components.filter((c) => c.plain === true).flatMap((c) => c.lines);
    if (plain.length > 0) lists.append(lineList(ui, plain, amounts));
    for (const component of shown.components) {
      if (component.lines.length === 0 || component.plain === true) continue;
      const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 6 });
      // An optional part says so in its heading, as on the web.
      const optional = component.optional === true ? [s.classics.optional] : [];
      if (several) box.append(text([component.name, ...optional].join(' · '), 'heading'));
      box.append(lineList(ui, component.lines, amounts));
      lists.append(box);
    }
    if (shown.slots.length > 0) {
      const box = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 6 });
      if (several) box.append(text(s.classics.dishHeading, 'heading'));
      box.append(lineList(ui, shown.slots, amounts));
      lists.append(box);
    }
    choice?.sync();

    // "Taste and adjust", a frame's last step, stands under its own heading, as on the web.
    const last = s.classics.framework.tasteStep;
    for (const [heading, steps] of [
      [t.dish.method, result.dish.steps.filter((step) => step.component !== last)],
      [last, result.dish.steps.filter((step) => step.component === last)],
    ] as const) {
      if (steps.length === 0) continue;
      const method = new Adw.PreferencesGroup({ title: heading });
      for (const step of steps) {
        const row = new Adw.ActionRow({ use_markup: false });
        row.set_title(step.text);
        row.add_prefix(
          new Gtk.Label({
            label: String(step.number),
            valign: Gtk.Align.START,
            css_classes: ['heading', 'dimmed'],
            margin_top: 12,
          }),
        );
        method.add(row);
      }
      methodBox.append(method);
    }
    methodBox.set_visible(result.dish.steps.length > 0);
    // "Goes with" is told the lines as chosen.
    pairing.show([...shown.components.flatMap((c) => c.lines), ...shown.slots]);
    const source = new Adw.PreferencesGroup();
    source.add(sourceGroup(shown));
    foot.append(source);
  }

  draw();
  // The page opens at its top, where its own title shows.
  head.title.set_title('');
  // The catalogue's names are the same for the whole run, so nothing else redraws the page.
  return { page, update: () => undefined };
}
