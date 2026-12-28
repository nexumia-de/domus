// The staples the cook sets up once on "Your staples" and the finder then assumes to be there
// (docs/behaviour.md#stock). The list is the app's judgement of what a central European home kitchen
// usually has, nothing more: the cook unticks what is not there and adds what is missing. Each entry
// is a catalogue id; a test checks that every one exists and that none is listed twice. Water is no
// staple here: the finder treats it as the kitchen's.
import type { StockRecord } from '../records';

export interface Staple {
  /** Catalogue id. */
  id: string;
}

export const STAPLES: readonly Staple[] = [
  { id: 'fdc-173468' }, // salt, table
  { id: 'fdc-170931' }, // black pepper
  { id: 'fdc-group-oil-sunflower' },
  { id: 'fdc-171413' }, // olive oil
  { id: 'fdc-group-butter' },
  { id: 'fdc-group-wheat-flour' },
  { id: 'fdc-169655' }, // sugar, granulated
  { id: 'fdc-170000' }, // onions
  { id: 'fdc-169230' }, // garlic
  { id: 'fdc-group-rice' },
  { id: 'fdc-group-pasta' },
  { id: 'fdc-group-soup-stock' },
  { id: 'fdc-group-vinegar' },
  { id: 'fdc-172234' }, // mustard, prepared
  { id: 'fdc-group-tomato-products-canned' },
  { id: 'fdc-group-egg' },
  { id: 'fdc-group-milk' },
  { id: 'fdc-171329' }, // paprika
  { id: 'fdc-170932' }, // cayenne, chili flakes
  { id: 'fdc-170923' }, // cumin
  { id: 'fdc-171328' }, // oregano
  { id: 'fdc-170917' }, // bay leaf
  { id: 'fdc-171320' }, // cinnamon
  { id: 'fdc-171326' }, // nutmeg
  { id: 'fdc-170926' }, // ginger, ground
  { id: 'fdc-170924' }, // curry powder
  { id: 'fdc-group-leavening-agents-baking-powder' },
  { id: 'fdc-175043' }, // dry yeast
  { id: 'fdc-169698' }, // cornstarch
  { id: 'fdc-169640' }, // honey
  { id: 'fdc-174277' }, // soy sauce
];

/**
 * What a kitchen the app knows nothing of is taken to have, for the shopping list of a dish: the
 * staples above and the plain oils a dish may name instead of sunflower or olive oil.
 */
export const USUAL_IN_KITCHEN: readonly string[] = [
  ...STAPLES.map((s) => s.id),
  'fdc-172336', // canola oil
  'fdc-group-oil-vegetable',
];

/** The ingredient ids that are staples now: ticked as always there. */
export const stapleIds = (stock: readonly StockRecord[]): string[] =>
  stock.flatMap((i) => (i.ref.kind === 'ingredient' && i.always === true ? [i.ref.id] : []));

/**
 * The staples a dish may count on, each once: the ones there, or before any is set up (`setUp`: one
 * is there or out) the whole list, so that no cook starting out is judged by an empty kitchen.
 */
export const assumedStaples = (stock: readonly StockRecord[], setUp: boolean): string[] =>
  setUp ? [...new Set(stapleIds(stock))] : STAPLES.map((s) => s.id);

/**
 * The staples the cook starts from: the ones already set up, those that are there and those that
 * are out (`out`: their ids), or the whole list on a first visit.
 */
export const initialStaples = (
  stock: readonly StockRecord[],
  out: readonly string[] = [],
): string[] => {
  const set = [...stapleIds(stock), ...out];
  return set.length > 0 ? set : STAPLES.map((s) => s.id);
};

/** What the set-up screen lists: the whole list and anything else that is a staple now. */
export const listedStaples = (
  stock: readonly StockRecord[],
  out: readonly string[] = [],
): string[] => [...new Set([...STAPLES.map((s) => s.id), ...stapleIds(stock), ...out])];

const DETAIL = ['amount', 'state', 'storage', 'preparedOn', 'useBy', 'note'] as const;

/** Always there and nothing entered besides. */
export const isBareStapleDetail = (detail: Omit<StockRecord, 'id' | 'ref'>): boolean =>
  detail.always === true && DETAIL.every((k) => detail[k] === undefined);

/** A staple as set up: always there and nothing entered besides, so the list shows it by name only. */
export const isBareStaple = (item: StockRecord): boolean =>
  item.ref.kind === 'ingredient' && isBareStapleDetail(item);
