# Emptio

Visible name **Shopping List**. The household's shopping list: entries
with a priority, categories that follow the store one is in, shared in
the household, tied to what Culina and Mixtura know about stock.
Knowledge of this part: [docs/index.md](docs/index.md); the
[root rules](../../AGENTS.md) apply.

## Rules

- **The household's order wins.** What a person arranged by hand is
  never changed by the app; the app only proposes.
- **Computed every time**: the order of the list, what a store hides,
  counts and proposals.
- The engine's rules run through `packages/engine/src/index.ts`; what
  two apps write to the list is in the [list package](../../packages/list).

## Planning

No milestones ([decision 8](docs/architecture.md#decisions)): each goal
of [docs/roadmap.md](docs/roadmap.md) is an issue with sub-issues. Work
on the lowest open goal; do not start a later one without asking.
