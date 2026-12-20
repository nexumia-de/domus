---
type: Specification
title: Kitchen affinities
description: The project's own table of which ingredients cooks commonly put together (data/affinities.json, 129 ingredients with five or more partners each) and the short curated list per taste of what a pan may still need (data/taste-needs.json); both written by an AI model, checked by no cook, and they rank before the flavour data
tags: [pairing, data, judgement, cooking-now, daily-helper]
generated: { by: claude-code/sonnet-5.5, at: 2026-12-20 }
sources:
  - id: useful
    title: 'Useful first, decision of the owner of 2026-12-20'
    url: decisions/useful-first.md
  - id: flavordb
    title: 'Pairings from FlavorDB'
    url: decisions/flavordb.md
---

# Kitchen affinities

**Why.** FlavorDB's shared flavour compounds rank by chemistry, not by
cooking. For a pan of coconut oil, onions, carrots and mushrooms the old
"Cooking now" said "Milk: strong fit" and, for "nothing sour yet", named
buttermilk, oranges and apples; no cook would say that
([useful first](decisions/useful-first.md)). The ranking is now the cook's
first, and the flavour data a tie-breaker and a weaker last band
([FlavorDB](decisions/flavordb.md)).

## The table of affinities

`packages/app/data/affinities.json`, read by `src/pairing/affinity.ts`.

- **What it is.** For 129 ingredients of the catalogue (vegetables, alliums,
  herbs, spices, fats, dairy, proteins, starches, acids, condiments, fruit)
  five to about fifteen partners that cooks commonly combine with it, by
  catalogue id. A group id stands for itself and everything below it. A pair
  holds in both directions: the file is read both ways, so it need not
  repeat a pair.
- **Where it comes from.** Written by an AI model as the project's
  judgement from general cooking knowledge, from no source, first on
  2026-11-23 and widened on 2026-12-20. **No cook has reviewed it**
  (`reviewedByCook: false` in the header). The header says so; the app shows
  it one tap down, never in a list. The order in a row is the order a cook
  reaches for them: the first partner counts a little more than the last in
  the ranking (`provenStrength`).
- **Tests.** `test/pairing-affinity.test.ts`: every id is in the catalogue,
  no ingredient is paired with itself or twice, at least 120 rows with five
  partners, every pair reads both ways, the header says "written by an AI
  model", "checked by no cook" and the date. What they do not prove: that a
  pair is good.
- **To change it**: edit the file (a row's partners, in order) and keep the
  test green; a pair a cook doubts is removed, not softened.

## How it ranks

[Engine rules](engine-rules.md#pairing-fit-in-bands). A candidate the table
pairs with several of the pan's ingredients is **Strong fit**, with one **Good
fit**; only then the flavour score gives **Might work** (never a stronger
word) or little; the rest is "Everything else". Within a band: more pairs,
then the earlier the table names it, then the flavour score.

## The pan that led to this

Coconut oil, onions, carrots, mushrooms (the owner's pan of 2026-11-27).
Strong fit, first eight: coconut milk, soy sauce, coriander leaves, hot
chili, butter, lemon juice, garlic, ginger. Milk and oranges are "Might work"
at best (`test/cooking-now.test.ts`, and the e2e `cooking-now.mjs` with the
real data, in English and German). I decided that carrot and orange, a real
pairing, stay out of the table: a cook adding orange to this pan is rare.

## What it may still need

`packages/app/data/taste-needs.json`: for sour, salty, savoury, fresh, rich
(fat), sweet, hot and crunchy, six to nine ingredients in the order a cook
would try them (sour: lemon juice, lime juice, vinegar, yogurt, tomatoes,
sour cream; salty: salt, soy sauce, parmesan, miso, anchovy, stock, feta,
olives, capers; and so on). Same status as the table of affinities: written
by an AI model, from no source, unreviewed. The rule (`needHints`): for the
first four tastes nothing in the pan brings (`panEffects`, the
[taste table](taste-effects.md)), the list **ranked** by (a) in the staples,
(b) how many of the pan's ingredients the table of affinities pairs it with,
(c) the order of the list; filtered by "Without meat and fish"; at most
three. A staple is an ingredient set as always there
([stock](behaviour.md)). Test vectors:
`vectors/taste/needs-*.json`.
