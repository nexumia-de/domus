# Mixtura

Visible name **Drink Builder** ([decision](docs/decisions/app-name.md)).
A workbench for mixed drinks, with and without alcohol, for people who no
longer need a recipe list: templates with role slots, balance as
numbers, own specs with versions, and what the bottles at hand allow.
Knowledge of this part: [docs/index.md](docs/index.md); the
[root rules](../../AGENTS.md) apply.

## Rules

- **No sync of its own.** Spaces, storages, invites and the sync loop are
  the host package's; Mixtura reads and writes the collection `stock` of
  a space, puts entries into `list` through the list package
  ([on the shopping list](docs/screens-stock-settings.md#on-the-shopping-list-244))
  and starts the host's loop
  ([decision](docs/decisions/stock-in-spaces.md)). The collections are
  shared: keep the fields you do not know.
- **Stock is taps, not bookkeeping**: at hand or not, no amounts.
- **Computed every time**: what can be made, balance, cost and "what
  unlocks the most".
- **Numbers are ranges, not verdicts.** Balance is shown against the
  usual range of a template and never calls a drink wrong
  ([design](docs/design.md#drawing-balance)).
- No data from TheCocktailDB or FlavorDB
  ([existing tools](docs/existing-tools.md)).
