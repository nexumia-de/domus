---
type: Decision Record
title: Measured tastes from the Wageningen taste database
description: Decided by the owner on 2026-12-04 in issue 112, option (a). The taste-effect table takes the measured sweet, sour, bitter, umami and salt values of the Wageningen taste database for the foods it covers, in a data file of its own under the dataset's licence, CC BY-SA 4.0, with attribution and the changes noted. Built on 2026-12-08 - 42 foods, the engine rule (bounds 13 and 33), the line in "What it may still need".
tags: [decision, taste, data, licences, wageningen, measured]
generated: { by: claude-code/opus-5.5, at: 2026-12-08 }
sources:
  - id: issue
    title: 'Issue 112: Culina: use the Wageningen taste database for the taste-effect table? (CC BY-SA 4.0)'
    url: https://github.com/nexumia-de/domus/issues/112
  - id: dataset
    title: 'Mars M, de Graaf C, Teo PS, van Langeveld A. Taste, Fat and Texture Database - taste values Dutch Foods, version 1.0, DANS Data Station Life Sciences, 2020. Dataset record, README and explanation PDF read on 2026-12-08'
    url: https://doi.org/10.17026/dans-xst-ughm
  - id: survey
    title: 'Survey of free sources, section 8 of the source books (issue 32)'
    url: ../source-books.md#8-survey-of-free-sources-reachability-and-licence-2026-12-02-issue-32
---

# Measured tastes from the Wageningen taste database

**Status:** decided by the owner on 2026-12-04 in issue 112[^issue]:
"(a) - use the Wageningen values in their own data file under CC BY-SA
4.0, with attribution and changes noted." Built on 2026-12-08.

## Context

The [taste-effect table](../taste-effects.md) was written by an AI model
from no measurement. The survey of issue 32[^survey] found one public
source of measured tastes: a trained panel at Wageningen University rated
627 foods of the Dutch market for sweet, sour, bitter, umami, salt and
fat sensation[^dataset]. Its licence is CC BY-SA 4.0, and Culina's other
data are CC BY-NC-SA ([licence of the sources](sources-licence.md));
CC BY-SA 4.0 does not list CC BY-NC-SA as compatible.

## Decision

1. **Measured values replace judged ones** for the foods the dataset
   covers, taste by taste: sweet, sour, bitter, umami and salt. Every
   other effect of an entry (hot, fresh, fat, crunchy, creamy, colour)
   stays the table's judgement.
2. **One file of its own under CC BY-SA 4.0**,
   `packages/app/data/taste-measured.json`, apart from the project's own
   table (AGPL-3.0-or-later). It names the dataset, its creators, DOI and
   licence, carries the attribution, and says what was changed (which
   rows were kept, which columns left out, that no value was changed).
3. **The app says it** where a hint rests on it: the section "What it may
   still need" names the measured foods, the panel, the dataset and its
   licence, and calls the rest the app's judgement.

Not legal advice; the reading of the licence is the agent's, as in the
issue.

## Built (2026-12-08)

- 42 of the 627 rows, each matched to an entry of the table by the
  project's rule (`tools/wageningen/matches.json`: the same food, raw
  where measured raw, otherwise cooked with nothing added; a group only
  where the foods below it taste alike). The details and what nobody
  verified: [taste effects](../taste-effects.md#measured-values).
- The engine's rule `withMeasured` with the bounds 13 (low) and 33
  (high), the positions of the panel's first two reference solutions.
- Fat sensation is kept in the file but not read: the panel rates honey
  (29) and bananas (24) above the bound, so it is not the table's `fat`
  (a fat ingredient).

## Not decided here

- Foods finer than an entry of the table (mozzarella, cod, olive oil,
  courgette): they would add rows, not replace them; left for
  [issue 178](https://github.com/nexumia-de/domus/issues/178).
- Whether a commercial variant could ship this file: CC BY-SA allows
  commercial use, so it is not among what such a variant would drop
  ([licence of the sources](sources-licence.md#what-it-means-for-a-later-commercial-variant)).

[^issue]: Issue 112 of nexumia-de/domus, the owner's comment of 2026-12-04.

[^dataset]: DOI 10.17026/dans-xst-ughm, version 1.0, licence CC BY-SA 4.0 (dataset record).

[^survey]: [Source books](../source-books.md), section 8.
