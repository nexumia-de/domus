---
type: Specification
title: Engine rules
description: The rules of the shopping list as pure functions - the sort key of a name, order at home, order in a store, what a store hides, the category of a new entry, adding what is already there - stated exactly, and the rules of later goals (route proposal, hand-over, offers) in outline.
tags: [engine, rules, order, priority, categories, stores]
generated: { by: claude-code/2.1.327, at: 2026-11-18 }
---

# Engine rules

Every rule is a pure function of `packages/engine`, reached through
`src/index.ts`, with worked examples in `packages/engine/vectors/`
([vector format](vectors.md)). Time and ids come in as input. The
entities are in the [data model](data-model.md). The sort key and rules
4 and 5 are in the shared list package since 2026-11-24, unchanged,
because Culina puts entries on the list by them too
([rules of the list](../../../packages/list/docs/rules.md)); their headings stay here so
that links keep working.

Rules 1, 4 and 5, the order of the categories and what the add field
offers are built and have vectors; 2 and 3
are stated exactly and built in Goal 3; 6 to 8 are outlines that are
completed when their goal starts.

# The sort key of a name

In the list package: [the sort key of a name](../../../packages/list/docs/rules.md#the-sort-key-of-a-name).

# The order of the categories

The starting order without the categories the household hid, then the
household's own by the sort key of their name and then by id, then
`other`, which is always there and always last (`categoryOrder`).

# 1. Order at home

Input: entries and the order of the categories.

1. Open entries come first, sorted by: priority (`now`, `soon`,
   `sometime`); position of the category (a category that is not in the
   order counts as `other`); sort key of the name; id.
2. Bought entries follow, the latest `bought.at` first, then id.

# 2. Order in a store

Input: entries, a store, the order of the categories.

Only open entries that are not [hidden](#3-hidden-in-a-store), sorted
by: position of the category in the store's `route` (categories not in
the route after it, in the home order of categories); priority; sort
key of the name; id.

# 3. Hidden in a store

An open entry is hidden in a store when its category is not in the
store's `carries` and is not `other`, or when the store's id is in the
entry's `notAt`. The result names the hidden entries, so the app can
show their count.

# 4. Category of a new entry

In the list package: [rule 4](../../../packages/list/docs/rules.md#4-category-of-a-new-entry),
with the household's own words and the usual items. Emptio passes the catalogue's match of a name
that has an ingredient id as that ingredient with the category `other`
([putting something on the list](../../../packages/list/docs/rules.md#putting-something-on-the-list)).

# 5. Twice the same

In the list package: [rule 5](../../../packages/list/docs/rules.md#5-twice-the-same), and
its [open weaknesses](../../../packages/list/docs/rules.md#open-weaknesses) for a hand-over
from a recipe.

# What the add field offers

Input: the typed text and the household's entries, open and bought
(`suggest`). Each thing once ([twice the same](#5-twice-the-same)), with
the name and category of its latest entry; it counts as open when one
of its entries is. Names whose sort key starts with the key of the text
come first, then names with a word that starts with it, then names that
contain it; inside each group by sort key. An empty text gives nothing.

# An amount typed before the name

Input: the typed text and the names of the household's entries
(`splitAmount`). The amount is what stands in front, as typed, with
single spaces:

1. a number followed by a unit or a word that counts, German or English
   ("2 kg", "500g", "1½ l", "2-3 Pfund", "3 x 500 g", "3x",
   "2 Packungen", "2 Pck."); an "of" after it belongs to neither;
2. a number alone, only when the rest is the name of an entry the
   household has, or one word that means a
   [usual item](categories.md#usual-items): "6 eggs" are six, but "7 Up",
   "5 Minuten Terrine", "2 in 1 shampoo" and "60 Watt Glühbirnen" are
   names.

What is left is the name; where nothing would be left, or it does not
start with a letter or digit ("2 head & shoulders"), the whole text is
the name. An amount after the name is not read. The words that count are
a list in `src/amount.ts`, written by the project. A name that starts
like an amount ("2 cup noodles") is read wrongly; the amount field shows
it before Add, and clearing it keeps the name.

# 6. Route proposal

Outline (Goal 3). From the entries ticked in one store in one visit, in
the order of `bought.at`: where the categories of two entries were
visited in the opposite order to the route, propose to move the later
category. A route with `routeEdited` is only proposed to. To settle:
how many visits must agree, and how single stray ticks are ignored.

# 7. Hand-over

Outline (Goal 4). In: the missing ingredients of a recipe become
entries with a `recipe` origin, each through rules 4 and 5. Since
2026-11-24 Culina writes them itself into the collection `list` of the
space it uses, through the list package's `planAdds` (no screen offers
it yet; [Culina's behaviour](../../culina/docs/behaviour.md#handing-what-a-dish-lacks-to-the-shopping-list)):
all apps are on one address and write the shared collections directly
([decision](../../../docs/decisions/one-origin-spaces-storages.md)), so
no link between the apps is needed. Out: bought entries with an
ingredient id become proposed stock records of the space; not built.

# 8. Raised by an offer

Outline (Goal 6). Where the household switched this on, an open entry
at `soon` or `sometime` that matches an offer of the store one is in
is treated as `now` in [rule 2](#2-order-in-a-store) and marked with
the offer; the stored priority does not change. To settle: how an offer
is matched to an entry.
