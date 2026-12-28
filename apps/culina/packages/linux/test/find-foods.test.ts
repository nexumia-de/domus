// The search of Stock and of "Set up your staples" through the session, on the shipped catalogue:
// the food itself first, by any name, and a thing in stock is never left out for its group. Not
// proved here: that the pages ask it (scripts/interact.mjs does, for Stock).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, test } from 'vitest';
import { displayName } from '@culina/app/core';
import { createMemoryStore } from '@nexumia-de/hospes';
import { shippedContent } from '@culina/app/make-classics.mjs';
import { createSession, type Session, type SessionOptions } from '../src/session';

const catalogue = JSON.parse(
  readFileSync(fileURLToPath(import.meta.resolve('@culina/app/catalogue.json')), 'utf8'),
) as unknown;
const SALT = 'fdc-173468';
const MILK = 'fdc-group-milk';

const open: Session[] = [];
afterEach(() => {
  for (const session of open.splice(0)) session.stop();
});

async function make(lang: 'en' | 'de') {
  const session = createSession({
    store: createMemoryStore(),
    content: shippedContent(),
    catalogue,
    lang,
    today: () => '2026-12-24',
    now: () => '2026-12-24T09:00:00.000Z',
    newId: () => 'u-1',
    prefs: { get: () => null, set: () => true },
    names: { home: 'Home', unnamed: 'Unnamed' },
    adapter: (() => {
      throw new Error('no storage in this test');
    }) as unknown as SessionOptions['adapter'],
    setTimer: () => 0,
    clearTimer: () => undefined,
  });
  open.push(session);
  expect(await session.open()).toBe(true);
  return session;
}

test('a search finds the food itself first, by any name; an empty one finds nothing', async () => {
  const session = await make('en');
  expect(session.find('  ')).toEqual([]);
  expect(session.find('salt')[0]).toEqual({ id: SALT, name: 'Salt' });
  expect(session.find('Salz')[0]).toEqual({ id: SALT, name: 'Salt', alias: 'Salz' });
  expect(session.find('qqqq')).toEqual([]);
});

test('a kind its group stands for is listed under it when it is in stock', async () => {
  const session = await make('de');
  const lookup = session.catalogue();
  const kind = [...lookup.values()].find(
    (record) => record.parentId === MILK && displayName(record, 'de') === 'Milch',
  )?.id;
  if (kind === undefined) throw new Error('the catalogue has no kind of milk named "Milch"');

  const plain = session.find('Milch');
  expect(plain[0]).toMatchObject({ id: MILK, name: 'Milch' });
  expect(plain.map((food) => food.id)).not.toContain(kind);

  // Salt does not match and is not added; the group is not listed twice.
  const kept = session.find('Milch', new Set([SALT, MILK, kind]));
  expect(kept.slice(0, 2).map((food) => food.id)).toEqual([MILK, kind]);
  expect(kept.length).toBe(plain.length + 1);
});
