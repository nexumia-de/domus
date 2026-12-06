import { expect, test } from 'vitest';
import { beginPage, pageHead, type PageHead } from '../src/shell/page-head';

const said = (): { heads: PageHead[]; take: (head: PageHead) => void } => {
  const heads: PageHead[] = [];
  return { heads, take: (head) => heads.push(head) };
};

test('the head a screen sets goes to the page being drawn', () => {
  const page = said();
  beginPage(page.take);
  pageHead({ title: 'Cook' });
  expect(page.heads).toEqual([{ title: 'Cook' }]);
});

test('a screen changes its head later, such as a dish name once the catalogue is read', () => {
  const page = said();
  beginPage(page.take);
  const change = pageHead({ title: 'burger-plate' });
  change({ title: 'Burger plate', subtitle: 'Burger' });
  expect(page.heads.map((head) => head.title)).toEqual(['burger-plate', 'Burger plate']);
});

test('a screen that was left cannot change the head of the next page (the control: the new page can)', () => {
  const first = said();
  beginPage(first.take);
  const late = pageHead({ title: 'First' });
  // The same function takes the next page too, as the shell's does: only the page differs.
  beginPage(first.take);
  const second = pageHead({ title: 'Second' });
  late({ title: 'First, late' });
  second({ title: 'Second, changed' });
  expect(first.heads.map((head) => head.title)).toEqual(['First', 'Second', 'Second, changed']);
});
