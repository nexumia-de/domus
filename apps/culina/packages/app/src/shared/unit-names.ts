// The name of every unit where one is shown or chosen, in both languages; percent is written as %.
// The strings take their `units` from here. A file of its own, so that an amount on the shopping
// list can be read in either language without the app's other texts (../shared-list/amount-text.ts,
// part of the hand-over module).

export const unitNamesEn = {
  g: 'g',
  kg: 'kg',
  oz: 'oz',
  lb: 'lb',
  ml: 'ml',
  l: 'l',
  tsp: 'tsp',
  tbsp: 'tbsp',
  cup: 'cup',
  'imp-floz': 'fl oz (UK)',
  'imp-gill': 'gill (UK)',
  'imp-pint': 'pint (UK)',
  'imp-quart': 'quart (UK)',
  count: 'pcs',
  /** One piece, where a text says how many to buy (the shopping list): "1 pc". */
  'count-one': 'pc',
  percent: '%',
};

export const unitNamesDe: typeof unitNamesEn = {
  g: 'g',
  kg: 'kg',
  oz: 'oz',
  lb: 'lb',
  ml: 'ml',
  l: 'l',
  tsp: 'TL',
  tbsp: 'EL',
  cup: 'Tasse',
  'imp-floz': 'Flüssigunze (brit.)',
  'imp-gill': 'Gill (brit.)',
  'imp-pint': 'Pint (brit.)',
  'imp-quart': 'Quart (brit.)',
  count: 'Stück',
  'count-one': 'Stück',
  percent: '%',
};
