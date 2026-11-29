---
type: Research
title: Cook Well, read against Culina
description: Study of 2026-11-28 of Cook Well (cookwell.com, app.cookwell.com), a paid recipe and planning app built around "frameworks"; what it is, how one framework and one technique page are built, what it shares with Culina and where it differs, what Culina takes (the structure, not the content) and what it leaves; the pages read and what could not be read.
tags: [research, tools, frameworks, building-kit, learning]
generated: { by: claude-code, at: 2026-11-28 }
sources:
  - id: home
    title: Cook Well, home page with prices and questions
    url: https://cookwell.com/
  - id: team
    title: Cook Well, about the team
    url: https://cookwell.com/team
  - id: help
    title: Cook Well Help, index and the articles on variations, cooking history, cookbook, Cook Well AI, asking about a recipe and finding one's way around
    url: https://cookwell.com/help
  - id: frameworks
    title: Cook Well, list of frameworks with filters
    url: https://app.cookwell.com/frameworks
  - id: farro
    title: Cook Well, the framework "Farro Salad" (open without membership)
    url: https://app.cookwell.com/recipe/farro-salad
  - id: fundamentals
    title: Cook Well, fundamentals (flavour, techniques, reactions, molecules)
    url: https://app.cookwell.com/fundamentals
  - id: sear
    title: Cook Well, the technique page "Sear"
    url: https://app.cookwell.com/fundamental/sear
---

# Cook Well, read against Culina

Read on 2026-11-28 at the owner's request, in German, by one agent;
nobody else checked it. All pages were read as served without an
account. The owner's decision that followed is
[frameworks](decisions/frameworks.md).

## What Cook Well is

A paid app by Cook Well, Co, three people around the YouTube cook Ethan
Chlebowski, whose idea is "learn why a dish works and you can cook a
hundred more without a recipe" ([team](https://cookwell.com/team)).
Web, iOS and Android, one account by e-mail code, sync between devices
through their server; a free tier of 300 recipes, membership 9.99 USD a
month or 83.99 USD a year, which covers a second person in the same
household ([home](https://cookwell.com/)).

- **Content**: 600+ recipes and frameworks, new ones weekly; 326
  frameworks listed, all but a few for members only
  ([frameworks](https://app.cookwell.com/frameworks)). Each with the
  reasoning and a video.
- **Planning**: a planner of one week without days (a list of what one
  will cook), weekly ready-made meal plans, grocery lists filled from
  recipes, sorted by aisle, with templates.
- **Cookbook**: favourites, folders, own recipes, import from a link or
  pasted text, and **variations**: a copy of a recipe or framework with
  the ingredients one actually uses, named, linked back to the original,
  listed on the original under "Your variations"
  ([help: variations](https://cookwell.com/help/cookbook/variations)).
- **Cooking**: "Let's Cook", step by step with only the ingredients of
  the step; "I Cooked This" logs a cook with date, photo, notes, cuisine,
  type of dish and techniques, also "Freestyle (no recipe)"; a cooking
  year with streaks and favourite cuisines
  ([help: cooking history](https://cookwell.com/help/cookbook/cooking-history)).
- **Cook Well AI**: a chat (questions, "cook with what I have", recipes
  written, grocery lists) and "Ask Cook Well" on each recipe with
  suggestions such as "What can I substitute?" and "Halve the recipe";
  it saves nothing itself, hands a card
  ([help: AI](https://cookwell.com/help/cook-well-ai/what-it-can-do)).

## How a framework is built

From "Farro Salad", the one framework found open
([farro](https://app.cookwell.com/recipe/farro-salad)):

1. **Slots as roles with a share**: cooked grain (~2 parts), fresh
   vegetables (~1 part), herbs and seasonings (to taste), vinaigrette
   (enough to coat; 2–3 parts oil to 1 part acid).
2. **Each slot says why it is there** ("freshness and crunch") and links
   its technique (boil, emulsify).
3. **Options are single ingredients**, each with a word for what it
   brings: barley _chewy_, cucumber _crunchy_, red onion _pungent_, sumac
   _sour, aroma_, honey _sweet_, tomato _colour_.
4. **Steps**, the last always "taste and adjust" with the levers of the
   dish (salt, acid, oil, sumac, chili).
5. **Meal ideas**: two or three named fillings.
6. **Notes and questions**: a few questions with answers (warm or cold,
   ahead of time).
7. **Tags**: mood (_mellow_, _happy_), _clean out the fridge_, _level
   up_, time, technique; filters by occasion (_I got time_, _impress
   someone_, _feed many people_); one framework is named for cooking
   without a grocery run.

## How the fundamentals are built

A chain molecules (water, fat, protein, carbohydrate, alcohol) →
reactions (Maillard, caramelisation, emulsion, gelation …) → 27
techniques → flavour (taste, aroma, texture, sight …)
([fundamentals](https://app.cookwell.com/fundamentals)). A technique page
gives tool, kind of heat, pan temperature, the reactions, example foods,
and **every recipe and framework that uses it**
([sear](https://app.cookwell.com/fundamental/sear)). No sources are named
on these pages.

## Against Culina

|                      | Cook Well                                       | Culina                                                                                          |
| -------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Purpose              | cook more at home, a habit                      | get better and more varied ([daily flow](decisions/daily-flow.md))                              |
| Frame slot           | a role with a share and a choice of ingredients | a role filled by whole shipped recipes with fixed amounts ([format](classic-format.md#a-frame)) |
| Why a choice         | a word per option (crunchy, sour …)             | not yet; the taste-effect table of issue 21 is planned                                          |
| A choice kept        | as a variation, linked back                     | lasts while the app is open                                                                     |
| Techniques           | pages with the dishes that use them, no sources | notes with sources and evidence level, on the step only                                         |
| Meal plans, shopping | built in                                        | not in Culina; Emptio is the list                                                               |
| Help                 | an AI chat                                      | scripted, sourced or marked; no model in the app                                                |
| Data                 | their server, account, subscription             | own local data, no server, non-commercial                                                       |

The idea Culina shares is the same as Cook Well's: learn the pattern,
then fill it. Culina had the parts (ratio cards, the catalogue, frames,
technique notes) but not the shape that makes a pattern visible.

## What Culina takes, and what not

Taken, as the [frameworks decision](decisions/frameworks.md) records:
ingredient slots with a share, a why and a technique per slot, a "taste
and adjust" step, named combinations and questions per frame, saved
variations linked back, "without shopping" from the staples, technique
pages with the dishes that practise them, and a view of variety.

Not taken: the planner and meal plans, the AI chat, import from links,
an account, a subscription, streaks. "Let's Cook" showing a step's
ingredients Culina already does ([behaviour](behaviour.md#dishes)).

**Nothing of Cook Well's content**: their texts, names, combinations,
option words and questions are theirs, under no open licence. Culina
takes the structure and writes every framework as the project's own
([own recipes](decisions/own-recipes.md)).

## What nobody verified

- Only one framework was read in full; the others may be built
  differently. The members' area, the app on a phone and the videos were
  not seen.
- Prices and figures are as the pages said on 2026-11-28.
- Whether Cook Well's frameworks make cooks better was not studied, nor
  whether Culina's version will.
