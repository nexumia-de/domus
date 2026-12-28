// The balance panel as data: every text and number the panel shows, worked
// out from the engine's figures and range check, so a test can read the
// panel without a browser (docs/screens-browse.md#spec, docs/design.md#drawing-balance).
// Nothing here judges a drink: a figure is within, below or above a range,
// unknown with the ingredients that lack the value, or has no range.

import {
  checkRange,
  type BalanceFigures,
  type BalanceResult,
  type Excluded,
  type Figure,
  type RangeCheck,
  type RangeFigure,
} from '@mixtura/engine';
import { trackGeometry, type TrackGeometry } from '../../components/track';
import { strings } from '../../strings';
import type { Template } from '../browse/types';
import { fixed, listNames } from './format';
import { noLineHas } from './no-value';
import { signed, type FigureChange, type SwapDelta } from './swap-delta';
import { swapStrings } from './swap-strings';

export type FigureStatus = 'within' | 'below' | 'above' | 'unknown';

export interface FigureVM {
  key: RangeFigure;
  name: string;
  unit: string;
  /** The value as shown, or "No figure". */
  valueText: string;
  known: boolean;
  /** Position against the usual range; `unknown` also covers "no range". */
  status: FigureStatus;
  /** True while the range's evidence is not better than an assumption: the band is drawn as "assumed range" and no position word is shown. */
  assumed: boolean;
  /** Absent for an assumed range: the word would claim more than the range supports. */
  positionShort?: string;
  /** Accessible name of the track. */
  label: string;
  track?: TrackGeometry;
  footer: string;
  /** Why there is no figure, naming the ingredients. */
  missing?: string;
  /** Try a Swap: "Was 18.3 % -> now 19.7 % (+1.4 points)". */
  change?: string;
  /** Try a Swap: the shown difference alone ("+1.4"), absent when unknown or unchanged. */
  deltaShort?: string;
  /** Try a Swap: where the saved value sits on the track, in percent. */
  wasLeft?: number;
}

/** One figure of the compact bar that keeps the numbers in view while lines are edited. */
export interface CompactItem {
  name: string;
  value: string;
  positionShort?: string;
  deltaShort?: string;
}

export interface BalanceVM {
  title: string;
  figures: FigureVM[];
  /** Said below the figures instead of a figure that no line has a value for ("Acid is not known ..."). */
  figuresNote?: string;
  /** No line has an amount yet: the panel is this one line and nothing else. */
  empty?: string;
  volume?: string;
  more: { label: string; value: string; missing?: string }[];
  notes: string[];
  /** Lines whose volume is not in the figures, one text each; empty when every line is counted. */
  notCounted: string[];
  /** The line about unverified ranges, present while any shown range is. */
  unverified?: string;
  /** Texts of the Details disclosure. */
  details: string[];
  /** The balance could not be computed at all. */
  failure?: string;
  /** Try a Swap: the volume before the swap, when it changed ("was 122 ml"). */
  volumeWas?: string;
}

const FIGURES: { key: RangeFigure; unit: string; decimals: number; property: string }[] = [
  { key: 'abv', unit: '%', decimals: 1, property: 'ABV' },
  { key: 'sugar', unit: 'g/100 ml', decimals: 1, property: 'sugar' },
  { key: 'acid', unit: '%', decimals: 2, property: 'acid' },
];

/** Position words need a range whose evidence is better than an assumption (docs/balance.md#how-precise-a-range-is-shown). */
export function rangeIsAssumed(evidence: RangeCheck['evidence']): boolean {
  return evidence === undefined || evidence === 'assumption' || evidence === 'unstated';
}

const lower = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function names(ids: readonly string[], nameOf: (id: string) => string | undefined): string {
  return listNames(ids.map((id) => nameOf(id) ?? id));
}

function figureVM(
  spec: (typeof FIGURES)[number],
  check: RangeCheck | undefined,
  figure: Figure | undefined,
  hasTemplate: boolean,
  nameOf: (id: string) => string | undefined,
  change?: FigureChange,
): FigureVM {
  const name = strings.balance.figures[spec.key];
  const known = figure?.known === true;
  const value = figure?.known ? figure.value : undefined;
  const range = check?.range;
  const footerNone = hasTemplate ? strings.balance.noRangeTemplate : strings.balance.noRangeDrink;
  const lo = range ? fixed(range.min, spec.decimals) : '';
  const hi = range ? fixed(range.max, spec.decimals) : '';
  const status: FigureStatus =
    known && check && check.status !== 'unknown' ? check.status : 'unknown';
  const valueText =
    value !== undefined ? `${fixed(value, spec.decimals)} ${spec.unit}` : strings.balance.noFigure;
  const assumed = rangeIsAssumed(check?.evidence);
  let label = `${name}: ${strings.balance.noFigure}`;
  if (value !== undefined && range && assumed) {
    label = strings.balance.trackAssumed(name, fixed(value, spec.decimals), spec.unit, lo, hi);
  } else if (value !== undefined && range && status !== 'unknown') {
    label = strings.balance.trackLabel(
      name,
      fixed(value, spec.decimals),
      spec.unit,
      lo,
      hi,
      lower(strings.balance.positionFull[status]),
    );
  } else if (value !== undefined) label = `${name} ${valueText}. ${footerNone}`;
  else if (range) label = strings.balance.trackNoValue(name, lo, hi, spec.unit, assumed);
  const vm: FigureVM = {
    key: spec.key,
    name,
    unit: spec.unit,
    valueText,
    known,
    status,
    assumed: range !== undefined && assumed,
    label,
    footer: range
      ? (assumed ? strings.balance.footerAssumed : strings.balance.footer)(lo, hi, spec.unit)
      : footerNone,
  };
  if (status !== 'unknown' && !assumed) vm.positionShort = strings.balance.position[status];
  if (range) vm.track = trackGeometry(range, value);
  if (change) {
    const text = (v: number | undefined): string =>
      v === undefined ? strings.balance.noFigure : `${fixed(v, spec.decimals)} ${spec.unit}`;
    const unitWord = spec.unit === '%' ? swapStrings.points : spec.unit;
    const delta =
      change.delta === undefined
        ? undefined
        : change.delta === 0
          ? swapStrings.noChange
          : `${signed(change.delta, spec.decimals)} ${unitWord}`;
    vm.change = swapStrings.figureChange(text(change.before), text(change.after), delta);
    if (change.delta !== undefined && change.delta !== 0) {
      vm.deltaShort = signed(change.delta, spec.decimals);
    }
    if (range && change.before !== undefined) {
      vm.wasLeft = trackGeometry(range, change.before).markLeft;
    }
  }
  if (figure && !figure.known) {
    vm.missing = figure.missingIds.length
      ? strings.balance.noFigureNamed(names(figure.missingIds, nameOf), spec.property)
      : `${strings.balance.noFigure}: ${strings.balance.noFigureReason(figure.reason)}`;
  }
  return vm;
}

/** No line has an amount: no volume, nothing left out, no sugar from a solid. */
function isEmpty(value: BalanceFigures): boolean {
  const sugar = value.before.sugarG;
  return (
    value.measuredIds.length === 0 &&
    value.excluded.length === 0 &&
    sugar.known &&
    sugar.value === 0
  );
}

/** Why sugar to acid has no figure, naming for each value only the lines that lack it. */
function ratioMissing(value: BalanceFigures, nameOf: (id: string) => string | undefined): string {
  const lacking: string[] = [];
  for (const [total, property] of [
    [value.before.sugarG, 'sugar'],
    [value.before.acidG, 'acid'],
  ] as const) {
    if (total.known) continue;
    lacking.push(
      total.missingIds.length
        ? strings.balance.lacks(names(total.missingIds, nameOf), property)
        : strings.balance.noFigureReason(total.reason),
    );
  }
  return `${strings.balance.noFigure}: ${lacking.join('; ')}`;
}

export function balanceVM(
  result: BalanceResult,
  method: string | undefined,
  template: Template | undefined,
  nameOf: (id: string) => string | undefined,
  describeExcluded: (entry: Excluded) => string = (e) => nameOf(e.ingredientId) ?? e.ingredientId,
  delta?: SwapDelta,
): BalanceVM {
  const gerund = method
    ? (strings.balance.gerunds as Record<string, string | undefined>)[method]
    : undefined;
  const title = strings.balance.title(gerund);
  if (!result.ok) {
    return {
      title,
      figures: [],
      more: [],
      notes: [],
      notCounted: [],
      details: [],
      failure: strings.balance.failure(result.errors[0]?.message ?? ''),
    };
  }
  const value: BalanceFigures = result.value;
  // A swap or a version diff from a drink that had figures keeps the panel, so the change shows.
  const had = (key: RangeFigure) => delta?.figures[key].before !== undefined;
  if (isEmpty(value) && !FIGURES.some((spec) => had(spec.key))) {
    return {
      title,
      figures: [],
      more: [],
      notes: [],
      notCounted: [],
      details: [],
      empty: strings.balance.empty,
    };
  }
  const after = value.after;
  const checks = template ? checkRange(template, after) : [];
  const acidHidden = noLineHas(value, value.before.acidG) && !had('acid');
  const figures = FIGURES.filter((spec) => !(acidHidden && spec.key === 'acid')).map((spec) => {
    const figure =
      after?.[{ abv: 'abvPct', sugar: 'sugarPer100Ml', acid: 'acidPct' }[spec.key] as 'abvPct'];
    const vm = figureVM(
      spec,
      checks.find((c) => c.figure === spec.key),
      figure,
      template !== undefined,
      nameOf,
      delta?.figures[spec.key],
    );
    if (!after) vm.missing = strings.balance.noFigureDilution;
    return vm;
  });

  const notes: string[] = [];
  if (value.estimatedIds.length)
    notes.push(strings.balance.estimatedNote(names(value.estimatedIds, nameOf)));
  const notCounted = value.excluded.map(describeExcluded);

  const more: BalanceVM['more'] = [];
  const before = value.before.abvPct;
  more.push({
    label: strings.balance.abvBefore,
    value: before.known ? `${fixed(before.value, 1)} %` : strings.balance.noFigure,
    missing: before.known
      ? undefined
      : strings.balance.noFigureNamed(names(before.missingIds, nameOf), 'ABV'),
  });
  const ratio = value.sugarAcidRatio;
  // With no acid value on any line, acid is said once, below the figures.
  if (!acidHidden) {
    more.push({
      label: strings.balance.sugarAcidRatio,
      value: !ratio.known
        ? strings.balance.noFigure
        : ratio.value === null
          ? strings.balance.ratioUndefined
          : `${fixed(ratio.value, 1)} ${strings.balance.ratioUnit}`,
      missing: ratio.known ? undefined : ratioMissing(value, nameOf),
    });
  }
  const uk = value.ukUnits;
  more.push({
    label: strings.balance.ukUnits,
    value: uk.known
      ? `${fixed(uk.value, 1)} ${strings.balance.ukUnitsUnit}`
      : strings.balance.noFigure,
    missing: uk.known
      ? undefined
      : strings.balance.noFigureNamed(names(uk.missingIds, nameOf), 'ABV'),
  });

  const details: string[] = [...strings.balance.how];
  if (value.dilution?.method) {
    const basis =
      value.dilution.evidence === 'override'
        ? strings.balance.dilutionBasis.override
        : strings.balance.evidence[value.dilution.evidence];
    details.push(
      strings.balance.dilution(
        value.dilution.method,
        Math.round(value.dilution.fraction * 100),
        basis,
      ),
    );
  }
  const shownRange = checks.find((c) => c.range);
  let unverified: string | undefined;
  if (shownRange) {
    const evidence = shownRange.evidence ?? 'unstated';
    details.push(
      strings.balance.basisLine(strings.balance.evidence[evidence], shownRange.sourceName),
    );
    if (evidence !== 'verified') unverified = strings.balance.unverified;
  }
  return {
    title,
    figures,
    ...(acidHidden && { figuresNote: strings.balance.acidNotKnown }),
    volume: after ? strings.balance.volume(after.volumeMl) : undefined,
    volumeWas:
      delta?.volume.before !== undefined &&
      delta.volume.after !== undefined &&
      Math.round(delta.volume.before) !== Math.round(delta.volume.after)
        ? swapStrings.volumeWas(delta.volume.before)
        : undefined,
    more,
    notes,
    notCounted,
    unverified,
    details,
  };
}
