---
type: Decision Record
title: '"Without shopping": how a frame is found and shown'
description: Decided by an agent on 2026-11-30 by best practice, the owner having delegated such decisions that day. Under the filter choice "Without shopping" a frame is asked with every filling of its slots, the one the cook chose first; where only another filling is covered by the staples, the frame gets that filling as if the cook had chosen it on its page (kept while the app is open, never stored). The staples are the stock items marked as always there; the line about missing staples is shown while none is set up.
tags: [decision, filter, staples, frames, finder]
generated: { by: claude-code, at: 2026-11-30 }
sources:
  - '[^issue]: issue 69 of nexumia-de/domus, "Culina: without shopping – dishes from the staples alone", written on 2026-11-28'
  - '[^directive]: the owner on 2026-11-30, through the sprint brief: decide by best practice and do not wait for the owner'
---

# "Without shopping": how a frame is found and shown

**Status: decided by an agent on 2026-11-30, for the owner to overrule.**
The owner decided that the choice exists
([frameworks](frameworks.md), point 4) and what it asks[^issue]; three
points the issue left open were decided while building it, by best
practice.[^directive]

## Decision

1. **A frame is asked with every filling.** The issue says "with a
   frame, the filling that uses only staples is the one shown". The
   finder is asked for the frame as the cook chose it; if that asks for
   more than the staples, it is asked for every other combination of the
   alternatives of its slots, and the first one covered counts, the one
   with the fewest slots changed first, then the order of the file.
2. **The filling found becomes the cook's choice.** The frame gets that
   filling as if it had been chosen on its page (`chooseFilling`): the
   row, the frame's page, cooking, Keep and the hand-over to the
   shopping list all show the dish that needs no shopping. It is kept
   while the app is open and never stored, like every choice of a
   filling. A filling the cook chose that the staples do not cover is
   replaced the next time the list is drawn under "Without shopping".
3. **The quiet line is shown while no staple is set up**, under the
   ticks, whether the choice is ticked or not, with the way to "Your
   staples" as a button of 44 px (a link inside a sentence is too small
   to touch).

## Why

- A frame is judged everywhere by the filling the cook chose
  ([behaviour](../behaviour.md#one-filter-over-every-dish)). Judging it
  under this one choice by a filling the page does not show would break
  that; making the filling the choice keeps the one rule.
- The alternative, leaving a frame out once the cook chose another
  filling, hides a dish the staples allow, which is the opposite of what
  the choice is for.
- Nothing is stored, so nothing can go wrong for good: a reload shows
  every frame as shipped.

## How to reverse

Leave out `applyFillings` in `withoutShoppingNow`
(`packages/app/src/dishes/without-shopping.ts`) and pass no frames to
`withoutShoppingOf`: a frame is then judged as chosen and nothing is
chosen for the cook. For point 3, draw the line only while
`filter.noShopping` is set (`src/screens/dish-filter.ts`).

## Not decided here

The native Linux app offers the choice since 2026-12-06 (issue
[84](https://github.com/nexumia-de/domus/issues/84)) with the same three
points, and sets the staples up itself since 2026-12-23
([its pages](../native-linux.md#your-staples), issue
[143](https://github.com/nexumia-de/domus/issues/143)).
