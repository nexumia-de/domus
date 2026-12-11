// One row of the drinks list: name, then template (when it has one) and ABV
// after dilution on the second line, and at the end a muted word for what the stock makes of
// it. The ABV is computed when the row is made, not before.

import * as glyph from '../../components/glyphs';
import { h } from '../../dom';
import type { Availability } from '../../stock/derived';
import { strings } from '../../strings';
import type { DrinkAlcohol } from '../browse/alcohol';
import { drinkLine } from '../browse/drink-line';
import type { BrowseModel, Drink } from '../browse/model';

export function drinkRow(
  model: BrowseModel,
  drink: Drink,
  href: string,
  selected: boolean,
  availability?: Availability,
  alcohol?: DrinkAlcohol,
  /** The row is the list's one tab stop; the arrow keys move it (shortcuts.ts). */
  tabStop = true,
): HTMLElement {
  const { spec } = drink;
  const template = spec.templateId ? model.templateById.get(spec.templateId) : undefined;
  const abv = model.abvOf(spec);
  const second = drinkLine(
    template?.name,
    abv,
    alcohol && strings.browse.alcohol.classWords[alcohol.class],
  );
  return h(
    'li',
    {},
    h(
      'a',
      {
        class: 'row',
        href,
        'aria-current': selected ? 'true' : undefined,
        tabindex: tabStop ? undefined : '-1',
      },
      h(
        'span',
        { class: 'row-main' },
        h('span', { class: 'row-title' }, spec.name),
        h('span', { class: 'row-sub' }, second),
      ),
      availability && availabilityTag(model, availability),
    ),
  );
}

/**
 * Words and a shape, never colour alone: a check, a swap or a dash. A status, not a control, so
 * it is drawn as muted text without a border or fill (issue 103).
 */
function availabilityTag(model: BrowseModel, a: Availability): HTMLElement {
  const words = strings.browse.availability;
  if (a.kind === 'makeable') {
    return h(
      'span',
      { class: 'row-status row-status--makeable' },
      glyph.check(),
      words.tagMakeable,
    );
  }
  if (a.kind === 'substitute') {
    return h('span', { class: 'row-status' }, glyph.swap(), words.tagSubstitute);
  }
  return h(
    'span',
    { class: 'row-status' },
    glyph.none(),
    a.kind === 'several'
      ? words.tagMissingMany(a.count)
      : words.tagMissing(model.ingredientName(a.missing) ?? a.missing),
  );
}
