// How the amounts the engine derived are written on screen. No arithmetic: the engine converted and
// scaled and rounds for display (`roundMass`, `roundPieces`, `roundMeasure`); this picks the words.
// The derived numbers stay as they are: sums and nutrition read them, not this text.
import type {
  Amount,
  DerivedLine,
  DerivedRange,
  HouseholdMeasure,
  StepTemperature,
  StepTime,
} from '@culina/engine';
import { formatMass, formatNumber } from '../shared/mass';
import { measureText, piecesFigure, piecesMany, piecesText, unitName } from '../shared/units';
import { strings } from '../strings';

const t = strings.classics;

/**
 * One derived amount as text: grams; millilitres, or the spoon or cup the source wrote; pieces in
 * quarters below one and in halves from one, "a little" below an eighth.
 */
export const amountText = (a: Amount, measure?: HouseholdMeasure): string => {
  if (a.unit === 'g') return formatMass(a.value, 'g');
  if (a.unit === 'ml') {
    if (measure !== undefined) return measureText(a.value, measure);
    return `${formatNumber(a.value, a.value < 10 ? 1 : 0)} ${unitName('ml')}`;
  }
  return piecesText(a.value);
};

/** The amount of a line: the source's range when it gave one, else the amount; none for no amount. */
export const lineAmountText = (
  line: Pick<DerivedLine, 'amount' | 'measure'>,
  range: DerivedRange | undefined,
): string | undefined => {
  if (range !== undefined)
    return t.amountRange(amountText(range.min, line.measure), amountText(range.max, line.measure));
  return line.amount === undefined ? undefined : amountText(line.amount, line.measure);
};

/** What a counted ingredient is called: the noun for one piece or less, or for more ("Onion"). */
export type NounOf = (id: string, many: boolean) => string | undefined;

/**
 * The amount and the name of a line the recipe counts, where the entry has a noun: "½" and
 * "Onion", "2–3" and "Bay leaves", so the line reads "½ Onion". Undefined for any other line, which
 * keeps its amount ("1 pcs") and its name.
 */
export const countedLine = (
  line: Pick<DerivedLine, 'amount' | 'ref'>,
  range: DerivedRange | undefined,
  nounOf: NounOf | undefined,
): { amount: string; name: string } | undefined => {
  const first = range?.min ?? line.amount;
  const last = range?.max ?? line.amount;
  if (nounOf === undefined || line.ref?.kind !== 'ingredient') return undefined;
  if (first?.unit !== 'count' || last?.unit !== 'count') return undefined;
  const name = nounOf(line.ref.id, piecesMany(last.value));
  if (name === undefined) return undefined;
  const amount =
    range === undefined
      ? piecesFigure(first.value)
      : t.amountRange(piecesFigure(first.value), piecesFigure(last.value));
  return { amount, name };
};

const TIME = { s: t.seconds, min: t.minutes, h: t.hours } as const;
const TEMPERATURE = { C: t.celsius, F: t.fahrenheit } as const;

/** A number of a time or temperature in the user's language: "2,5" in German. */
const figure = (n: number | undefined): string | undefined =>
  n === undefined ? undefined : formatNumber(n, 2);

/** Time as the source gives it. */
export const timeText = (time: StepTime): string =>
  TIME[time.unit](figure(time.value) as string, figure(time.to));

/** The seconds of a step's time for a timer: the lower end of a range (the cook looks then). */
export const timeSeconds = (time: StepTime): number =>
  time.value * (time.unit === 'h' ? 3600 : time.unit === 'min' ? 60 : 1);

/** Temperature as the source gives it. */
export const temperatureText = (temperature: StepTemperature): string =>
  TEMPERATURE[temperature.unit](figure(temperature.value) as string, figure(temperature.to));
