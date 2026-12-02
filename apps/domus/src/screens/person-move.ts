// A device that rated in a space on this device only and then joined a household: offers to move
// those ratings into this space under the person the device is here. See docs/persons.md.
import { devicePerson, movableRecords, moveDeviceRecords } from '@nexumia-de/hospes';
import { h } from '../dom';
import type { Ctx } from './context';
import { busy, button, buttonRow, notice } from './parts';

/**
 * The card is hidden while there is nothing to move. `redraw` after the device's person changed,
 * which enables or disables the button.
 */
export function personMoveCard(
  ctx: Ctx,
  spaceId: string,
): { element: HTMLElement; redraw: () => Promise<void> } {
  const { t } = ctx;
  const card = h('section', { class: 'card', hidden: true, 'data-testid': 'person-move' });
  const draw = async (result?: string): Promise<void> => {
    const offers = await movableRecords(ctx.deps.store, spaceId);
    const me = await devicePerson(ctx.deps.store, spaceId);
    const parts: Node[] = [];
    if (result !== undefined) parts.push(notice('ok', result));
    for (const offer of offers) {
      const from = offer.spaceName ?? t.join.unnamed;
      const move = button(
        t.person.moveButton,
        () => {
          void busy([move], async () => {
            const moved = await moveDeviceRecords(
              ctx.deps.store,
              offer.spaceId,
              spaceId,
              ctx.deps.now,
            );
            await draw(moved ? t.person.moved(moved.moved, moved.kept) : undefined);
          });
        },
        { primary: true, testid: 'person-move-button' },
      );
      move.disabled = me === undefined;
      parts.push(h('p', {}, t.person.moveText(offer.count, from, me?.name)), buttonRow(move));
    }
    card.hidden = parts.length === 0;
    card.replaceChildren(...(parts.length > 0 ? [h('h2', {}, t.person.moveTitle), ...parts] : []));
  };
  void draw();
  return { element: card, redraw: () => draw() };
}
