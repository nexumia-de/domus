---
type: Specification
title: Taste effects
description: The table that says which taste, texture and look effects an ingredient brings to a pan (data/taste-effects.json, 337 entries, two levels), written by an AI model, read once more by another agent and marked in the app as its judgement; for 42 foods the five basic tastes measured by the Wageningen taste panel instead (data/taste-measured.json, CC BY-SA 4.0); its format, the engine's rules (presence only, the nearest entry above, hints for sour, salty, savoury and fresh), the section "What it may still need" in the dish editor, what was decided while building and what nobody verified.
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
  - id: wur
    title: 'Mars M, de Graaf C, Teo PS, van Langeveld A. Taste, Fat and Texture Database - taste values Dutch Foods, version 1.0, DANS Data Station Life Sciences, 2020, CC BY-SA 4.0; table, README and explanation PDF read on 2026-12-08'
    url: https://doi.org/10.17026/dans-xst-ughm
  - id: measured
    title: 'Measured tastes from the Wageningen taste database, decision of the owner of 2026-12-04 (issue 112)'
    url: decisions/wageningen-taste.md
---

# Taste effects

For the ingredients of a pan or a dish, the app says which taste effects
nothing brings yet, with ingredients that bring it and fit: "Nothing sour
yet. If it tastes flat or heavy, try Yogurt (goes with Mushrooms,
Onions) …"[^decision]. This is Culina's version of what Cook Well labels
on every option of a framework slot[^frameworks]. Built for issue 21[^issue].

## Basis: a judgement, from no source

Except the five basic tastes of 42 foods, which a panel measured
([below](#measured-values)).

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

## Measured values

Decided by the owner in issue 112 ([decision](decisions/wageningen-taste.md)[^measured]).

**The data.** A trained panel of 15 at Wageningen University rated 627
foods of the Dutch market for sweet, sour, bitter, umami, salt and fat
sensation, each on a line scale from 0 ("not intense at all") to 100
("extremely intense") with fixed reference solutions and foods; the
dataset gives the panel's mean per food[^wur]. The scale is relative to
other foods, not an amount of anything. Its reference solutions, read in
the explanation PDF, sit at 13.3 (R1: for example 2 g/l of salt, 20 g/l
of sugar, 0.5 g/l of citric acid), 33.3 (R2) and 56.7 or 66.7 (R3).

**The file.** `packages/app/data/taste-measured.json`, CC BY-SA 4.0 (the
dataset's licence, as share-alike asks of an adaptation), apart from the
project's own table. It names the dataset, creators, DOI, version, file
and fetch date, carries the attribution and says what was changed: 42 of
the 627 rows kept, each matched to a catalogue id; of each row the food
code, brand, English description, preparation, serving and the six
means; everything else left out; no value changed. Built by
`tools/wageningen/build.mjs` from the dataset's table (not committed,
fetched from `lifesciences.datastations.nl`) and the project's matches,
`tools/wageningen/matches.json` (AGPL-3.0-or-later), each with its
reason. Schema: `taste-measured.schema.json`; test:
`test/taste-measured.test.ts`.

**Which rows.** A row is matched only to an entry of the table, and only
where it is the food the entry names: raw where the panel had it raw,
otherwise cooked with nothing added (boiled, blanched, heated; the meat
was fried in 15 % margarine, which adds salt, and is left out, as are
the Dutch brown shrimp, sold boiled in brine, for the catalogue's raw
shrimp). A group
entry is matched only where its foods taste alike (Tomatoes: raw red
tomatoes; Mushrooms: boiled white mushrooms; Rice: white rice, brown
measured alike). Reference and control foods, which the panel rated on
their main taste only, are left out; so are processed foods with nothing
to match, and foods finer than an entry (mozzarella, cod, olive oil,
courgette), which would add rows instead of replacing them
([issue 178](https://github.com/nexumia-de/domus/issues/178)).

**The rule** (`withMeasured`, `packages/engine/src/taste/measured.ts`,
vector `measured-replaces-judged-tastes`). For an entry with a measured
row, each of sweet, sour, bitter, umami and salt (the dataset's "salt" is
`salty`) takes its level from the mean: `high` from 33, `low` from 13,
none below 13 (the bounds are R2 and R1, rounded down to the data's whole
numbers). The table's judgement of those five no longer counts; its
other effects and `offer` stay. Fat sensation is not read: the panel
rates honey (29), bananas (24) and boiled mushrooms (18) above the bound,
so it is a feeling in the mouth, not the table's `fat` (a fat
ingredient).

**Finer foods (prepared, none shipped yet).** A measured food finer than
an entry (mozzarella below "Cheese") gets an entry of its own: the
measured five tastes, with the other effects and `offer` of the nearest
judged entry above it (vector `measured-adds-finer-foods`). The build
finds that entry and writes it as `below`; a match in `matches.json`
needs nothing more than a food code, an id and a reason. No such match is
in the file: the dataset's table has to be read to choose the rows, and
on 2026-12-23 its host was blocked for the session that built the rule
([issue 178](https://github.com/nexumia-de/domus/issues/178)).

**What changed**, against the judgement (tastes only): tomatoes lose
umami (12) and sweet (10), keeping sour low; mushrooms bring umami low
(18), not high; onions (raw) bring bitter low (31) and no longer sweet or
umami, leeks (raw) the same pattern; endive, witloof, kale and broccoli
are below the bound for bitter; apples, strawberries, oranges and
buttermilk are sour high; bananas, tangerines, pears, grapes and
strawberries sweet low, not high; olives salty low and umami low, not
bitter; mayonnaise sour high and salty low; ketchup salty low and sweet
low; eggs no umami; bacon umami low;
raisins lose sour, pumpkin sweet. 19 of the 42 are unchanged in these five tastes
(carrots, cucumber, yogurt, cream cheese, honey, rice, pasta ...).

**In the app.** The section names the foods of the pan and of the offers
whose entry was measured: "Sweet, sour, bitter, savoury and salty of
Carrots, Mushrooms …: measured by a trained taste panel (Wageningen
University, Taste, Fat and Texture Database, CC BY-SA 4.0)." The line
under it then begins "Everything else is a judgement of this app".
With the owner's pan the sour hint now names oranges, buttermilk and
apples (sour high, measured).

**Not verified.** That a Dutch product of 2014 to 2015 (a supermarket's
own brand) tastes as the food a German or any other kitchen buys; that
the bounds suit every taste (umami at 12 for raw tomatoes is "none" here,
14 for another tomato row would be "low"); the matches by a second
reader (they are in `matches.json` with their reasons); the panel's
standard deviations (5 to 15 points), which the file leaves out.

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
- **Hints are for `NEED_EFFECTS`** (changed 2026-12-20): sour, salty, umami,
  fresh, fat, sweet, hot, crunchy, in that order; the first four a pan lacks
  are told (`NEED_LINES`). Bitter and the look effects creamy and colour are
  never the subject. An empty pan has no hint. `HINT_EFFECTS` (the first
  four) stays as the coverage the table is tested against.
- **A line offers up to three ingredients** (`needHints`, engine
  `src/taste/needs.ts`) from a short curated list per taste
  (`data/taste-needs.json`, written by an AI model as the project's
  judgement, checked by no cook). Ranked by (a) what is in the staples, (b)
  how many of the pan's ingredients cooks combine it with
  ([kitchen affinities](kitchen-affinities.md)), (c) the order of the list.
  Flavour molecules are not read. One the table or the filter leaves out, one
  in the pan, above it or below it, and one above or below one already
  offered are left out. Before this date the offers were every table entry
  that brings the effect, ranked by level and by FlavorDB fit; that put
  bacon and salt pork on "salty" and buttermilk, oranges and apples on
  "sour" for a pan of coconut oil, onions, carrots and mushrooms.
- **Wording.** "Flat or heavy? Add something sour: lime juice, vinegar or
  yogurt.": a question and a try, never "wrong", never a verdict.

## What the app shows

In the dish editor, under the slots and above "Goes with": a section "What
it may still need" (`src/screens/editor/taste-needs.ts`,
`src/taste/view.ts`). One line per missing taste (four at most), each offer with
what it goes with ("Yogurt (goes with Mushrooms, Onions)"); when none is
missing, "It has something sour, salty, savoury, fresh, rich, sweet, hot and
crunchy."; on Cooking now it stands under the list, folded; under it, a line for
anything the table does not know, where a food of the pan or an offer was
measured a line naming those foods, the panel and the licence
([measured values](#measured-values)), the line that it (or everything
else) is the app's judgement and counts presence, and, where "Without meat and fish" is set, a line about
that. Text only: a hint adds nothing to the dish. Nothing is shown before
the catalogue is loaded. [Behaviour](behaviour.md#what-it-may-still-need).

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
8. **"Cooking now"** (issue 19, [behaviour](behaviour.md#cooking-now))
   shows the same section for its pan, under the pan's buttons and above
   "What fits", with the same filter. The character
   table's "spicy" and "lemony" do not read the table (optional in the
   issue, not cheap).

## Not verified

- **No effect or level against a cook, a cookbook or a kitchen**: the
  table is one model's general knowledge, read once more by another run of
  the same kind of model.
  The measured tastes of 42 foods are a panel's, not a cook's
  ([above](#measured-values)).
- That a group's effects suit every food below it: a group entry covers its
  children unless one has its own entry (the second reading doubted
  cheese, ham below pork, buttermilk below milk, red cabbage below cabbage;
  the review gave these their own entries, other groups were not combed).
- That the offers are good: they follow the data's fit and the table,
  nothing else. Whether a cook finds "try yogurt" useful is the owner's.
- The German wording by a native speaker; the native Linux app (issue 25),
  which has no such section yet; a screen reader; a
  real device.

[^decision]: [The daily helper](decisions/daily-helper.md), point 2.

[^frameworks]: [Frameworks](decisions/frameworks.md); the table is read by issue 68 and issue 71.

[^issue]: Issue 21 of nexumia-de/domus.

[^file]: `packages/app/data/taste-effects.json`.

[^schema]: `packages/engine/schemas/taste-effects.schema.json`, run by `test/taste-effects.test.ts`.

[^wur]: The dataset, DOI 10.17026/dans-xst-ughm; the scale and reference solutions from its explanation PDF, appendix I.

[^measured]: [Measured tastes from the Wageningen taste database](decisions/wageningen-taste.md).
