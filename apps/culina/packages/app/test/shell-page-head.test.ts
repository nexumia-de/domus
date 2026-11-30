// The head a screen names for the header (src/shell/page-head.ts): who is told, and when two heads
// are the same header. No DOM here: the header itself, its back arrow and the focus are checked in
// the browser (e2e/navigation.mjs, e2e/dish-browse.mjs, e2e/smoke.mjs).
import { afterEach, expect, test } from 'vitest';
import { onPageHead, pageHead, sameHead, type PageHead } from '../src/shell/page-head';

afterEach(() => onPageHead(undefined));

test('a head named by a screen reaches the listener with the part that named it', () => {
  const seen: [object, PageHead][] = [];
  onPageHead((from, head) => seen.push([from, head]));
  const screen = {};
  const head = { title: 'Stock', back: { label: 'Back to Cook', href: '#/cook' } };
  pageHead(screen, head);
  expect(seen).toEqual([[screen, head]]);
  expect(seen[0]?.[0]).toBe(screen);
});

test('without a listener naming a head does nothing; the last listener set is the one told', () => {
  expect(() => pageHead({}, { title: 'Cook' })).not.toThrow();
  const first: string[] = [];
  const second: string[] = [];
  onPageHead((_, head) => first.push(head.title));
  onPageHead((_, head) => second.push(head.title));
  pageHead({}, { title: 'Ratios' });
  expect(first).toEqual([]);
  expect(second).toEqual(['Ratios']);
});

test('the same header: title, way back and the very same actions', () => {
  const star = {} as Node;
  const back = { label: 'Back to the list', href: '#/cook' };
  const head: PageHead = { title: 'Pan sauce', back, actions: [star] };
  expect(sameHead(head, { title: 'Pan sauce', back: { ...back }, actions: [star] })).toBe(true);
  // `history` and `narrow` left out are the same as false.
  expect(
    sameHead(
      { title: 'Cook', back },
      { title: 'Cook', back: { ...back, history: false, narrow: false } },
    ),
  ).toBe(true);
  expect(sameHead({ title: 'Cook' }, { title: 'Cook', actions: [] })).toBe(true);
});

test('another header: any of title, back, its kind, or an action drawn anew', () => {
  const star = {} as Node;
  const back = { label: 'Back to the list', href: '#/cook' };
  const head: PageHead = { title: 'Pan sauce', back, actions: [star] };
  expect(sameHead(head, { ...head, title: 'Pan sauce (variation)' })).toBe(false);
  expect(sameHead(head, { title: head.title, actions: [star] })).toBe(false);
  expect(sameHead(head, { ...head, back: { ...back, href: '#/dishes' } })).toBe(false);
  expect(sameHead(head, { ...head, back: { ...back, label: 'Back to Cook' } })).toBe(false);
  expect(sameHead(head, { ...head, back: { ...back, history: true } })).toBe(false);
  expect(sameHead(head, { ...head, back: { ...back, narrow: true } })).toBe(false);
  // A screen drawn again has a new star: the header takes it, the old one acts on nothing shown.
  expect(sameHead(head, { ...head, actions: [{} as Node] })).toBe(false);
  expect(sameHead(head, { ...head, actions: [] })).toBe(false);
});
