// What Home offers first under Sync (issue 97). An app makes a space on this device only on its
// first use ("Home"); a second phone gets the same data only when that space is connected to a
// storage. A new space starts empty, so while no space has a storage the filled button connects
// the device's own space, and Create a space comes second.
import { isDeviceOnly } from '@nexumia-de/hospes';

/** The space on this device only that Home offers to connect; undefined when one has a storage. */
export function spaceToConnect<T extends { storage: { type: string } }>(
  spaces: readonly T[],
): T | undefined {
  if (spaces.some((space) => !isDeviceOnly(space))) return undefined;
  return spaces.find((space) => isDeviceOnly(space));
}
