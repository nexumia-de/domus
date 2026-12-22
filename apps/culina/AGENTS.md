# Culina

Visible name **Cook's Workbench** ([decision](docs/decisions/app-name.md)).
The daily driver of a cook who wants to get better and more varied and
has ingredients without knowing what goes together
([daily flow](docs/decisions/daily-flow.md)): ideas for today, what fits
with what is at hand, one learning point per dish, a short verdict after
cooking. Dishes are built from a building kit of bases, components and
frames ([building kit](docs/decisions/building-kit.md)); a frame slot may
be a role with a ratio and a choice of ingredients
([frameworks](docs/decisions/frameworks.md)). Knowledge of this
part: [docs/index.md](docs/index.md); the [root rules](../../AGENTS.md)
apply.

## Rules

- **No inventory to keep.** Nothing in the daily flow asks for stock
  with amounts or dates; what is ticked in "I have" or "Cooking now" is
  never written to the stock. The staples ("always there") are the one
  stock the flow reads.
- **No language model in the running app.** Help is scripted: every
  caution, question and explanation names a paper or textbook or is
  marked as a judgement. A model may write content (recipes, pairings),
  which is marked as such. This holds for the data; it is shown one tap
  down ("About this recipe", "Why, and where it comes from", Settings),
  never in lists, idea cards or headers
  ([useful first](docs/decisions/useful-first.md)). A skill marked as
  learned is not taught again.
- **Shipped recipes** are read-only, each with its cuisine. New ones are
  the project's own ([own recipes](docs/decisions/own-recipes.md)):
  modern, every amount, a stated number of persons, read once more by
  another agent, marked as nobody's cooked recipe. Following a named
  source stays possible: amounts as facts, method in our own words, no
  copied text, no bulk import. A missing ingredient is added to the
  catalogue from the USDA data, not worked around.
- **One dish list** for shipped and own dishes with one filter
  ([decision](docs/decisions/one-dish-list.md)); a frame says it is the
  project's composition and each component keeps its source.
- **Not in Culina:** meal plans, a food diary (only the day a dish was
  cooked), a shopping list (Emptio is; Culina hands it what a dish
  lacks).
- **Pairings** come from FlavorDB (CC BY-NC-SA 3.0, so Culina is
  non-commercial), one data file that names source, licence and changes
  ([decision](docs/decisions/flavordb.md)). No data from RecipeNLG.
- **Measured tastes** come from the Wageningen taste database (CC BY-SA
  4.0), one data file of its own built by `tools/wageningen/`, never
  edited by hand ([decision](docs/decisions/wageningen-taste.md)).
- The kitchen rules (mass, baker's percentages, yields) are in Culina's
  engine; what Mixtura needs too moves to materia.
