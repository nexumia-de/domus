---
type: Specification
title: Add stages
description: The table that says when an ingredient goes into a pan or pot (data/add-stages.json, 330 entries), written by an AI model, read once more by another agent and marked in the app as the app's judgement; its format, the engine's rules, the line in the dish editor's "Goes with", what was decided while building, the second reading and what nobody verified.
tags: [stages, data, judgement, pairing, engine, daily-helper]
generated: { by: claude-code/sonnet-5.5, at: 2026-12-02 }
sources:
  - id: decision
    title: 'The daily helper, decision of the owner of 2026-11-27'
    url: decisions/daily-helper.md
  - id: issue
    title: "Issue 20: Culina: when to add an ingredient, a stage table marked as the app's judgement"
    url: https://github.com/nexumia-de/domus/issues/20
  - id: file
    title: 'The table, `packages/app/data/add-stages.json`, written on 2026-12-02'
    url: ../packages/app/data/add-stages.json
  - id: schema
    title: 'Its schema, `packages/engine/schemas/add-stages.schema.json`'
    url: ../packages/engine/schemas/add-stages.schema.json
---

# Add stages

For an ingredient that fits, the app says when it goes into a pan or pot:
ginger with the onions at the start, fresh herbs off the heat[^decision].
The table says it for ingredients and groups of the catalogue. Built for
issue 20[^issue].

## Basis: a judgement, from no source

- **Written by an AI model** from general cooking knowledge on
  2026-12-02, from no cookbook and no measurement[^file]. Nobody cooked
  it. The app says so under every list that shows a stage: "When to add:
  a judgement of this app, written by an AI model. Nobody has cooked it."
  ([own recipes](decisions/own-recipes.md)).
- **Read once more by another agent** (Claude Code, a subagent that wrote
  none of the table) on the same day. It changed 26 things, listed one
  by one in the file's `review.changed`; the entry is in the root
  [reviews](../../../docs/reviews.md).
- A cookbook or a cook may replace a row later; the row then names it.

## Format

`packages/app/data/add-stages.json`: `format` `culina-add-stages`,
`formatVersion` 1, `written`, `basis`, `licence` (AGPL-3.0-or-later, the
project's own work), `note`, `review` (`by`, `at`, `changed`) and
`entries`. It validates against `add-stages.schema.json`[^schema]. One
entry per catalogue ingredient or group:

| Field   | Meaning                                                                                 |
| ------- | --------------------------------------------------------------------------------------- |
| `id`    | a catalogue id (`fdc-…` or `fdc-group-…`), each once                                    |
| `name`  | the catalogue's English name, a reading aid; a test keeps it equal                      |
| `stage` | one of the seven stages below; absent when the ingredient has no moment                 |
| `stew`  | optional: the stage in a stew, only where it differs from `stage`                       |
| `note`  | optional: one hint of at most 80 characters, `en` and `de`                              |
| `why`   | where there is no stage: the reason, for the reader of the file; the app never shows it |

The stages, a fixed list (`ADD_STAGES` of the engine), in the order of a cook:

| Stage       | Words in the app               | Typical entries                                       |
| ----------- | ------------------------------ | ----------------------------------------------------- |
| `fat`       | First, the fat for the pan     | oils, butter, lard                                    |
| `aromatics` | At the start, with the onions  | onion, garlic, ginger, whole and ground spices        |
| `hard`      | Early, it needs a long time    | carrots, potatoes, root vegetables                    |
| `medium`    | In the middle of the cooking   | peppers, mushrooms, courgette, cabbage                |
| `soft`      | Late, only for a short time    | spinach, peas, tomatoes                               |
| `liquid`    | With the liquid, for the sauce | stock, wine, soy sauce, sugar, dried herbs and pulses |
| `finish`    | At the end, off the heat       | fresh herbs, citrus juice, cheese, sesame oil, nuts   |

330 entries on 2026-12-05: 219 with a stage (6 with a `stew` stage, 80
with a note) and 111 without ([below](#no-stage)). Four of them came with
the produce of issue 91 (apricots, cherries, quinces without a stage, like
the other fruit; pumpkin `medium`, like squash), added in the review of
pull request 104.

## Rules

In the engine (`packages/engine/src/stage/stage.ts`, pure), with vectors
in `packages/engine/vectors/stage/` ([vector format](vectors.md#kinds-of-the-add-stages-2026-12-02)).

- **The nearest entry counts.** An ingredient stands for itself or its
  nearest ancestor the table names (`addStageKey`): baby carrots have the
  carrots' stage; red cabbage has its own entry below the cabbage's. The
  walk is the season table's, one function of the engine
  (`src/tree/nearest.ts`).
- **`addStageOf(id)`** gives the entry and its stages, or undefined for
  an ingredient the table does not name and for one whose entry has no
  stage. A `stew` equal to the stage is dropped.
- **An entry without a stage stops the walk**, as one without months does
  in the [season table](season-table.md): a food below "Beef" or "Wheat
  flour" has no stage and takes none from above.
- **`inStageOrder(ids)`** puts a pan in the order a cook adds it, fat
  first, finish last; equal stages keep the order given; ingredients
  without a stage come last. Nothing calls it yet: "Cooking now" (issue 19)
  is not merged and shows the pan in stage order when it is.

## What the app shows

In the dish editor's "Goes with", each offer, "proven together" and
"from the flavour data" alike, has the stage as a second line: "At the
start, with the onions", with "; in a stew: …" after it where a stew
differs and the entry's note after " · ". An offer with no stage has no
second line; nothing is guessed. Once under the lists a muted line says
whose judgement it is. [Behaviour](behaviour.md#when-to-add).

## Coverage

A test (`test/add-stages.test.ts`) holds that every ingredient the
FlavorDB links reach (682) and every ingredient of the shipped bases (137
ingredients in 94 bases) and frames (8 ingredients) stands for an entry, with a stage or with a
reason why it has none. The entries sit at the catalogue's top groups and
single foods, with finer entries where the stage differs (oils for
finishing below "Oil", ground and whole spices, dried and fresh herbs,
chillies below "Peppers", sprouts below dried beans).

### No stage

111 entries say that the ingredient has no moment of its own; the app
shows nothing for them or for what stands below them. The reasons
(`why`): fruit that is eaten or baked, not cooked in a pan (39); flours,
starches, bran and leavening, which go into a dough or a batter (30);
rice, pasta, noodles and grains, cooked on their own or by the packet
(15); the main item, meat, fish and egg, whose time depends on the cut
and the dish (10); raw salad leaves and herbs eaten raw (7); sweet things
(4); and single ones (salt, bread, mayonnaise, fish oil, a drink).

## Decided while building

By best practice, for the owner to overrule:

1. **Meat, fish and egg have no stage.** The seven stages are for what is
   added to a pan; the main item's time depends on the cut. Bacon, salt
   pork and anchovy have one (`aromatics`: rendered or melted first).
2. **Grains, pasta and rice have no stage**: cooked in their own pot.
   Dried pulses, pearl barley and lentils are `liquid`.
3. **Fruit has none**, except pineapple (`soft`), raisins and tamarind
   (`liquid`), lemons and limes (`finish`) and avocado (`finish`).
4. **Salt has none**: it goes in at every stage.
5. **Where a stir-fry and a stew differ** only six entries say it:
   tomatoes and tomatillos, cabbage, leeks and celery, vinegar.
6. **Flours have none** (a roux is a fat and a flour at the start, which
   one entry cannot say); starches that thicken a sauce (cornstarch,
   arrowroot flour, potato flour) are `finish`, stirred in cold; the
   arrowroot of the catalogue's vegetables is a root (`hard`).
7. **Notes are in English and German in the file**, one line, never a rule;
   no note says what is wrong or what one should do.

## Not verified

- **No stage against a cook, a cookbook or a kitchen**: the table is one
  model's general knowledge, read once more by another run of the same
  kind of model.
- That a group's stage suits every food below it: a group entry covers
  its children unless one has its own entry (milk, cheese, spices, nuts
  and seeds were read for this; a food nobody listed may still be wrong).
- The German wording by a native speaker.
- The stages in "Cooking now" (issue 19) and in the native Linux app
  (issue 25), which have no such line yet.

[^decision]: [The daily helper](decisions/daily-helper.md), point 2.

[^issue]: Issue 20 of nexumia-de/domus.

[^file]: `packages/app/data/add-stages.json`.

[^schema]: `packages/engine/schemas/add-stages.schema.json`, run by `test/add-stages.test.ts`.
