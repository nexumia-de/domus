---
type: Specification
title: Time of a dish
description: The time band (quick under 30 minutes, medium 30 to 60, long over 60) of every shipped dish and frame in one data file, judged by the project, and the timed minutes the app sums from the steps; shown in rows, idea cards and the dish page, used by the Quick filter and the first craving chip
tags: [time, data, judgement, choosing, daily-helper]
generated: { by: claude-code/sonnet-5.5, at: 2026-12-20 }
sources:
  - id: useful
    title: 'Useful first, decision of the owner of 2026-12-20'
    url: decisions/useful-first.md
  - id: daily
    title: 'Daily flow, answer 3 (time of a dish, issue 63)'
    url: decisions/daily-flow.md
---

# Time of a dish

A cook chooses by time ("what is quick tonight"). The dishes did not carry
one (issue 63); now they do, in two parts.

## The band

`packages/app/data/dish-times.json` maps the id of every shipped dish, base
and frame to `quick` (under 30 minutes from start to plate), `medium` (30
to 60) or `long` (over 60). Waiting a cook must plan (soaking, marinating,
chilling, rising) counts, because it decides whether the dish is possible
tonight. A frame is rated by its slowest part and the number of parts.

- **Origin and status:** written on 2026-12-20 by an AI model from each
  recipe's steps (the timed steps summed, plus a judgement of the untimed
  work). The project's own judgement, no outside source, no licence. **No
  person has timed these dishes.** The file's `note` says so.
- **Test:** `test/dish-times.test.ts` reads every file of `data/classics`
  and `data/frames`; a dish or frame without a band, or a band for an
  unknown id, fails it. A new shipped dish needs its band in the same
  commit.
- **Own dishes** have no band: the model of a dish stores none, and a
  schema change was not made (the owner may decide to add an optional
  field). A kept copy of a shipped dish has the band of its origin.

## The derived time

Where steps carry a time, the dish page adds "N min of timed steps": the sum
of the steps' times (the lower end of a range), rounded up, `activeMinutes`
in `src/dishes/time.ts`. Nothing is asked and nothing stored. It is not
the total time: untimed work and waiting are not in it, which is why the band is
a judgement beside it.

## Where it shows

The dish row says "Quick", "Medium" or "Long", the idea card on Today the
minutes ("under 30 min", "30 to 60 min", "over 60 min") and the dish page both,
"Quick · under 30 min", in its quiet line. From Monday to Friday the ideas hold
back the long dishes ([behaviour](behaviour.md#todays-ideas)). The Dishes filter has the
choice **Quick** (`DishFilter.quick`), and **Quick** is the first craving chip
of Today (`src/dishes/cravings.ts`).
