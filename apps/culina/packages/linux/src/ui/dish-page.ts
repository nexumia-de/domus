// A classic: the portions, the ingredients with the amounts for them (the engine's numbers), the
// method, and the source. "Cook step by step" is in the bottom bar. A shipped dish is shown as it
// is cooked (the session's `dish`: without the alternatives of its slots); a slot with
// alternatives (a frame: the beans in place of the chicken) has a combo row under the ingredients,
// and choosing draws the dish again as chosen; the cook page reads the same choice. Nutrition and
// the handling and substitute notes of the web app are not here (docs/native-linux.md). "Goes
// with" is above the source, closed (./goes-with.ts).
import { pickText, type Classic } from '@culina/engine';
import Adw from 'gi://Adw?version=1';
import Gtk from 'gi://Gtk?version=4.0';
import {
  cookView,
  dishView,
  portionsOf,
  roleLabel,
  setPortions,
  techniques,
  type DishView,
  type StepView,
} from '@culina/app/core';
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

  /** The dish with the cook's choices of filling; read again after a choice. */
  let dish: Classic = classic;
  /** The page's own title (the dish's name in full), once drawn. */
  let nameLabel: any;
  // The header names the dish only once the page's own title has scrolled away: while both show,
  // the header repeated it, cut off at 360 px, right above it in full (issue 103). The subtitle
  // (course, with or without meat) stays.
  const headerTitle = (): void => {
    const [drawn, bounds] = nameLabel?.compute_bounds(scrolled) ?? [false];
    // Before the first allocation the bounds are empty: the title counts as shown.
    const away =
      drawn === true && bounds.size.height > 0 && bounds.origin.y + bounds.size.height <= 0;
    head.title.set_title(away ? title : '');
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
  const stepsOf = (): StepView[] => {
    const steps = cookView(dish, portions, ui.lang, ui.nameOf, techniques(), new Set());
    return steps.ok ? steps.steps : [];
  };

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
  // A redraw unparents the focused button (GTK 4 then unsets the window's focus): it takes it back.
  stepper.minus.connect('clicked', () => change(portions - 1, stepper.minus));
  stepper.plus.connect('clicked', () => change(portions + 1, stepper.plus));

  const pairing = goesWithGroup(ui);

  /** "Choose what goes in": a combo row per slot with alternatives, titled with its role. */
  const fillingGroup = ((): any => {
    const choices = session.fillings(classic.id);
    if (choices.length === 0) return undefined;
    const group = new Adw.PreferencesGroup({ title: s.classics.fillingHeading });
    for (const choice of choices) {
      const row = new Adw.ComboRow({
        title: roleLabel(choice.role),
        use_markup: false,
        model: Gtk.StringList.new(choice.options.map((option) => option.name)),
        // `fillingChoices` puts the recipe in the dish first. The model is made once, so the
        // options keep their places after a choice.
        selected: 0,
      });
      row.connect('notify::selected', () => {
        const option = choice.options[row.get_selected()];
        if (option === undefined) return;
        if (!session.chooseFilling(classic.id, choice.slotIndex, option.id)) return;
        dish = session.dish(classic.id) ?? dish;
        draw();
        // The redraw unparented the group and with it the focus; the row takes it back.
        row.grab_focus();
      });
      group.add(row);
    }
    return group;
  })();

  function change(next: number, button: any): void {
    portions = Math.max(1, Math.min(MAX_PORTIONS, next));
    setPortions(dish.id, portions);
    draw();
    // At 1 or 99 the button is insensitive and cannot hold the focus: the other one takes it.
    (button.get_sensitive()
      ? button
      : button === stepper.minus
        ? stepper.plus
        : stepper.minus
    ).grab_focus();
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

  function draw(): void {
    clear(body);
    const result = dishView(dish, portions, ui.lang, ui.nameOf);
    if (!result.ok) {
      body.append(statusPage({ title: s.classics.portionsUnknown, vexpand: true }));
      return;
    }
    const shown = result.view;
    head.title.set_subtitle(
      `${s.classics.course[shown.course]} · ${shown.vegetarian ? s.classics.withoutMeat : s.classics.withMeat}`,
    );
    stepper.set(portions);
    stepper.minus.set_sensitive(portions > 1);
    stepper.plus.set_sensitive(portions < MAX_PORTIONS);
    const top = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 6 });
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
    body.append(top);
    body.append(portionGroup);

    const ingredients = new Adw.PreferencesGroup({ title: t.dish.ingredients });
    const lists = new Gtk.Box({ orientation: Gtk.Orientation.VERTICAL, spacing: 18 });
    // One amount column for every group of the dish, not one width per group (issue 103).
    const amounts = new Gtk.SizeGroup({ mode: Gtk.SizeGroupMode.HORIZONTAL });
    ingredients.add(lists);
    body.append(ingredients);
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
    // Under the ingredients, as on the web; the same widget after a redraw.
    if (fillingGroup !== undefined) body.append(fillingGroup);

    const steps = stepsOf();
    if (steps.length > 0) {
      const method = new Adw.PreferencesGroup({ title: t.dish.method });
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
      body.append(method);
    }
    // "Goes with", closed, above the source, as the first of the web app's closed sections; the
    // same widget after a redraw, told the lines as chosen.
    pairing.show([...shown.components.flatMap((c) => c.lines), ...shown.slots]);
    body.append(pairing.group);
    const foot = new Adw.PreferencesGroup();
    foot.add(sourceGroup(shown));
    body.append(foot);
  }

  draw();
  headerTitle();
  // The catalogue's names are the same for the whole run, so nothing else redraws the page.
  return { page, update: () => undefined };
}
