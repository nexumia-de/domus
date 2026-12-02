---
type: Plan
title: What "what do I feel like" still needs
description: Written on 2026-11-21 after the decision on one dish list. What the question "what do I feel like" still needs once own and shipped dishes share one filter, as an ordered list (course and cuisine coverage, the filter with the stock, something like this dish, time and effort, taste effects, seasonal produce, favourites and history), each with the data or model change it needs, what it costs and which rule or decision it touches; and the recommendation. No code.
tags: [plan, finder, characters, filter, dishes, time, season]
generated: { by: claude-code, at: 2026-11-21 }
sources:
  - id: decision
    title: 'Decision: one list of dishes, whatever their origin'
    url: decisions/one-dish-list.md
  - id: characters
    title: 'Dish characters computed from the recipe'
    url: dish-characters.md
  - id: classics
    title: 'The 48 shipped dishes, `packages/app/data/classics/`, counted by a script on 2026-11-21'
---

# What "what do I feel like" still needs

**Note of 2026-11-23:** the [building kit decision](decisions/building-kit.md)
makes item 5 (taste effects) a goal of its own, as taste profiles of
ingredients that say what a dish still needs and what fits
([roadmap](roadmap.md), goal 8). Its cost and the missing source, as
written below, are unchanged and are the owner's open point 1 there. The
"start screen" below is the Cook screen since 2026-11-22
([decision](decisions/cook-screen.md)).

**Note of 2026-11-28:** the [daily flow](decisions/daily-flow.md) takes
up items 6 and 7: a season table written by an AI model and marked as the
app's judgement, for Germany (issue 41), and today's ideas from
favourites, dishes that went well and dishes new but close (issues 23 and
43; built on 2026-12-02). No idea draws on the stock any more.

The owner's question is "what do I cook, what do I feel like?"
([decision](decisions/one-dish-list.md)). After the unification, one
filter narrows every dish by origin, character, course, cuisine, "Without
meat and fish" and "Only with every amount given". This plan lists what
the question still needs beyond that. Written as a plan; item 3 is built
and item 4 counted since 2026-11-24, each says so at its head.

**Cost** is a rough size: **small** is a change in the app with no new
data; **medium** is new data that the project can fill itself, or a new
stored field; **large** is a data set that needs a source not yet found,
or rereading the sources of the shipped dishes.

## The list, in the recommended order

### 1. Course and cuisine on every dish

- **Now**: the shipped dishes have both. Own dishes get both as hand-set
  fields; this is being built on 2026-11-21. An own dish saved before has
  neither, and components have neither.
- **Needs**: no model change beyond the two fields. The editor could
  propose a course from the slots (a dish with a slot "sauce" alone is a
  sauce); that is a judgement and stays a proposal.
- **Cost**: small.
- **Touches**: nothing. A cuisine the user types is kept as given, and
  the filter offers it beside the four country codes (`offeredBy` in
  `src/browse/filter.ts` already sorts unknown values after the known).
- **Open**: whether a cuisine is a country or a style ("Levantine", "home
  cooking"). The four shipped ones are countries; the user's need not be.

### 2. What I feel like that I can cook now

- **Now**: the finder judges own dishes and shipped dishes against the
  stock, and with the unification it takes the one filter (being built on
  2026-11-21). The random pick can already keep to what is in stock.
- **Needs**: no model change. What remains is the way in: one choice on
  the start screen, "with what is there", that hands the filter to the
  finder instead of the list, and the random pick drawing from that
  result.
- **Cost**: small.
- **Touches**: the [stock in spaces](decisions/stock-in-spaces.md)
  decision only as a reader: stock is presence, so "can cook" means every
  ingredient is ticked, not that enough is there.

### 3. Something like this dish

**Built on 2026-11-24** ([behaviour](behaviour.md#dishes-like-this)): a
section "Dishes like this" on every dish page, under the method and above
the closed sections, with up to five dishes and what each shares; none
when nothing is alike enough. Decided: Jaccard over the characters
without "with meat" and "with fish", at least two shared and a share of
at least one half, one shared character other than a seasoning
(tomatoey, garlicky, lemony, spicy), the same course required where both
state one (not only a tie-breaker, as written below: a dessert like a
main was the plainest wrong match), never a frame with one of its own
parts, then meat flag and cuisine as tie-breakers; a list on the page
rather than a link to the filtered list. Counted on 2026-11-24: 21 of
the 121 dishes get one. **Open**: whether the link into the list,
ordered by likeness, is still wanted; the native app; how it reads on a
real notebook. What follows is the plan as written.

- **Now**: every dish has its characters, computed when it is shown
  ([analysis](dish-characters.md)).
- **Needs**: a pure function that ranks other dishes by the characters
  they share with this one (the share of common characters among those
  either has), with course and cuisine as tie-breakers. A link "Dishes
  like this" on the dish screen opens the list with that order. No stored
  field, no new data.
- **Cost**: small to medium (the function, its vectors, one link).
- **Touches**: the rule that a judgement says so. The ranking rests on
  the character table, whose every row is a judgement, so the screen says
  what it compared ("shares: tomatoey, braised"). A dish with one or no
  character finds nothing useful; the screen then says nothing rather
  than a poor match.

### 4. Time and effort ("quick")

**Counted on 2026-11-24, not built.** The small form (a total only where
every step that takes time has one) was counted on the 121 dishes of
Cook (108 shipped dishes that are no sauce base, and the 13 frames).
Rule tried: a step blocks the total when its word heats or waits and it
has no time: the heat techniques (boil, simmer, bake, braise, pan-fry,
cook-rice, thicken-with-egg, roux, water-bath and the like) and the
actions cook, heat, melt, preheat, cool, dry, stand, soak, chill, roast,
grill, toast; handwork (knife-cuts, add, mix, stir, season, serve) does
not block. Result: **22 of 121 dishes** (18 percent) would show a time,
**1 of 13 frames** (the köfte plate); 88 dishes have at least one timed
step. The commonest blockers: "heat" in 39 dishes, boil 19, "cook" 17,
cool 9, melt 9. Leaving out heat, melt, preheat, cool and dry raises it
to 53 of 121, but **the words cannot tell a quick step from a long one**:
"heat" is "heat the oil" and "bring the water to the boil", "cool" is
"take it out as soon as it is cool" and "let it cool completely", "dry"
is "pat dry" and "let the sheets dry", and the pizza oven "needs about 30
minutes". A total that left them out would be a guess, and even the 22
leave the handwork out (no knife step has a time) and add up steps that
run side by side (the broth kept hot while the onion is chopped). Below
a third, and without an honest rule, the total was not built. What would
make it possible is the second way below: a stored time per dish, or a
time on every step that heats or waits, settled dish by dish. **Decided
by the owner on 2026-11-28** ([daily flow](decisions/daily-flow.md),
answer 3): a band per dish (quick, medium, long), written by an AI model,
read by another agent and marked as the app's judgement, and a filter
"Quick"; issue [63](https://github.com/nexumia-de/domus/issues/63).

- **Now**: a step may carry a `time` as its source gives it, one value or
  a range in seconds, minutes or hours ([data model](data-model.md#steps)).
  Of the 447 steps of the 48 shipped dishes, 27 carry a time, in 22
  dishes. No dish has a total. On the user's own steps a time is
  optional; the step proposal can suggest one from a sentence
  ([engine rules](engine-rules.md#proposing-a-step-from-a-sentence)).
- **What a total would need**:
  - a time on every step, or a total stated for the dish;
  - a split into active and waiting time: a sauerbraten marinates for
    days and takes little work, so "quick" and "little work" are two
    questions;
  - steps that run at the same time (the pasta water heats while the
    sauce cooks), which a sum of the steps overstates;
  - a range rather than one number where the source gives a range.
- **Two ways**: derive a total only where every step has a time, and say
  "no total" otherwise (no new data, but few dishes qualify); or a stored
  `time` on the dish, `{ active, total }`, set by hand on own dishes and
  settled by us on shipped ones. Effort could be derived from the number
  of steps and of techniques the user has not marked as learned; that is
  a judgement and personal.
- **Cost**: large for the shipped dishes (the 19th-century sources rarely
  give times, so most totals would be settled by us, dish by dish); medium
  for own dishes (one stored field, the editor, the filter).
- **Touches**: the [classic format](classic-format.md) rule that a value
  the source leaves vague is marked as settled by us, and the
  [helper decision](decisions/mentor.md) that nothing is taken from
  memory. A stored total also breaks "derived, not stored" for the one
  field where deriving does not work.

### 5. Taste effects: heat, sourness and others

- **Built on 2026-12-02 (issue 21)**, as the project's own judgement: a
  table of eight taste effects and three of texture and look, each `low` or
  `high`, written by an AI model and marked as such
  ([taste effects](taste-effects.md)); the dish editor says which of sour,
  salty, savoury and fresh nothing brings and what could. What stays open
  as written below: a source for the levels, and rules in the character
  table that read the table ("spicy" and "lemony" do not yet).
- **Now**: the character table has "spicy" (a hot chili present, or
  cayenne above a share) and "lemony" (lemon or lime from 2 percent of the
  mass). How hot or how sour is not known: the catalogue has no measure of
  either ([analysis](dish-characters.md#what-a-rule-can-read)).
- **Needs**: a table of taste effects per ingredient or group (heat,
  sourness, bitterness, salt, umami), each with a level and a source, and
  rules in the character table that read it.
- **Cost**: large. No data set with a usable licence has been found or
  checked for this.
- **Touches**: the rule "every data set names its source and licence" and
  the exclusion of FlavorDB ([AGENTS.md](../AGENTS.md); lifted on
  2026-11-23 for pairings, [decision](decisions/flavordb.md), which does
  not give taste effects). A table filled
  by the project is a judgement and says so in each row, as the character
  table does.

### 6. Seasonal produce

- **Now**: the catalogue has no season
  ([ingredient catalogue](ingredient-catalogue.md)). The affinity in the
  [data model](data-model.md) has a season as context, with no data and
  no code.
- **Needs**: a season per produce and region (months), a region for the
  user, and a rule "in season" over a dish's ingredients. The app has no
  clock in the engine, so the month comes in from the app.
- **Cost**: large. Seasons differ by region and by source, and no source
  with a licence has been read for it.
- **Touches**: sources and licences as in item 5. The device's language
  does not give the region; asking for one is a new setting.
- **Decided on 2026-11-28** ([daily flow](decisions/daily-flow.md)): a
  table written by an AI model, read by a second agent and marked as the
  app's judgement, for one region (Germany, central Europe), no region
  setting; issue 41.
- **Built on 2026-11-30** ([season table](season-table.md)): the table
  (65 entries), the engine's rules with the month passed in, and one
  quiet line on the dish page. Picking dishes by season is in the engine
  (`seasonalDishes`); today's ideas (issue 23, built on 2026-12-02) use the
  same table through the lines of each dish
  ([behaviour](behaviour.md#todays-ideas)).

### 7. Favourites and "not cooked for long"

- **Now**: the app keeps no record of liking or of cooking. Two dates come
  close: a version has a `date`, and a tasting note has the `date` of the
  tasting ([data model](data-model.md#tasting-note)). "Last tasted" can be
  derived from the notes the user wrote, with no new state; it says nothing
  about a dish cooked without a note.
- **Needs**: a favourite is one stored mark per dish family, or per
  shipped dish id (a shipped dish is read-only, so the mark lives beside
  it in the user's store). "Not cooked for long" needs a date each time a
  dish is cooked, for example when the cook screen reaches its last step.
- **Cost**: medium (stored state, its place in export and in the planned
  library or profile sync, [sync](decisions/sync.md)).
- **Touches**: the rule "no meal plans and no food diary" in
  [AGENTS.md](../AGENTS.md). A favourite mark is not a diary. A date per
  cooking is a record of what was eaten when, which is close to one. Both
  are **the owner's to decide** before anything is built.
- **Decided and built** (owner 2026-11-23, [building kit](decisions/building-kit.md),
  answer 3; built 2026-11-24): the date only, one day per own dish, no
  history; "not cooked for long" as an order of Cook
  ([behaviour](behaviour.md#the-date-a-dish-was-cooked)). Favourites were
  wanted by the owner on 2026-11-27 ([daily helper](decisions/daily-helper.md))
  and built the same day, in the way the **Needs** line says: one mark per own
  dish family or shipped dish id, a star on the dish page, "Favourites only" in
  the one filter, the order "Favourites first", in the export since format 5
  ([behaviour](behaviour.md#favourites)); the mark has no date and no count.

## Recommendation

1. **Items 1, 2 and 3 next.** They need no new data and touch no rule,
   and each makes the one filter answer more of the question at once.
   Item 3 gives "what do I feel like" an answer that starts from a dish
   rather than from a list of choices.
2. **Item 4 in its small form**: a total only where every step has a
   time, shown and not filtered, so that the gap is visible on real
   dishes. (Counted on 2026-11-24 and not built: 22 of 121 dishes, and
   the step words cannot tell quick from long; see item 4.) Whether a stored total with active and waiting time is wanted,
   and whether the shipped dishes get settled totals, is a question for
   the owner, because it is the costliest item and breaks "derived, not
   stored".
3. **Item 7 waits for the owner's word** on the food diary rule. "Last
   tasted" from existing notes may be offered meanwhile, since it adds no
   state.
4. **Items 5 and 6 wait for a source.** (Item 5 decided otherwise by the
   owner on 2026-11-27: a taste-effect table written by an AI model and
   marked as judgement, issue 21, [daily helper](decisions/daily-helper.md).) Without a data set with a licence,
   they would be the project's judgement on every ingredient, which is a
   large and visible risk to trust for a small gain.

Not verified: how many own dishes in a real notebook have characters,
times or course; every count above is over the shipped dishes only.
