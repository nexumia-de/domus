---
type: Specification
title: Taste effects
description: The table that says which taste, texture and look effects an ingredient brings to a pan (data/taste-effects.json, 337 entries, two levels), written by an AI model, read once more by another agent and marked in the app as its judgement; its format, the engine's rules (presence only, the nearest entry above, hints for sour, salty, savoury and fresh), the section "What it may still need" in the dish editor, what was decided while building and what nobody verified.
tags: [taste, data, judgement, pairing, engine, daily-helper]
generated: { by: claude-code/sonnet-5.5, at: 2026-12-02 }
sources:
  - id: decision
    title: 'The daily helper, decision of the owner of 2026-11-27'
    url: decisions/daily-helper.md
  - id: frameworks
    title: 'Frameworks, decision of the owner of 2026-11-28'
    url: decisions/frameworks.md
  - id: issue
    title: "Issue 21: Culina: what the pan still needs, a taste-effect table marked as the app's judgement"
    url: https://github.com/nexumia-de/domus/issues/21
  - id: file
    title: 'The table, `packages/app/data/taste-effects.json`, written on 2026-12-02'
    url: ../packages/app/data/taste-effects.json
  - id: schema
    title: 'Its schema, `packages/engine/schemas/taste-effects.schema.json`'
    url: ../packages/engine/schemas/taste-effects.schema.json
---

# Taste effects

For the ingredients of a pan or a dish, the app says which taste effects
nothing brings yet, with ingredients that bring it and fit: "Nothing sour
yet. If it tastes flat or heavy, try Yogurt (goes with Mushrooms,
Onions) …"[^decision]. This is Culina's version of what Cook Well labels
on every option of a framework slot[^frameworks]. Built for issue 21[^issue].

## Basis: a judgement, from no source

- **Written by an AI model** from general cooking knowledge on
  2026-12-02, from no cookbook and no measurement[^file]. Nobody cooked
  it. The app says so under every hint: "A judgement of this app, written
  by an AI model: it knows what an ingredient brings, not how much of it
  is in the pan. Nobody has cooked it." ([own recipes](decisions/own-recipes.md)).
- **Read once more by another agent** (Claude Code, a subagent that wrote
  none of the table) on the same day. It changed 13 things, listed one by
  one in the file's `review.changed`; the entry is in the root
  [reviews](../../../docs/reviews.md).
- The correction checklist from a book (the owner's list in
  [owner checks](../../../docs/owner-checks.md)) stays a separate, later
  source; this table stands in meanwhile.

## Format

`packages/app/data/taste-effects.json`: `format` `culina-taste-effects`,
`formatVersion` 1, `written`, `basis`, `licence` (AGPL-3.0-or-later, the
project's own work), `note`, `review` (`by`, `at`, `changed`) and
`entries`. It validates against `taste-effects.schema.json`[^schema],
whose valid and invalid examples (`schemas/examples/taste-effects.*.json`)
the engine's `test/schemas.test.ts` checks. One
entry per catalogue ingredient or group:

| Field     | Meaning                                                                                    |
| --------- | ------------------------------------------------------------------------------------------ |
| `id`      | a catalogue id (`fdc-…` or `fdc-group-…`), each once                                       |
| `name`    | the catalogue's English name, a reading aid; a test keeps it equal                         |
| `effects` | what it brings: effect to `low` (a little) or `high` (clearly), nothing finer              |
| `offer`   | `false` where the entry is too broad or a main item to be suggested by a hint (18 entries) |
| `why`     | where there are no effects: the reason, for the reader of the file; the app never shows it |

The effects, a fixed list (`EFFECTS` of the engine):

| Effect    | Kind    | Meaning                                                          |
| --------- | ------- | ---------------------------------------------------------------- |
| `sour`    | taste   | acid: lemon, vinegar, yogurt, tomatoes                           |
| `salty`   | taste   | salt, soy sauce, cheese, cured pork, capers                      |
| `sweet`   | taste   | sugar, honey, fruit, carrots, onions (a little)                  |
| `bitter`  | taste   | chicory, arugula, dark chocolate, kale                           |
| `umami`   | taste   | the savoury depth of mushrooms, tomatoes, cheese, soy sauce      |
| `hot`     | taste   | chili heat only; the bite of ginger, mustard or pepper is not it |
| `fresh`   | taste   | fresh herbs, citrus zest, raw allium, cool crisp greens          |
| `fat`     | taste   | oils, butter, cream, nuts, fatty meat                            |
| `crunchy` | texture | nuts, raw vegetables, bread crumbs                               |
| `creamy`  | texture | cream, yogurt, avocado, nut butters                              |
| `colour`  | look    | tomatoes, carrots, greens, beetroot, saffron                     |

337 entries on 2026-12-04: 262 with effects (levels: sweet 78, fat 54,
colour 55, sour 52, fresh 45, creamy 43, crunchy 40, umami 31, bitter 30,
salty 18, hot 10) and 75 without ([below](#no-effects)). Five of them
were added in the review of pull request 106, for doubts the second
reading had left open (cured pork, ricotta, cream cheese, buttermilk, red
cabbage; listed in `review.changed`). Five more came on 2026-12-04 with
the produce of issue 91, because the catalogue gained foods the
FlavorDB links reach: apricots and sweet cherries (sweet high, as the
peaches; the apricot sour low as the plums), sour cherries (sour high,
sweet low), pumpkin (as the squash group: sweet low, colour high) and
quinces. The reviewer of pull request 128, an agent that wrote none of
them, read the five: both cherries bring colour high, as the other red
fruit; quinces are sour low and sweet low, not bitter low as written
(raw quince is astringent, which is not chicory's bitterness, and it is
eaten cooked); and the group "Cherries", which the picker offers as
"Kirschen", got an entry of its own (sweet high, sour low, colour high).
All are listed in `review.changed`.

## Rules

In the engine (`packages/engine/src/taste/taste.ts`, pure), with vectors
in `packages/engine/vectors/taste/` ([vector format](vectors.md#kinds-of-the-taste-effects-2026-12-02)).

- **Presence only.** A pan has no amounts, so an effect is covered when any
  ingredient brings it, at either level (`panEffects`). Levels rank the
  suggestions; they do not decide whether an effect is covered.
- **The nearest entry counts.** An ingredient stands for itself or its
  nearest ancestor the table names (`tasteKey`): baby carrots have the
  carrots' effects. An entry without effects stops the walk, as in the
  [add stages](add-stages.md) and the [season table](season-table.md): a
  food below "Wheat flour" brings nothing and takes nothing from above.
- **An ingredient the table does not name is unknown**, listed in
  `unknown` and said in the app; it is never counted as bringing nothing,
  so a hint may be wrong where something unknown is in the pan.
- **Hints are for `HINT_EFFECTS`**: sour, salty, umami, fresh, the four
  most savoury dishes want, in that order. Sweet, bitter, fat and hot are
  never missing as a hint; the texture and look effects are never the
  subject of a "tastes flat" hint, only of a quiet "nothing crunchy yet"
  where a frame's slot asks for it (issue 68, not built). An empty pan has
  no hint.
- **A hint offers up to three ingredients** (`tasteHints`) that bring the
  effect. Ranked by the level they bring it at (`high` before `low`, so
  that "sour" names yogurt before cottage cheese), then by the band of
  [fit in bands](engine-rules.md#pairing-fit-in-bands) (strong, some, then
  none, which is no data), then in the order given (the fit's own order).
  A candidate with the band `little` is never suggested, so a hint does not
  suggest what fits badly; one the table marks `offer: false`, one that is
  in the pan, above it or below it, and one above or below one already
  offered are left out.
- **Wording.** "Nothing sour yet. If it tastes flat or heavy, try …": a
  condition and an ingredient, never "wrong", never a verdict.

## What the app shows

In the dish editor, under the slots and above "Goes with": a section "What
it may still need" (`src/screens/editor/taste-needs.ts`,
`src/taste/view.ts`). One sentence per missing effect, each offer with what
it goes with, the project's own pairs first and then the flavour data
("Yogurt (goes with Mushrooms, Onions)"); when all four are there, "Something
sour, salty, savoury and fresh is already in it."; under it, a line for
anything the table does not know, the line that it is the app's judgement
and counts presence, and, where "Without meat and fish" is set, a line about
that. Text only: a hint adds nothing to the dish. Nothing is shown before
the flavour data is loaded. [Behaviour](behaviour.md#what-it-may-still-need).

**"Without meat and fish"**, the one dish filter kept on the device
(`src/browse/filter.ts`), holds here too (owner, 2026-11-28): with it set,
only ingredients known to be without meat and fish are suggested, judged as
the filter judges a dish line (`meatFreeOf`, `src/characters/meat-free.ts`).
What the catalogue cannot tell is left out and the section says so.

## Coverage

A test (`test/taste-effects.test.ts`) holds that every ingredient the
FlavorDB links reach (695) and every ingredient of the shipped bases (137
ingredients in 94 bases) and frames (8 ingredients) stands for an entry,
with effects or with a reason why it has none. The entries sit at the
catalogue's top groups and single foods, with finer entries where the
effects differ (oils, spices, herbs fresh and dried, chillies below
"Peppers", citrus).

### No effects

75 entries bring none of the effects; the app shows nothing for them or for
what stands below them. The reasons (`why`): flour, starch, bran or
leavening (22); grain, pasta, rice or bread (17); aroma only, for which the
table has no effect (28, among them the dried herbs and most spices); mild
and starchy roots (6); water (1); one baking agent used in pinches.

## Decided while building

By best practice, for the owner to overrule:

1. **Two levels, covered by either.** `low` means a little, `high`
   clearly; a carrot's slight sweetness covers "sweet", a tomato's mild
   acid covers "sour". The cost: a pan with a tomato gets no hint for
   sour, as the tomato brings some.
2. **Hints for four effects**, not "optionally hot": most savoury dishes
   do not want heat.
3. **Aroma is no effect.** Garlic, most spices and dried herbs bring
   aroma, which the issue's list does not name; they have a reason and no
   effects. Fresh herbs bring `fresh`; dried ones do not.
4. **`hot` is chili heat only** (as in the issue); ginger, mustard, wasabi
   and pepper do not bring it.
5. **Level before band.** The issue ranks by band; with the band first,
   sour offers were cottage cheese and tomato products (low) before yogurt
   or passion fruit (high). So the level ranks first and the band second.
6. **A band of `little` is never suggested** ("never suggests something
   that clashes"); `none` is no data, not a clash, so it comes after the
   others. Salt and vinegar have no flavour data, so a "salty" hint often
   names bacon or cheese and not salt, and a "sour" hint rarely names
   vinegar. That is the data's limit, not a choice about salt.
7. **Text only in the dish editor**: the offers are not buttons. Adding
   one is "Goes with" or the slot picker.
8. **Not wired: "Cooking now"** (issue 19, not merged): its hints above
   "What fits" are added by that issue with `tasteView`, which takes the
   pan's lines; the filter for it is `knownWithoutMeatAndFish`. The character
   table's "spicy" and "lemony" do not read the table (optional in the
   issue, not cheap).

## Not verified

- **No effect or level against a cook, a cookbook or a kitchen**: the
  table is one model's general knowledge, read once more by another run of
  the same kind of model.
- That a group's effects suit every food below it: a group entry covers its
  children unless one has its own entry (the second reading doubted
  cheese, ham below pork, buttermilk below milk, red cabbage below cabbage;
  the review gave these their own entries, other groups were not combed).
- That the offers are good: they follow the data's fit and the table,
  nothing else. Whether a cook finds "try yogurt" useful is the owner's.
- The German wording by a native speaker; "Cooking now" and the native
  Linux app (issue 25), which have no such section yet; a screen reader; a
  real device.

[^decision]: [The daily helper](decisions/daily-helper.md), point 2.

[^frameworks]: [Frameworks](decisions/frameworks.md); the table is read by issue 68 and issue 71.

[^issue]: Issue 21 of nexumia-de/domus.

[^file]: `packages/app/data/taste-effects.json`.

[^schema]: `packages/engine/schemas/taste-effects.schema.json`, run by `test/taste-effects.test.ts`.
