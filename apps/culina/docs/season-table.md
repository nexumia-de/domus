---
type: Specification
title: Season table
description: The table that says which fresh produce is in season in which months (data/seasons.json), for Germany and central Europe, written by an AI model and marked in the app as the app's judgement; its format, the rules the engine reads it by, what the dish page shows, what was decided while building, who read it and what nobody verified.
tags: [season, data, judgement, dishes, engine, daily-flow]
generated: { by: claude-code/2.1.332, at: 2026-11-30 }
sources:
  - id: decision
    title: 'Daily flow, decision of the owner of 2026-11-28'
    url: decisions/daily-flow.md
  - id: issue
    title: "Issue 41: what is in season, a season table marked as the app's judgement"
    url: https://github.com/nexumia-de/domus/issues/41
  - id: file
    title: 'The table, `packages/app/data/seasons.json`, written on 2026-11-30'
    url: ../packages/app/data/seasons.json
---

# Season table

Today's ideas need no input from the cook; season is one of their three
sources[^decision]. The table says, for fresh produce of the catalogue,
the months it is harvested and until when it is sold from store. Built
for issue 41[^issue].

## Basis: a judgement, from no source

- **Written by an AI model** from general knowledge, on 2026-11-30, from
  no seasonal calendar and no measured source[^file]. No grower and no
  cook checked it. The app says so wherever it shows a season: "The
  app's judgement, for Germany."
- **One region**: Germany and central Europe, harvest in the field or
  under unheated cover. There is no region setting[^decision].
- **Whole months.** The weather of a year and the place move a season by
  weeks; the table cannot say that.
- A measured or official source with a usable licence may replace rows
  later; the row then names it.

## Format

`packages/app/data/seasons.json`: `format` `culina-seasons`,
`formatVersion` 1, `written`, `region`, `basis`, `licence`
(AGPL-3.0-or-later, the project's own work), `note` and `entries`. One
entry per catalogue ingredient or group:

| Field    | Meaning                                                               |
| -------- | --------------------------------------------------------------------- |
| `id`     | a catalogue id (`fdc-…` or `fdc-group-…`), each once                  |
| `name`   | the catalogue's English name, a reading aid; a test keeps it equal    |
| `months` | the months of harvest, 1 to 12                                        |
| `stored` | optional: the months it is sold from store, never a month of `months` |

72 entries with a season on 2026-12-04: 46 vegetables (rhubarb among
them), 2 mushrooms (chanterelle, morel), 7 herbs, 17 fruit; 14 of them
with a stored range; and 3 entries without months (below). The first 65
were written on 2026-11-30, the last 7 on 2026-12-04 (issue 91, below).

## Rules

In the engine (`packages/engine/src/season/season.ts`, pure: the month
comes in, the engine has no clock), with vectors in
`packages/engine/vectors/season/` ([vector format](vectors.md#kinds-of-the-season-2026-11-30)).

- **The nearest entry counts.** An ingredient stands for itself or its
  nearest ancestor the table names (`seasonKey`): a Gala apple and the
  cook's own russet have the season of "Apples"; red cabbage has its own
  entry below white cabbage's.
- **`seasonOf(id, month)`** is `fresh` in a month of `months`, `stored`
  in a month of `stored`, else `out`; undefined for an ingredient without
  a season and for a month that is not 1 to 12.
- **No entry, no season.** Pantry goods are never "out of season"; the
  app shows nothing for them.
- **An entry without months** stops the walk upwards: a form that keeps
  below an entry with a season has none (split peas below green peas,
  sun-dried and ancho chiles below "Peppers").
- **`inSeason(ids, month)`** gives the entries that are `fresh`, in the
  order met, each once. `stored` is not "in season now".
- **`seasonalDishes(dishes, month)`** ranks dishes by how many entries of
  their characteristic produce are in season, equal ones in the order
  given; a dish with none is left out. The caller says what is
  characteristic. Today's ideas (issue 23) do not call it: they ask
  `inSeason` for every dish through `seasonNames`, as the dish page does,
  and pick by the seed, so a dish with one seasonal line is as likely as
  one with four; no two of the three on the screen share a food in season ([behaviour](behaviour.md#todays-ideas)).

## In the app

The dish page of either origin shows, under the characters, one quiet
line "In season now: Asparagus, Peas" with "The app's judgement, for
Germany." ([behaviour](behaviour.md#in-season)). The month is the cook's
calendar month (`today`, the app's clock).

## Decided while building

By the agent, by best practice (the owner delegated such decisions on
2026-11-30); each is easy to reverse in the data file or one function.

- **Only harvest months are "in season now".** Potatoes and apples from
  store are sold all winter; naming them would put the line on a dish
  for eleven months and say nothing. The `stored` range is in the data
  for today's ideas to use or ignore.
- **Onions, garlic and shallots have no entry.** They are bought cured
  the year round and are in most dishes; with an entry nearly every dish
  would be "in season" from July to October. Spring onions and leeks
  have entries.
- **Imported produce has no entry** (citrus, bananas, avocado, ginger),
  nor what grows the year round under glass or indoors (white mushrooms,
  cress), nor thyme and rosemary (cut the year round). The table says
  what grows here, not what the shop has.
- **Tomatoes, peppers, cucumbers and aubergines** follow the unheated
  season (July to October), not the heated glasshouse.
- **On the dish page an optional line is not counted**; every other
  ingredient line is. The lines carry no role, so a garnish that is not
  optional (parsley) is named in its months.
- **The line names the table's entry** ("Tomatoes"), not the line's own
  ingredient, so two tomato lines are named once.
- **Fish has no entry** (the issue leaves it optional).

## Added from the catalogue (issue 91)

The first version could not name wild garlic, cherries, apricots, quinces,
pumpkin and winter squash, and salsify: the catalogue lacked them. The
selection rule had left most of them out because USDA gives no cup or
piece word it reads (an apricot, a cherry, a fruit without refuse, a cup
of cubes), so they are now named foods
([named foods](ingredient-catalogue.md#named-foods))
and have entries, written on 2026-12-04 by an AI model from general
knowledge, like the rest: cherries June to August (on the group
"Cherries", which the sweet ones take and the picker offers as
"Kirschen"), sour cherries and apricots July and August, quinces September to November (from store
in December), pumpkin and winter squash August to November (from store
December to March), salsify October to March. A winter squash has one
entry, on the group "Squash, winter", which butternut, acorn, hubbard,
spaghetti and "all varieties" take; USDA has no Hokkaido row, "all
varieties" stands for it. Not verified: nobody checked these months
against a calendar or a grower. The reviewer of pull request 128, an
agent that wrote none of them, read the seven against its own general
knowledge and changed no month; it moved the sweet cherries' entry to
their group, so that "Kirschen" from the picker has a season too.

## Not in the catalogue

**Wild garlic** (ramsons, Bärlauch, March to May) stays out. SR Legacy has
no row for it (the dataset has garlic, chives and leeks only, searched
on 2026-12-04), and the catalogue has no route for a food without USDA
data ([ingredient catalogue](ingredient-catalogue.md#named-foods)), so
the table cannot name it. Garlic is not a stand-in: it has no entry, and
a cured bulb is not the leaf. It waits for a source the catalogue may
take.

## Who read it, and what nobody verified

The writer and the second reader are recorded in the root
[reviews](../../../docs/reviews.md). The second reader, an agent that
wrote none of the table, read every row on 2026-11-30 against its own
general knowledge and changed no month; that is a second judgement, not
a source. Not verified by anyone: every month against a seasonal
calendar or a grower; the choice of what has an entry; the German
wording by a native speaker.
