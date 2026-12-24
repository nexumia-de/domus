// The offer on a dish's page (roadmap goal 11, issue 226): under the ingredients, one quiet line
// that says how many ingredients the stock lacks for the dish as shown (filling, portions) and a
// button that opens the confirmation. While the household keeps nothing in stock (no item, no
// staple that is out) the line says how many the dish needs, and the confirmation leaves what most
// kitchens have unticked: the way to the list asks for no setting up. Nothing when nothing lacks,
// when the shared database is not there, or before the catalogue is loaded. What this page put on
// the list is counted ("…; 4 of them on the shopping list"), and when all of it is there the line
// says so and offers nothing; the list itself is not read for it (a hand-over on an earlier visit
// says "already" when it is made).
//
// The confirmation, the write and the message after it are in ./confirm.ts, built as
// `hand-over.js` and loaded when the cook first opens it: it carries the list package's rules and
// usual items, which main.js does not (test/build.test.ts). A module that does not load, or comes
// from another build than this main.js (the service worker updated the app while the page was
// open), is said in a status line; the button stays.
import type { Lang } from '@culina/engine';
import { catalogueEntries } from '../../classics/names';
import { cookToday, notebookSource } from '../../cook/source';
import { listGoneStaples, listStatus, listStock, listWriter, stockSpaces } from '../../notebook';
import { heldAsNeeded } from '../../shared-list/handed';
import { listAmountText } from '../../shared-list/lines';
import { lackingAmounts, lineName, usualIds, type KitchenInput } from '../../shared-list/report';
import { offerText } from '../../shared-list/words';
import { el } from '../../shell/el';
import { strings } from '../../strings';
import type { HandOverEnv, HandOverLack } from './confirm';
import { ChunkProblem, loadChunk, loadedChunk } from './chunk';
import type { OfferedDish } from './offered-dish';
import { focusAfterDraw, handOverSession } from './session';

const w = strings.handOver;

const env: HandOverEnv = { w, writer: listWriter, spaces: stockSpaces, listStatus };

/** The household's kitchen as the finder reads it; undefined before the catalogue is loaded. */
const kitchenNow = (lang: Lang): KitchenInput | undefined => {
  const catalogue = catalogueEntries();
  if (catalogue.size === 0) return undefined;
  return { lang, source: notebookSource(), catalogue, today: cookToday() };
};

/** Whether the household keeps a stock here: something is there, or a staple is out. */
const stocked = (): boolean => listStock().length > 0 || listGoneStaples().length > 0;

/** What the dish lacks as the confirmation writes it. */
const lackOf = (dish: OfferedDish, kitchen: KitchenInput): HandOverLack | undefined => {
  const found = dish.lack(kitchen);
  if (found === undefined) return undefined;
  return {
    report: found.report,
    nameOf: lineName(found.byId, kitchen.lang),
    amountText: (amount, measure) => listAmountText(amount, kitchen.lang, measure),
    title: found.report.name,
    dish: dish.key,
    ...(stocked() ? {} : { usual: usualIds(dish.lack, kitchen) }),
  };
};

/**
 * The offer and, once opened, the confirmation and the message after a hand-over, for a dish as
 * its page shows it; empty when there is nothing to offer or say.
 * @param redraw - Draws this dish page again (its ingredients, this offer).
 */
export const handOverOffer = (dish: OfferedDish, lang: Lang, redraw: () => void): HTMLElement[] => {
  if (listWriter() === undefined) return [];
  const session = handOverSession(dish.id);
  // The notebook draws the whole screen again on every change, the write included, so a draw
  // asked for later (after the write, after Undo) goes to the page drawn last.
  session.draw = redraw;
  const again = (): void => session.draw?.();
  const kitchen = kitchenNow(lang);
  const found = kitchen === undefined ? undefined : dish.lack(kitchen);
  // Handed over by this page, and on the list with the amount needed now; at other portions, with
  // another filling or where the list kept its own amount a line differs, and the button stays.
  const lacking =
    found === undefined
      ? undefined
      : lackingAmounts(found, lang, (amount, measure) => listAmountText(amount, lang, measure));
  const settled = lacking?.filter((l) => heldAsNeeded(session.handed.get(l.id), l.amount));
  const offer = offerText(lacking?.length, w, settled?.length, stocked());
  if (offer === undefined || !offer.button) session.open = false;
  const box = el('div', 'handover');
  if (offer !== undefined) {
    const line = el('p', 'note-quiet handover-offer');
    line.append(el('span', 'handover-count', offer.text));
    if (offer.button) {
      const open = el('button', 'btn quiet handover-open', w.offerButton);
      open.type = 'button';
      open.dataset['ho'] = 'offer';
      open.setAttribute('aria-expanded', String(session.open));
      if (session.open) open.setAttribute('aria-controls', 'handover-confirm');
      open.addEventListener('click', () => {
        if (session.open) return;
        loadChunk().then(
          () => {
            session.problem = undefined;
            session.open = true;
            session.focus = 'first';
            again();
          },
          (e: unknown) => {
            session.problem = e instanceof ChunkProblem ? e.text : w.loadProblem;
            again();
          },
        );
      });
      line.append(open);
    }
    box.append(line);
  }
  if (session.problem !== undefined) {
    const problem = el('p', 'note-quiet handover-problem', session.problem);
    problem.setAttribute('role', 'status');
    box.append(problem);
  }
  const chunk = loadedChunk();
  if (chunk !== undefined) {
    const lack = session.open && kitchen !== undefined ? lackOf(dish, kitchen) : undefined;
    box.append(
      ...chunk.handOverParts({
        env,
        session,
        redraw: again,
        ...(lack === undefined ? {} : { lack }),
      }),
    );
  }
  if (box.childElementCount === 0) return [];
  focusAfterDraw(box, session);
  return [box];
};
