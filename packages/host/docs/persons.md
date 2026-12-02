---
type: Specification
title: Persons of a space
description: Who is in a household and which person a device is - records of the collection space, the device's choice on the stored space, and what apps keep per person.
tags: [spaces, persons, ratings]
generated: { by: claude-code/2.1, at: 2026-11-27 }
sources:
  - id: records
    title: src/person-records.ts, src/person-move.ts and test/person-records.test.ts
    url: ../src/person-records.ts
  - id: code
    title: src/persons.ts and test/persons.test.ts
    url: ../src/persons.ts
  - id: decision
    title: 'Decision: ratings per person (Mixtura)'
    url: ../../../apps/mixtura/docs/decisions/ratings.md
---

# Persons of a space

A space knows no accounts. Apps that keep something personal (Mixtura's
ratings[^decision]) need to know who uses a device, so a space has
**persons**[^code]:

- A person is a record of the collection `space` with the key
  `person:<id>` and the value `{ name }`; the id is 12 random bytes as
  base64url. Every device that syncs `space` learns the persons with the
  space's name. A removed person is a tombstone like any record.
- Which person this device is lives in `personId` of the stored space:
  on the device, never synced. A device can be a different person in each
  space. A `personId` whose person is gone counts as none.
- Names are cleaned like a space's name (1 to 60 characters).
- In a space on this device only there is no question: an app makes one
  person (its word for "Me") with the first personal record
  (`ensureDevicePerson`). Connecting a storage keeps that person.
- In a shared space the Household app asks on the space's screen: pick a
  person or add yourself. An app does not make persons in a shared space.

## Rename, remove, merge

- **Rename** (`renamePerson`) keeps the id, so nothing keyed by it changes;
  a person that is not in the space is not renamed (it would bring back one
  that another device removed).
- **Personal records** are the records of the collections in
  `PERSONAL_COLLECTIONS` (now Mixtura's `ratings` and `tasting`) whose key starts with
  `<person id>/`[^records]. An app that keeps something personal adds its
  collection to the list, so the three actions below carry it.
- **Remove** (`removePerson`) writes tombstones for the person and for
  their personal records, in this space. A device that was that person
  forgets it. The count of records is told first on the screen.
- **Merge** (`mergePersons(from, into)`): the records under `from` move to
  `into` (the key's first part changes), then `from` is removed. Where
  `into` already has a record under the same key, **`into`'s stays** and the
  one of `from` is dropped (the kept person's own answer wins; the screen
  says so before). A device that was `from` becomes `into`.
- **Joining a household** (`movableRecords`, `moveDeviceRecords`): a space
  on this device only whose device person has personal records is offered
  on the page of a shared space, which says where they would go: under the
  person this device is there (the button waits until that is chosen). The
  move uses the same rule as merging: the household person's own record
  stays on a clash. Nothing moves without the press; declining leaves the
  records where they are.
- **Order of writes**: the records are written under the target first, the
  source is tombstoned second, and only the ones whose stamp is still the
  one that was copied (a rating changed in between stays for the next
  press). A failure in between leaves a copy in both places, never none.
- **Sync**: persons travel with `space`; personal records travel with the
  collection of the app that keeps them. Household syncs `space` only, so
  after a merge or removal the app's records follow when that app next
  syncs its collection.
- **Moved records are written anew**: their stamp is the time of the
  merge or move, so a tasting note shows that time, not when it was first
  written.

## Limits

- No access rights: anyone with the invite can rename any person or
  write records under another person's id.
- A record another device writes under a person's id after this device
  removed or merged that person stays in the collection as an orphan: no
  person owns it. Not pinned ([orderings](sync-orderings.md#persons)).
- Not tested on a real device or against a real storage: the tests use the
  memory store.
