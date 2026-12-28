// The words of a hand-over every app says alike: Undo's sentence against the list as it is, exact
// in English and German (moved from Culina), and the summary of the lines. What this does not
// prove: that a screen shows them (the apps' browser checks) or that the outcomes come from a real
// write; the lines are made up as the write returns them. Culina's test/hand-over-words.test.ts
// holds the rest of the summary's sentences.
import { describe, expect, it } from 'vitest';
import {
  handOverSummary,
  handOverTexts,
  undoSaid,
  writtenNames,
  type HandOverLine,
  type UndoOutcome,
} from '../src/index';

const { en, de } = handOverTexts;

const line = (
  name: string,
  outcome: HandOverLine['outcome'],
  extra: Partial<HandOverLine> = {},
): HandOverLine => ({
  name,
  outcome,
  ...(outcome === 'empty' ? {} : { id: `u-${name}` }),
  ...extra,
});

const outcome = (over: Partial<UndoOutcome>): UndoOutcome => ({
  undone: [],
  kept: [],
  restored: [],
  gone: [],
  bought: [],
  ...over,
});

describe('the summary', () => {
  it('counts what was put, what joined an entry and what was there', () => {
    expect(handOverSummary([line('Gin', 'added')], en)).toBe('Put 1 on the shopping list.');
    expect(handOverSummary([line('Gin', 'added'), line('Campari', 'joined')], en)).toBe(
      'Put 2 on the shopping list, 1 of them added to an entry already there.',
    );
    expect(handOverSummary([line('Gin', 'already')], en)).toBe(
      'Gin: on the shopping list already.',
    );
    expect(handOverSummary([line('Gin', 'already')], de)).toBe('Gin: schon auf der Einkaufsliste.');
    expect(handOverSummary([line('Gin', 'joined')], de)).toBe(
      '1 auf die Einkaufsliste gesetzt, zu einem schon vorhandenen Eintrag hinzugefügt.',
    );
  });
});

describe('Undo', () => {
  const lines = [line('Butter', 'added'), line('Salt', 'joined'), line('Eggs', 'already')];
  const names = writtenNames(lines);
  it('the names are those of the entries written: an already line is never among them', () => {
    expect([...names]).toEqual([
      ['u-Butter', 'Butter'],
      ['u-Salt', 'Salt'],
    ]);
    // The same entry as an already line of this hand-over and as a written line of another dish
    // is named by the written line only.
    const shared = [line('Sahne', 'added', { id: 'u-x' }), line('Cream', 'already', { id: 'u-x' })];
    expect(writtenNames(shared).get('u-x')).toBe('Sahne');
    expect(writtenNames([line('Eggs', 'already')]).size).toBe(0);
  });
  it('an added entry is taken off the list', () => {
    const done = outcome({ undone: ['u-Butter'] });
    expect(undoSaid(names, done, en)).toBe('Taken off the list: Butter.');
    expect(undoSaid(names, done, de)).toBe('Von der Liste genommen: Butter.');
  });
  it('a joined entry stays, back as it was before the hand-over', () => {
    const done = outcome({ undone: ['u-Butter', 'u-Salt'], restored: ['u-Salt'] });
    expect(undoSaid(names, done, en)).toBe('Taken off the list: Butter. Back as before: Salt.');
    expect(undoSaid(names, done, de)).toBe(
      'Von der Liste genommen: Butter. Wieder wie vorher: Salt.',
    );
  });
  it('an entry ticked or changed since is left', () => {
    const done = outcome({ undone: ['u-Butter'], kept: ['u-Salt'] });
    expect(undoSaid(names, done, en)).toBe(
      'Taken off the list: Butter. Left on the list, ticked or changed since: Salt.',
    );
    expect(undoSaid(names, done, de)).toBe(
      'Von der Liste genommen: Butter. Auf der Liste gelassen, seither abgehakt oder geändert: Salt.',
    );
  });
  it('an entry removed in the shopping list since is said to be no longer on it', () => {
    const done = outcome({ undone: ['u-Butter'], kept: ['u-Salt'], gone: ['u-Salt'] });
    expect(undoSaid(names, done, en)).toBe(
      'Taken off the list: Butter. No longer on the list: Salt.',
    );
    expect(undoSaid(names, done, de)).toBe(
      'Von der Liste genommen: Butter. Nicht mehr auf der Liste: Salt.',
    );
  });
  it('nothing taken back: said first, then why', () => {
    const done = outcome({ kept: ['u-Butter', 'u-Salt'], gone: ['u-Salt'] });
    expect(undoSaid(names, done, en)).toBe(
      'Nothing was taken back. Left on the list, ticked or changed since: Butter. No longer on the list: Salt.',
    );
    expect(undoSaid(names, done, de)).toBe(
      'Es wurde nichts zurückgenommen. Auf der Liste gelassen, seither abgehakt oder geändert: Butter. Nicht mehr auf der Liste: Salt.',
    );
  });
});
