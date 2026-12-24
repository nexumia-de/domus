// Whether two amounts on the shopping list are the same (src/shared-list/amount-text.ts, issue
// 295), whichever language wrote them. What this does not prove: that an amount a person typed in
// words of their own is understood; it is compared as it is.
import { describe, expect, test } from 'vitest';
import { sameAmount, standsIn } from '../src/shared-list/amount-text';
import { listAmountText } from '../src/shared-list/lines';
import { stringsEn } from '../src/strings';

describe('sameAmount', () => {
  test('every unit and figure the hand-over writes is the same in English and German', () => {
    const units = Object.keys(stringsEn.units).filter((u) => u !== 'count-one');
    for (const unit of units)
      for (const value of [0.25, 1, 2.5, 7.46, 29.6, 1234.5]) {
        const amount = { value, unit } as Parameters<typeof listAmountText>[0];
        const texts = (['en', 'de'] as const).map((lang) => listAmountText(amount, lang));
        expect(sameAmount(texts[0] ?? '', texts[1] ?? ''), texts.join(' / ')).toBe(true);
        const more = listAmountText({ ...amount, value: value * 2 + 1 }, 'de');
        expect(sameAmount(texts[0] ?? '', more), `${texts[0]} / ${more}`).toBe(false);
      }
    for (const measure of ['tsp', 'tbsp', 'cup'] as const)
      for (const ml of [1.3, 5, 22, 400]) {
        const amount = { value: ml, unit: 'ml' } as const;
        const en = listAmountText(amount, 'en', measure);
        const de = listAmountText(amount, 'de', measure);
        expect(sameAmount(en, de), `${en} / ${de}`).toBe(true);
      }
  });
  test.each([
    ['3 tsp + 20 g', '3 TL + 20 g', true],
    ['1 pc', '1 Stück', true],
    ['3 tsp', '3 EL', false],
    ['1 kg', '1000 g', false],
    ['2 packs', '2 packs', true],
    ['2 packs', '2 Packungen', false],
    ['1.500 g', '1.5 g', false],
    ['', '1 g', false],
    ['', '', true],
  ])('"%s" and "%s": %s', (a, b, same) => {
    expect(sameAmount(a, b)).toBe(same);
    expect(sameAmount(b, a)).toBe(same);
  });
});

test('standsIn: every part, whole parts only, in either language', () => {
  expect(standsIn('300 g', '200 g + 300 g')).toBe(true);
  expect(standsIn('3 pcs', '1 kg + 3 Stück')).toBe(true);
  expect(standsIn('3 tsp + 20 g', '3 TL + 20 g + 5 TL')).toBe(true);
  expect(standsIn('3 tsp + 20 g', '3 tsp')).toBe(false);
  expect(standsIn('30 g', '300 g')).toBe(false);
  expect(standsIn('300 g', '')).toBe(false);
});
