---
type: Specification
title: Preferred version and tasting notes
description: How the household marks the version of a drink it makes, how a version gets tasting notes with their author, where both are kept, what opens, moves and shows them, and what is tested.
tags: [versions, tasting, ratings, persons, spaces]
generated: { by: claude-code/2.1, at: 2026-12-24 }
sources:
  - id: decision
    title: 'Decision: ratings per person'
    url: decisions/ratings.md
  - id: code
    title: src/tasting/, components/preferred-card.ts, components/tasting-card.ts, screens/versions/marks.ts
    url: ../packages/app/src/tasting/source.ts
  - id: issue
    title: 'Issue 28 of nexumia-de/domus'
    url: https://github.com/nexumia-de/domus/issues/28
---

# Preferred version and tasting notes

Second half of the [ratings decision](decisions/ratings.md)[^decision]: a
version gets no rating; the household marks **one version of a drink** as
the one it makes, and each version can carry **tasting notes**[^issue].

## Storage

Versions are never written again after saving, so neither lives in the
spec records. Both are collections of the space Mixtura rates in
([ratings](ratings.md#storage): the first shared space, else the one on
this device)[^code]:

| Collection  | Key                     | Value        | Meaning                                                              |
| ----------- | ----------------------- | ------------ | -------------------------------------------------------------------- |
| `preferred` | lineage id              | `{ specId }` | The version the household makes. One per drink, shared. No person.   |
| `tasting`   | `<person id>/<spec id>` | `{ text }`   | A person's note on a version, 1 to 300 characters, one line of text. |

Clearing writes a tombstone. Foreign fields and malformed records are
skipped. The sync loop keeps both collections like `ratings`. Two
devices that set the mark for the same drink at once: the later write
wins. A mark whose version is gone (the drink was deleted, or another
space's mark) is ignored and the drink opens with its newest version;
deleting a drink leaves its records, so Undo brings them back with it.

## What it does

- **The drink opens with the preferred version** (`#/drinks/<id>`): its
  lines, balance, Try a Swap, batch, stock and share are those of that
  version. Tags say "Version n" and **Preferred**; when it is not the
  newest a line says "Version m is newer. Open the newest version"
  (the read-only page of that version, which has Edit). Until the mark
  is read the screen shows its loading state, not the newest version for
  a moment.
- **Edit is Restore on an older version.** Where the drink opens with a
  version that is not the newest, the bar offers **Restore** (as new
  version, the existing action) in place of Edit, because the editor
  works on the newest version. **Riff** and the variant riffs start from
  the version shown (`?v=<n>` in the riff address).
- **A new version does not take the mark.** Saving only adds a version.
- **Restoring moves it**: when the restored version is the preferred one,
  the new copy takes the mark in the same step (it is the same recipe);
  restoring any other version leaves it.
- **Where to set it**: the card **Our version** on the spec screen and on
  a version's page, offered when the drink has more than one version:
  "Make this the preferred version" / "Remove the mark". Without a mark
  the drink opens with the newest.
- **Tasting notes**: the card **Tasting notes** on the spec screen and on
  a version's page lists the notes of that version with their author and
  has a field for this person's own note (**Save note**, **Remove note**;
  text typed and not saved survives a redraw, and so do the focus and the
  caret). The history lists each
  version's notes under it and marks the preferred version; the
  comparison of two versions shows the notes of both.
- **Authors** are persons of the space ([persons](../../../packages/host/docs/persons.md)),
  as with ratings: in a space on this device only the first note makes the
  person "Me"; in a shared space the Household app must have chosen who
  uses the device, until then the card says so. A person that is gone shows as
  "Someone". The mark needs no person. Removing or merging a person in the
  Household app removes or moves their notes like their ratings
  ([ratings](ratings.md#person)).

## A redraw at a bad moment

Every change of the state draws the page anew, also one the person did not
cause: a sync, a read that ends late, the browser's word on storage. On a
slow device it met a note being written
([issue 286](https://github.com/nexumia-de/domus/issues/286)):

| The redraw comes                                    | Before                                                            | Now                                                                                                                           |
| --------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| while the note is typed                             | The field lost the focus; the words typed after it were lost      | Focus and caret are given back (`data-focus`, `shell/render.ts`)                                                              |
| between press and release of Save note              | The button was replaced: no click, nothing saved                  | The redraw waits for the click, on every screen (`pressHold` of the [frame](../../../packages/host/docs/frame.md), `main.ts`) |
| after Save note, before the saved note is read back | The field was empty; a second tap saved that and removed the note | The field keeps the text until the note is read back                                                                          |

## Not done

- The drinks list, its filters, "what can I make" and the balance filters
  still read the **newest** version, not the preferred one. Opening a drink
  shows the preferred version; the row it was opened from may show the
  newest version's figures. A later issue can move the list to the
  preferred version if the owner wants it.
- The native Linux app has neither (no ratings there either).
- Notes are not in the export file (like ratings and stock: they live in
  the space).
- Removing a note of another person; editing the note of a person who is not
  this device's.

## Tested

`test/tasting.test.ts` (records, cleaning, which version opens, mark set,
moved and cleared, move only from the restored version, notes with the
author in a device-only and a shared space, no write without a person),
`test/versions-vm.test.ts` (history rows), `e2e/tasting.mjs` at both
sizes (three versions, notes, the mark, the drink opening with it, Riff
from it, history and comparison, a new version, restore with and without
the mark, a reload; fails without the move on restore), `e2e/late-answer.mjs`
(the three rows above, with the late answer held by the test, the press with
the mouse and a touch). Not tested: a real slow phone with its on-screen
keyboard, two real devices writing at once, a screen reader.

[^decision]: [Decision: ratings per person](decisions/ratings.md)

[^code]: `src/tasting/source.ts` (records), `src/tasting/state.ts` (read and write), `components/preferred-card.ts`, `components/tasting-card.ts`, `screens/versions/marks.ts`

[^issue]: [Issue 28](https://github.com/nexumia-de/domus/issues/28)
