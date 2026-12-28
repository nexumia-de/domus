---
type: Decision Record
title: Useful first - a cook always knows what to cook
description: Decided by the owner on 2026-12-20. The quality bar of Culina is "useful to a cook, cooked and liked", not "cited". Provenance stays in the data and is shown one tap down, never in lists, idea cards or headers. Planned packages - cooking mode, choosing, Cooking now from curated affinities, a learning path - and the navigation Today, Dishes, Mine. What the agent decided is marked.
tags: [decision, purpose, usefulness, provenance, navigation, daily-flow]
generated: { by: claude-code/2.1, at: 2026-12-20 }
sources:
  - '[^owner]: the owner in the session of 2026-12-20, in German, translated here: make a better app, so that a cook always knows what to cook and never runs out of ideas; do not focus only on sources, bring in good elements; decisions by best practice may be taken by the agent'
---

# Useful first - a cook always knows what to cook

**Status: decided by the owner on 2026-12-20** [^owner]; the parts marked
"agent's decision" were taken by the agent by best practice, as the owner
allowed. It builds on the [daily flow](daily-flow.md) and replaces nothing
of it: it changes what the app puts first.

## Decided by the owner

- **The quality bar is use.** A dish, an idea or a hint is good when a cook
  cooks it and likes it, not when it is cited. Sources and licences stay
  required for data ([sources and licence](sources-licence.md)); they no
  longer set what the screens are about.
- **A cook always ends up knowing what to cook and does not run out of
  ideas.** The first screen answers "what shall I cook" before it asks
  anything.

## Agent's decision

1. **Provenance in the data, one tap down.** Source, licence, "the app's
   judgement", "shipped with the app", "written by a model" and "nobody has
   cooked it" stay in the data and in the docs, and every text stays
   reachable in one tap: "Why, and where it comes from" on an answer, the
   closed disclosure "About this recipe" at the end of a dish page, a
   sources section in Settings. They are never a line in a list row, an
   idea card or a header. The rule of [AGENTS.md](../AGENTS.md) that help
   names a paper or is marked as a judgement stays true for the data; this
   record says where it is shown.
2. **Packages planned, in this order:**
   - _Cooking mode:_ timers, mise en place, cues ("until it smells nutty"),
     rescue ("too salty, split, tough").
   - _Choosing:_ one main idea with an obvious next one, craving chips
     (crisp, creamy, fresh, quick, comfort), endless further ideas, and
     "this can become" under a dish.
   - _Cooking now:_ suggestions from curated kitchen affinities, with
     FlavorDB as the tie-breaker, not the first source
     ([FlavorDB](flavordb.md)).
   - _Learning path:_ what to practise next, and "next time change one
     thing" after a verdict.
3. **Navigation: Today / Dishes / Mine.** Today holds the ideas, "Cooking
   now" and the way to the stock; Dishes the one list with search and
   filter ([one list](one-dish-list.md)); Mine the notebook (components,
   "My dishes", variety) with techniques, stock and the ratios as "Tools".
   Three destinations at most. The old addresses keep working: `#/cook` is
   Today, the list is `#/browse`, `#/classics` leads to it.
4. **The idea card and the dish row say what a cook chooses by:** course,
   cuisine, the reason for the idea (proven, close, in season) and, where
   the data has it, the time band. Not the origin of the data.

## Not decided

Whether the "My dishes" tab and the origin filter of the list should merge
(the notebook still has its own list of own dishes; since 2026-12-23 it is the
tab Mine opens on and begins with the favourites, agent's decision, issue 257); a time band needs data
the dishes do not carry yet (issue 63).

[^owner]: The owner in the session of 2026-12-20.
