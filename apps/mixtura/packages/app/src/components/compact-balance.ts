// The compact balance bar of Try a Swap: the three figures with their
// position word (when the range allows one) and the difference to the saved
// drink, kept in view above the bottom bar while lines are edited. Hidden
// where the balance panel is beside the lines (docs/screens-browse.md#swap-mode).

import { h } from '../dom';
import type { CompactItem } from '../screens/spec/balance-vm';
import { swapStrings } from '../screens/spec/swap-strings';
import { strings } from '../strings';
import * as glyph from './glyphs';

const word = strings.balance.position;
const ICON: Record<string, (() => SVGElement) | undefined> = {
  [word.within]: glyph.within,
  [word.below]: glyph.below,
  [word.above]: glyph.above,
};

export function compactBar(items: readonly CompactItem[]): HTMLElement {
  return h(
    'div',
    {
      class: 'compact-balance',
      role: 'status',
      'aria-label': swapStrings.compact,
      'data-compact': '',
      // A drink without amounts has no figures: the panel says so, the bar stays away.
      hidden: items.length === 0,
    },
    ...items.map((item) => {
      const icon = item.positionShort ? ICON[item.positionShort] : undefined;
      return h(
        'span',
        { class: 'compact-item' },
        `${item.name} `,
        h('strong', { class: 'num' }, item.value),
        item.deltaShort && h('span', { class: 'compact-delta num' }, ` ${item.deltaShort}`),
        icon && icon(),
        item.positionShort,
      );
    }),
  );
}
