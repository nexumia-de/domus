// What a dish's page remembers of a line it handed over (src/shared-list/handed.ts, issue 246):
// which lines count as on the list as needed now, and which are not ticked again; an entry shared
// with another dish and one written in the other language (issue 295).
import { describe, expect, it } from 'vitest';
import { answered, handedLine, heldAsNeeded } from '../src/shared-list/handed';

describe('a line handed over', () => {
  it('put on the list is there with the amount asked for', () => {
    for (const outcome of ['added', 'joined'] as const) {
      const line = handedLine({ outcome }, ' 300 g ');
      expect(line).toEqual({ held: '300 g', asked: '300 g' });
      expect(heldAsNeeded(line, '300 g')).toBe(true);
      expect(heldAsNeeded(line, '450 g')).toBe(false);
      expect(answered(line, '450 g')).toBe(false);
    }
  });

  it('there already with another amount does not count, and is not asked for again', () => {
    const line = handedLine({ outcome: 'already', listed: '450 g' }, '300 g');
    expect(heldAsNeeded(line, '300 g')).toBe(false);
    expect(answered(line, '300 g')).toBe(true);
    // At the portions the list was written for it counts; at others it is asked for.
    expect(heldAsNeeded(line, '450 g')).toBe(true);
    expect(answered(line, '600 g')).toBe(false);
  });

  it('there already without an amount does not count for a line that has one', () => {
    const line = handedLine({ outcome: 'already' }, '300 g');
    expect(heldAsNeeded(line, '300 g')).toBe(false);
    expect(answered(line, '300 g')).toBe(true);
  });

  it('there already with the same amount counts', () => {
    const line = handedLine({ outcome: 'already', listed: '300 g' }, '300 g');
    expect(heldAsNeeded(line, '300 g')).toBe(true);
  });

  it('without an amount of its own counts whatever the list has', () => {
    const line = handedLine({ outcome: 'already', listed: '1 kg' }, undefined);
    expect(heldAsNeeded(line, '')).toBe(true);
  });

  it('of an entry several dishes share, this dish’s part counts and no other', () => {
    const shared = { outcome: 'already', listed: '300 g + 450 g', handed: '450 g' } as const;
    expect(heldAsNeeded(handedLine(shared, '450 g'), '450 g')).toBe(true);
    // At the portions that need 300 g: that part is the other dish's.
    const less = handedLine(shared, '300 g');
    expect(heldAsNeeded(less, '300 g')).toBe(false);
    expect(answered(less, '300 g')).toBe(true);
    expect(heldAsNeeded(less, '450 g')).toBe(true);
  });

  it('a shared entry edited since counts by what is on the list', () => {
    const line = (listed: string) =>
      handedLine({ outcome: 'already', listed, handed: '450 g' }, '450 g');
    expect(heldAsNeeded(line('300 g'), '450 g')).toBe(false);
    expect(heldAsNeeded(line('750 g'), '450 g')).toBe(false);
    expect(heldAsNeeded(line('300 g'), '300 g')).toBe(true);
    // Written before the list kept whose amount is whose: not known, so not claimed.
    const old = handedLine({ outcome: 'already', listed: '300 g + 450 g' }, '450 g');
    expect(heldAsNeeded(old, '450 g')).toBe(false);
  });

  it('counts whichever language the list was written in', () => {
    const line = handedLine({ outcome: 'already', listed: '3 Stück', handed: '3 Stück' }, '3 pcs');
    expect(heldAsNeeded(line, '3 pcs')).toBe(true);
    expect(heldAsNeeded(line, '4 pcs')).toBe(false);
    expect(answered(handedLine({ outcome: 'already', listed: '2 EL' }, '1 tbsp'), '1 EL')).toBe(
      true,
    );
  });

  it('never handed over is neither', () => {
    expect(heldAsNeeded(undefined, '')).toBe(false);
    expect(answered(undefined, '')).toBe(false);
  });
});
