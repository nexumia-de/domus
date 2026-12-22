// Removing, merging and moving persons with the records kept under their ids (docs/persons.md).
import { expect, test } from 'vitest';
import { createMemoryStore } from '../src/memory-store';
import { localChange } from '../src/cycle';
import { movableRecords, moveDeviceRecords } from '../src/person-move';
import { countPersonalRecords } from '../src/person-records';
import {
  addPerson,
  devicePerson,
  mergePersons,
  readPersons,
  removePerson,
  renamePerson,
  setDevicePerson,
} from '../src/persons';
import type { Store } from '../src/store';

let tick = 0;
const now = (): string => new Date(Date.UTC(2026, 11, 2, 12, 0, tick++)).toISOString();
const random = (n: number): Uint8Array => Uint8Array.from({ length: n }, (_, i) => i + 7 * tick++);

async function setup() {
  const store = createMemoryStore();
  await store.putSpace({ id: 's', secret: 'x', storage: { type: 'github', address: 'o/r' } });
  await store.putSpace({
    id: 'd',
    secret: 'y',
    name: 'Mine',
    storage: { type: 'device', address: '' },
  });
  return store;
}

const rate = (store: Store, spaceId: string, entries: Record<string, string>) =>
  localChange(store, spaceId, 'ratings', now, () => ({
    put: Object.entries(entries).map(([key, rating]) => ({ key, value: { rating } })),
  }));

async function live(store: Store, spaceId: string): Promise<Record<string, unknown>> {
  const { records } = await store.readCollection(spaceId, 'ratings');
  return Object.fromEntries(
    records.filter((r) => !r.deleted).map((r) => [r.key, (r.value as { rating: string }).rating]),
  );
}

test('renaming a person that is not in the space changes nothing', async () => {
  const store = await setup();
  expect(await renamePerson('s', 'ghost', 'Ann', { store, now })).toBe(false);
  expect(await readPersons(store, 's')).toEqual([]);
});

test('removing a person removes their records and the device forgets them', async () => {
  const store = await setup();
  const anna = await addPerson('s', 'Anna', { store, now, random });
  const ben = await addPerson('s', 'Ben', { store, now, random }, false);
  if (!anna || !ben) throw new Error('persons expected');
  await rate(store, 's', {
    [`${anna.id}/a`]: 'good',
    [`${anna.id}/b`]: 'favourite',
    [`${ben.id}/a`]: 'not-for-me',
  });
  expect(await removePerson('s', anna.id, { store, now })).toBe(2);
  expect((await readPersons(store, 's')).map((p) => p.name)).toEqual(['Ben']);
  expect(await live(store, 's')).toEqual({ [`${ben.id}/a`]: 'not-for-me' });
  expect((await store.getSpace('s'))?.personId).toBeUndefined();
  expect(await removePerson('s', anna.id, { store, now })).toBeUndefined();
});

test('a person whose id is the start of another id keeps their records', async () => {
  const store = await setup();
  const a = await addPerson('s', 'A', { store, now, random }, false);
  if (!a) throw new Error('person expected');
  await rate(store, 's', { [`${a.id}/x`]: 'good', [`${a.id}x/y`]: 'good' });
  await removePerson('s', a.id, { store, now });
  expect(await live(store, 's')).toEqual({ [`${a.id}x/y`]: 'good' });
});

test('merging moves the records, the kept person wins a clash, the device follows', async () => {
  const store = await setup();
  const twice = await addPerson('s', 'Anna', { store, now, random });
  const anna = await addPerson('s', 'Anna B.', { store, now, random }, false);
  if (!twice || !anna) throw new Error('persons expected');
  await rate(store, 's', {
    [`${twice.id}/a`]: 'good',
    [`${twice.id}/b`]: 'favourite',
    [`${anna.id}/b`]: 'not-for-me',
  });
  expect(await mergePersons('s', twice.id, anna.id, { store, now })).toEqual({ moved: 1, kept: 1 });
  expect(await live(store, 's')).toEqual({
    [`${anna.id}/a`]: 'good',
    [`${anna.id}/b`]: 'not-for-me',
  });
  expect(await readPersons(store, 's')).toEqual([anna]);
  expect(await devicePerson(store, 's')).toEqual(anna);
});

test('merging a person into themselves or a stranger changes nothing', async () => {
  const store = await setup();
  const anna = await addPerson('s', 'Anna', { store, now, random });
  if (!anna) throw new Error('person expected');
  await rate(store, 's', { [`${anna.id}/a`]: 'good' });
  expect(await mergePersons('s', anna.id, anna.id, { store, now })).toBeUndefined();
  expect(await mergePersons('s', anna.id, 'ghost', { store, now })).toBeUndefined();
  expect(await mergePersons('s', 'ghost', anna.id, { store, now })).toBeUndefined();
  expect(await live(store, 's')).toEqual({ [`${anna.id}/a`]: 'good' });
  expect(await readPersons(store, 's')).toEqual([anna]);
});

test('a rating cleared before the merge does not come back', async () => {
  const store = await setup();
  const one = await addPerson('s', 'One', { store, now, random });
  const two = await addPerson('s', 'Two', { store, now, random }, false);
  if (!one || !two) throw new Error('persons expected');
  await rate(store, 's', { [`${one.id}/a`]: 'good', [`${two.id}/a`]: 'favourite' });
  await localChange(store, 's', 'ratings', now, () => ({ remove: [`${one.id}/a`] }));
  await mergePersons('s', one.id, two.id, { store, now });
  expect(await live(store, 's')).toEqual({ [`${two.id}/a`]: 'favourite' });
});

test('ratings made on this device only move into the household under the chosen person', async () => {
  const store = await setup();
  const me = await addPerson('d', 'Me', { store, now, random });
  const anna = await addPerson('s', 'Anna', { store, now, random });
  if (!me || !anna) throw new Error('persons expected');
  await rate(store, 'd', { [`${me.id}/a`]: 'good', [`${me.id}/b`]: 'favourite' });
  await rate(store, 's', { [`${anna.id}/b`]: 'not-for-me' });
  expect(await movableRecords(store, 's')).toEqual([
    { spaceId: 'd', spaceName: 'Mine', person: me, count: 2 },
  ]);
  expect(await moveDeviceRecords(store, 'd', 's', now)).toEqual({ moved: 1, kept: 1 });
  expect(await live(store, 's')).toEqual({
    [`${anna.id}/a`]: 'good',
    [`${anna.id}/b`]: 'not-for-me',
  });
  expect(await live(store, 'd')).toEqual({});
  expect(await movableRecords(store, 's')).toEqual([]);
});

test('nothing is offered into a space on this device only, or without a chosen person', async () => {
  const store = await setup();
  const me = await addPerson('d', 'Me', { store, now, random });
  if (!me) throw new Error('person expected');
  await rate(store, 'd', { [`${me.id}/a`]: 'good' });
  expect(await movableRecords(store, 'd')).toEqual([]);
  expect(await movableRecords(store, 'nope')).toEqual([]);
  expect(await moveDeviceRecords(store, 'd', 's', now)).toBeUndefined();
  expect(await live(store, 'd')).toEqual({ [`${me.id}/a`]: 'good' });
  await setDevicePerson(store, 'd', undefined);
  expect(await movableRecords(store, 's')).toEqual([]);
});

test('a record changed after the copy stays in the source for the next run', async () => {
  const store = await setup();
  const me = await addPerson('d', 'Me', { store, now, random });
  const anna = await addPerson('s', 'Anna', { store, now, random });
  if (!me || !anna) throw new Error('persons expected');
  await rate(store, 'd', { [`${me.id}/a`]: 'good' });
  const first = await moveDeviceRecords(store, 'd', 's', now);
  expect(first).toEqual({ moved: 1, kept: 0 });
  await rate(store, 'd', { [`${me.id}/a`]: 'favourite' });
  expect(await moveDeviceRecords(store, 'd', 's', now)).toEqual({ moved: 0, kept: 1 });
  expect(await live(store, 's')).toEqual({ [`${anna.id}/a`]: 'good' });
});

test('the household left in another tab during the move: the records stay on this device', async () => {
  const store = await setup();
  const me = await addPerson('d', 'Me', { store, now, random });
  const anna = await addPerson('s', 'Anna', { store, now, random });
  if (!me || !anna) throw new Error('persons expected');
  await rate(store, 'd', { [`${me.id}/a`]: 'good' });
  // Another tab leaves the household just before the copy is written; the store drops the copy.
  const leaving: Store = {
    ...store,
    changeRecords: async (spaceId, name, fn) => {
      if (spaceId === 's') await store.removeSpace('s');
      return store.changeRecords(spaceId, name, fn);
    },
  };
  expect(await moveDeviceRecords(leaving, 'd', 's', now)).toEqual({ moved: 0, kept: 0 });
  expect(await live(store, 'd')).toEqual({ [`${me.id}/a`]: 'good' });
});

test('tasting notes follow a person like ratings', async () => {
  const store = await setup();
  const twice = await addPerson('s', 'Anna', { store, now, random });
  const anna = await addPerson('s', 'Anna B.', { store, now, random }, false);
  const ben = await addPerson('s', 'Ben', { store, now, random }, false);
  if (!twice || !anna || !ben) throw new Error('persons expected');
  await localChange(store, 's', 'tasting', now, () => ({
    put: [
      { key: `${twice.id}/v1`, value: { text: 'Too sweet' } },
      { key: `${ben.id}/v1`, value: { text: 'Fine' } },
    ],
  }));
  expect(await countPersonalRecords(store, { spaceId: 's', personId: twice.id })).toBe(1);
  expect(await mergePersons('s', twice.id, anna.id, { store, now })).toEqual({ moved: 1, kept: 0 });
  expect(await removePerson('s', ben.id, { store, now })).toBe(1);
  const { records } = await store.readCollection('s', 'tasting');
  expect(records.filter((r) => !r.deleted).map((r) => [r.key, r.value])).toEqual([
    [`${anna.id}/v1`, { text: 'Too sweet' }],
  ]);
});
