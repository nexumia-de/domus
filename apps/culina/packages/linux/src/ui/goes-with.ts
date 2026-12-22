// "Goes with" on the dish page, as on the web app's dish (docs/behaviour.md, "Goes with"): one tap
// down, two closed rows, "Proven together" (the project's kitchen table) and "From the flavour
// data" (FlavorDB), each with the ingredients the dish does not have and what of the dish they go
// with, the hint and the source with its licence. The ranking is the web app's `goesWith`
// (src/flavour.ts); the data is read when a row is first opened, not before.
import Adw from 'gi://Adw?version=1';
import GLib from 'gi://GLib';
import type { GoesWith, PairingRow } from '@culina/app/core';
import type { Ui } from './context';

/* eslint-disable @typescript-eslint/no-explicit-any */
export function goesWithGroup(ui: Ui): {
  group: any;
  /** The lines of the dish as drawn; called on every draw. */
  show(lines: readonly { ingredient?: string; name: string }[]): void;
} {
  const t = ui.s.pairing;
  const group = new Adw.PreferencesGroup({ title: t.heading });
  const proven = new Adw.ExpanderRow({
    title: t.provenHeading,
    subtitle: t.provenBasis,
    use_markup: false,
  });
  const computed = new Adw.ExpanderRow({
    title: t.computedHeading,
    // The web app's lead-in ends in a colon before its list; as a subtitle it ends without.
    subtitle: t.intro.replace(/:$/, ''),
    use_markup: false,
  });
  group.add(proven);
  group.add(computed);
  const added = new Map<any, any[]>([
    [proven, []],
    [computed, []],
  ]);
  let lines: readonly { ingredient?: string; name: string }[] = [];
  let drawnFor: string | undefined;

  const put = (expander: any, rows: any[]): void => {
    for (const row of added.get(expander) ?? []) expander.remove(row);
    for (const row of rows) expander.add_row(row);
    added.set(expander, rows);
  };
  const textRow = (title: string): any => {
    const row = new Adw.ActionRow({ use_markup: false, title_lines: 0 });
    row.set_title(title);
    return row;
  };
  const offerRow = (offer: PairingRow): any => {
    const row = new Adw.ActionRow({ use_markup: false, css_classes: ['culina-target'] });
    row.set_title(offer.name);
    if (offer.with.length > 0) row.set_subtitle(t.rowWith(offer.with.join(', ')));
    return row;
  };

  const fill = (): void => {
    const key = JSON.stringify(lines);
    if (key === drawnFor) return;
    drawnFor = key;
    const loaded = ui.flavour.loaded();
    const found: GoesWith = ui.flavour.goesWith(lines);
    put(proven, found.proven.length === 0 ? [textRow(t.none)] : found.proven.map(offerRow));
    const foot = [t.hint, t.limits, `${t.source} ${t.links}`].map((line) => {
      const row = textRow(line);
      row.add_css_class('dimmed');
      return row;
    });
    put(
      computed,
      loaded === undefined
        ? [textRow(t.notLoaded)]
        : found.might.length === 0
          ? [textRow(found.proven.length > 0 ? t.none : t.unknown), ...foot]
          : [...found.might.map(offerRow), ...foot],
    );
  };

  // Opened: the rows are filled after the page has drawn the opening, as reading the data takes a moment.
  const opened = (): void => {
    if (!proven.get_expanded() && !computed.get_expanded()) return;
    if (drawnFor === JSON.stringify(lines)) return;
    put(proven, [textRow(t.loading)]);
    put(computed, [textRow(t.loading)]);
    GLib.idle_add(GLib.PRIORITY_DEFAULT_IDLE, () => {
      fill();
      return GLib.SOURCE_REMOVE;
    });
  };
  put(proven, [textRow(t.loading)]);
  put(computed, [textRow(t.loading)]);
  proven.connect('notify::expanded', opened);
  computed.connect('notify::expanded', opened);

  return {
    group,
    show(next) {
      lines = next;
      opened();
    },
  };
}
