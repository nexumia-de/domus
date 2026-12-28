# The list package (name provisional)

`@nexumia-de/list`: the household's shopping list as every app writes it
(the entry, its record in the collection `list`, the rules for putting
something on it). Used by Emptio, Culina and Mixtura. Knowledge of this part:
[docs/index.md](docs/index.md); the [root rules](../../AGENTS.md) apply.

The folder and npm name are provisional; the owner chooses the name.
It stands in this file, `package.json`, its users' `package.json`, the
root `package.json`, the CI workflow and the lockfile; everything else
says "the list package".

## Rules

- **Pure, no logging, no dependency at run time**, not on hospes either:
  the apps run its plans inside the host package's `localChange`.
- **Only what two apps that write the list need.** Of the categories that
  is the household's own words (rule 4) and nothing else; order, names,
  stores, suggestions and KitchenOwl stay in Emptio; dishes stay in
  Culina, drinks in Mixtura.
- **A rule change changes the household's list** and is the owner's to
  decide; the known weaknesses in
  [rules](docs/rules.md#open-weaknesses) are not changed without the
  owner.
- Test vectors are in `vectors/`; every data set names its source
  (`data/usual-items.json`).

## Before committing

`npm run check` from the root: Emptio, Culina and Mixtura use it.
