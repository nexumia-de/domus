---
type: Concept
title: Rescue - "Something off?" while cooking
description: The sheet of short fixes in the cooking mode (too salty, sour, sweet, bitter, flat, too hot, too thin, too thick, split sauce, burnt bottom, overcooked). Written by the project itself from standard kitchen practice on 2026-12-20, in English and German; no source is cited and nobody has verified it with a professional.
tags: [cooking-mode, rescue, content, judgement]
generated: { by: claude-code/2.1, at: 2026-12-20 }
sources:
  - '[^own]: written by the agent as the project'
  - id: own
    title: "The project's own judgement of standard kitchen practice, 2026-12-20; not copied from a book or a site"
---

# Rescue - "Something off?"

One data file, `packages/app/src/cooking/rescue-data.ts` (header fields `origin`
`project-own-judgement`, `written` 2026-12-20). Eleven cases, each with two or three
concrete lines in English and German; the sheet (`src/screens/cook-rescue.ts`) shows them,
one disclosure per case, and no origin line (provenance is here and in the file, one tap
down: [useful first](decisions/useful-first.md)).

Rules the text follows: sound standard practice only; nothing unsafe. A burnt bottom is not
scraped: heat off, the unburnt part goes into a clean pot. Dry or overcooked food is never
"cooked a bit more". Fixes that only mask (acid and sugar against salt) say so.

Pinned by `test/rescue.test.ts` (count, languages, two or three lines, the burnt case) and
`e2e/cooking-tools.mjs`. Not verified: by a professional cook; the advice is the agent's
own, a cook may know better.
