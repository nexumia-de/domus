// Amount to display text. Stored values are never changed: this converts
// and rounds for the screen only (decision: units and display).
import { convert } from './convert';
import { decimalsOf, decimalText, mixedText, trimmedText } from './number-text';
import { parseAmount } from './parse';
import { onPourGrid, roundForDisplay, roundingFor } from './rounding';
import { fail, ok } from './types';
import type { Amount, AmountLang, DisplaySystem, Result, UnitId, UnitOverrides } from './types';

export type FormatOptions = {
  system?: DisplaySystem; // default metric
  overrides?: UnitOverrides;
  /** The text the user typed; shown unchanged if it still says this amount in the display unit. */
  entered?: string;
  /**
   * `batch`: whole millilitres and no exact pour amounts, the precision whose error batches
   * measure (`roundingError`); default `pour`: bar pours (docs/units.md#display-and-rounding).
   */
  precision?: 'pour' | 'batch';
  /** The language of the unit words and the decimal mark; default English. */
  lang?: AmountLang;
};

export type Formatted = {
  text: string;
  /** The amount as shown: display unit, rounded value. */
  shown: Amount;
  /** The rounding step used, in the display unit. */
  step: number;
};

const EXACT_GRID_STEP: Partial<Record<UnitId, number>> = { ml: 0.01, cl: 0.01, g: 0.01 };

const OUNCE: Record<DisplaySystem, UnitId> = { metric: 'ml', us: 'oz_us', imperial: 'oz_imp' };

/**
 * The unit an amount is shown in: its own if it belongs to the system or is a convention.
 *
 * @param unit - The stored unit id.
 * @param system - The display system setting.
 * @returns The unit id to show; the stored amount itself is never rewritten.
 */
export function displayUnit(unit: UnitId, system: DisplaySystem): UnitId {
  if (unit === 'ml' || unit === 'cl') return system === 'metric' ? unit : OUNCE[system];
  if (unit === 'oz_us' || unit === 'oz_imp') return OUNCE[system];
  if (unit === 'oz_mass') return system === 'metric' ? 'g' : unit;
  return unit;
}

const WORDS: Partial<Record<UnitId, [string, string]>> = {
  barspoon: ['bar spoon', 'bar spoons'],
  dash: ['dash', 'dashes'],
  drop: ['drop', 'drops'],
  splash: ['splash', 'splashes'],
  whole: ['whole', 'whole'],
  leaf: ['leaf', 'leaves'],
  pinch: ['pinch', 'pinches'],
  peel: ['peel', 'peels'],
  slice: ['slice', 'slices'],
  sprig: ['sprig', 'sprigs'],
  wedge: ['wedge', 'wedges'],
  piece: ['piece', 'pieces'],
  cube: ['cube', 'cubes'],
  stalk: ['stalk', 'stalks'],
  scoop: ['scoop', 'scoops'],
  chunk: ['chunk', 'chunks'],
  yolk: ['yolk', 'yolks'],
  stick: ['stick', 'sticks'],
  bean: ['bean', 'beans'],
  capsule: ['capsule', 'capsules'],
};

/** German: one and more than one. Every word is also read by `parseAmount` (data/units.json). */
const WORDS_DE: Partial<Record<UnitId, [string, string]>> = {
  tsp: ['TL', 'TL'],
  tbsp: ['EL', 'EL'],
  barspoon: ['Barlöffel', 'Barlöffel'],
  dash: ['Dash', 'Dashes'],
  drop: ['Tropfen', 'Tropfen'],
  splash: ['Schuss', 'Schuss'],
  top: ['auffüllen', 'auffüllen'],
  whole: ['ganz', 'ganze'],
  leaf: ['Blatt', 'Blätter'],
  pinch: ['Prise', 'Prisen'],
  peel: ['Zeste', 'Zesten'],
  slice: ['Scheibe', 'Scheiben'],
  sprig: ['Zweig', 'Zweige'],
  wedge: ['Spalte', 'Spalten'],
  piece: ['Stück', 'Stück'],
  cube: ['Würfel', 'Würfel'],
  stalk: ['Stängel', 'Stängel'],
  scoop: ['Kugel', 'Kugeln'],
  chunk: ['Brocken', 'Brocken'],
  yolk: ['Eigelb', 'Eigelbe'],
  stick: ['Stange', 'Stangen'],
  bean: ['Bohne', 'Bohnen'],
  capsule: ['Kapsel', 'Kapseln'],
};

const SYMBOL: Partial<Record<UnitId, string>> = {
  oz_us: 'oz',
  oz_imp: 'imp oz',
  oz_mass: 'oz av',
};

/**
 * The word or symbol a unit is shown with.
 *
 * @param unit - Unit id.
 * @param value - The amount it stands behind; above 1 takes the plural.
 * @param lang - Default English.
 * @returns For example `dashes`, `oz` or, in German, `Tropfen`.
 */
export function unitText(unit: UnitId, value: number, lang: AmountLang = 'en'): string {
  const words = (lang === 'de' ? WORDS_DE : WORDS)[unit];
  if (words) return value <= 1 ? words[0] : words[1];
  return SYMBOL[unit] ?? unit;
}

/**
 * Like `formatAmount`, with the shown amount and the rounding step.
 *
 * @param amount - Value in `amount.unit`.
 * @param options - Display system and entered-unit handling.
 * @returns `text`, `shown` (amount in the display unit, rounded) and `step` (rounding step in the display unit), or an error.
 */
export function formatAmountDetailed(
  amount: Amount,
  options: FormatOptions = {},
): Result<Formatted> {
  const system = options.system ?? 'metric';
  const unit = displayUnit(amount.unit, system);
  let value = amount.value;
  if (unit !== amount.unit) {
    const c = convert(amount, unit, options.overrides);
    if (!c.ok) return c;
    value = c.value.value;
  } else if (!Number.isFinite(value) || value < 0) {
    return fail('invalid_value', 'An amount must be a finite number of zero or more.');
  }
  // An amount that was not converted and sits on the unit's finest grid is shown
  // exactly (22.5 ml stays 22.5 ml); only converted or off-grid values round.
  const batch = options.precision === 'batch';
  const exact = !batch && unit === amount.unit && onPourGrid(unit, value);
  const { value: rounded, step } = exact
    ? { value, step: EXACT_GRID_STEP[unit] ?? 1 }
    : roundForDisplay(unit, value, batch);
  const shown: Amount = { value: rounded, unit };
  if (options.entered !== undefined) {
    const parsed = parseAmount(options.entered);
    if (parsed.ok && parsed.value.unit === unit && Math.abs(parsed.value.value - value) < 1e-9) {
      return ok({ text: options.entered.trim(), shown, step });
    }
  }
  const number =
    rounded === 0
      ? '0'
      : roundingFor(unit, value, batch).fractional
        ? mixedText(rounded)
        : (unit === 'ml' && !batch) || exact
          ? trimmedText(rounded, decimalsOf(step))
          : decimalText(rounded, decimalsOf(step));
  const lang = options.lang ?? 'en';
  // German writes a decimal comma; fractions (`1½`, `1 1/16`) have no mark.
  const written = lang === 'de' ? number.replace('.', ',') : number;
  return ok({ text: `${written} ${unitText(unit, rounded, lang)}`, shown, step });
}

/**
 * Formats an amount for display (rounded for reading, never stored).
 *
 * @param amount - Value in `amount.unit`.
 * @param options - Display system and entered-unit handling.
 * @returns The text, for example `45 ml` or `1.5 oz`, or an error.
 */
export function formatAmount(amount: Amount, options: FormatOptions = {}): Result<string> {
  const f = formatAmountDetailed(amount, options);
  return f.ok ? ok(f.value.text) : f;
}
