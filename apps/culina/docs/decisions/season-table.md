---
type: Decision Record
title: 'Season table: what counts as in season and what has no entry'
description: Decided by an agent on 2026-11-30 by best practice, the owner having delegated such decisions that day. "In season now" means harvested this month, not sold from store; onions, garlic, shallots, imported produce, what grows the year round and fish have no entry; glasshouse crops follow the unheated season; the dish page counts every ingredient line that is not optional and names the table's entry.
tags: [decision, season, data, judgement]
generated: { by: claude-code, at: 2026-11-30 }
sources:
  - '[^issue]: issue 41 of nexumia-de/domus, "Culina: what is in season – a season table, marked as the app''s judgement", written on 2026-11-28'
  - '[^directive]: the owner on 2026-11-30, through the sprint brief: decide by best practice and do not wait for the owner'
---

# Season table: what counts as in season and what has no entry

**Status: decided by an agent on 2026-11-30, for the owner to overrule.**
The owner decided that the table exists, who writes it and for which
region ([daily flow](daily-flow.md))[^issue]; what the issue left open
was decided while building it, by best practice.[^directive]

## Decision

The points and the reason of each are kept in one place, with the table
they shape: [season table, decided while building](../season-table.md#decided-while-building).
In short:

1. Only harvest months are "in season now"; months from store are data
   and are not shown.
2. Onions, garlic and shallots, imported produce, what grows the year
   round, and fish have no entry, so no season.
3. Tomatoes, peppers, cucumbers and aubergines follow the unheated
   season.
4. On the dish page every ingredient line that is not optional counts,
   and the line names the table's entry, each once.

## Why

The line is useful only where it says something: an entry for onions or
a month from store would put it on most dishes for most of the year. The
table says what grows here, not what the shop has.

## How to reverse

Each point is a row of `packages/app/data/seasons.json` (add an entry,
change its months) or one function (`inSeason` in the engine reads
`fresh` only; `seasonNames` in `src/season/dish.ts` drops optional
lines). No stored data depends on any of them.
