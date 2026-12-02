// A device that kept personal records (ratings) in a space on this device only and then joined a
// household: offers to move them into the household space under the person the device is there,
// and does it. See docs/persons.md.
import { isDeviceOnly } from './device';
import { countPersonalRecords, movePersonalRecords, type MoveResult } from './person-records';
import { devicePerson, type Person } from './persons';
import type { Store } from './store';

export interface MoveOffer {
  /** The space on this device only that holds the records. */
  spaceId: string;
  spaceName?: string;
  /** The person this device is in that space. */
  person: Person;
  /** Live personal records of that person. */
  count: number;
}

/**
 * The spaces on this device only whose device person has personal records, to move into `toSpaceId`.
 * None when `toSpaceId` is itself on this device only or unknown.
 */
export async function movableRecords(store: Store, toSpaceId: string): Promise<MoveOffer[]> {
  const target = await store.getSpace(toSpaceId);
  if (!target || isDeviceOnly(target)) return [];
  const offers: MoveOffer[] = [];
  for (const space of await store.listSpaces()) {
    if (space.id === toSpaceId || !isDeviceOnly(space)) continue;
    const person = await devicePerson(store, space.id);
    if (!person) continue;
    const count = await countPersonalRecords(store, { spaceId: space.id, personId: person.id });
    if (count > 0) {
      offers.push({
        spaceId: space.id,
        ...(space.name === undefined ? {} : { spaceName: space.name }),
        person,
        count,
      });
    }
  }
  return offers;
}

/**
 * Moves the device person's personal records of the space on this device only to the person this
 * device is in `toSpaceId`.
 * @returns undefined when this device is no person in one of the two spaces.
 */
export async function moveDeviceRecords(
  store: Store,
  fromSpaceId: string,
  toSpaceId: string,
  now: () => string,
): Promise<MoveResult | undefined> {
  const [from, to] = await Promise.all([
    devicePerson(store, fromSpaceId),
    devicePerson(store, toSpaceId),
  ]);
  if (!from || !to) return undefined;
  return movePersonalRecords(
    store,
    { spaceId: fromSpaceId, personId: from.id },
    { spaceId: toSpaceId, personId: to.id },
    now,
  );
}
