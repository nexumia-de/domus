---
type: Specification
title: The learning path (Skills)
description: How Culina groups its techniques into five stages, derives learned, practised in n dishes and new per skill from the learned marks and the cooked dishes, and picks the skill to practise next with up to three dishes; nothing is stored but the learned mark
tags: [skills, learning, derivation, daily-helper]
generated: { by: claude-code/sonnet-5.5, at: 2026-12-20 }
sources:
  - id: useful
    title: 'Useful first, decision of the owner of 2026-12-20'
    url: decisions/useful-first.md
---

# The learning path (Skills)

The owner's goal is a cook who gets better as well as one who always knows what
to cook ([useful first](decisions/useful-first.md)). The techniques existed as a
list; this makes them a path.

- **Stages** (`packages/app/src/skills/stages.ts`): Knife and prep (4), Heat (9),
  Wet cooking (11), Sauces and emulsions (6), Doughs and baking (11) = the 41
  shipped techniques; inside a stage the easier first. The grouping and the
  order are the project's judgement, written by an AI model and read by no
  cook. `test/skills-path.test.ts` fails when a technique is in no stage or in two.
  The brief's "Seasoning and tasting" is not a stage: no shipped technique is
  about it.
- **Per skill** (`src/skills/path.ts`, pure): learned (the stored mark, the only
  thing stored), practised in n dishes (the cooked dishes whose steps name the
  technique, each dish once: the app keeps one cooked day per dish, so "n times"
  would be false), or new.
- **Progress** of a stage: the skills learned or practised over all of them.
- **Next:** see [behaviour](behaviour.md#skills-the-learning-path-2026-12-20).
  Dishes: quick first (the [time band](dish-times.md)), then never cooked, then by name.
- **Not verified:** that the order suits a real beginner; own dishes count
  through their steps' techniques only where their steps name one.
