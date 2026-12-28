---
type: Specification
title: Engine rules for amounts, scaling, baker's percentages and ratio templates
description: The unit table with exact factors, conversion and its errors, the explicit rounding step, scaling by weight with its cautions, baker's percentages and hydration (issue 8), and ratio templates with derivatives, family queries, the range check, scaling from an anchor, salt by basis and the seed templates with their source rows (issue 9), and components with yield, nesting, edible portion and portions (issue 10), and cross-record validation of the model with named findings (issue 36), and the fit of every catalogue ingredient with a pan in bands (issue 18 of nexumia-de/domus).
tags:
  [
    engine,
    units,
    conversion,
    scaling,
    bakers-percentage,
    hydration,
    rounding,
    ratio-templates,
    salt,
    range-check,
    components,
    yield,
    edible-portion,
    portions,
    validation,
    references,
    cycles,
    pairing,
    fit,
  ]
generated: { by: claude-code/2.1.326, at: 2026-11-18 }
sources:
  - id: yardpound
    title: 'National Bureau of Standards: Refinement of values for the yard and the pound, Federal Register 24 (128), p. 5348, 1959-07-01 (F.R. Doc. 59-5442): "1 pound (avoirdupois) = 0.453 592 37 kilogram"; read 2026-11-18'
    url: https://www.govinfo.gov/content/pkg/FR-1959-07-01/pdf/FR-1959-07-01.pdf
  - id: nist
    title: 'NIST Handbook 44 (2026), Appendix C, General Tables of Units of Measurement: 1 gallon = 231 cubic inches = 128 fluid ounces; 16 ounces = 1 pound; 1 inch = 2.54 centimeters (exactly); 1 cup, measuring = 8 fluid ounces (exactly); 1 tablespoon, measuring = 3 teaspoons (exactly) = 1/2 fluid ounce (exactly); read 2026-11-18'
    url: https://www.nist.gov/system/files/documents/2025/12/30/appc-26-HB44-20251222.pdf
  - id: wm1985
    title: 'Weights and Measures Act 1985 (c. 72), Schedule 1, Part IV, Measurement of Capacity, imperial units: "Gallon = 4.546 09 cubic decimetres. Quart = 1/4 gallon. Pint = 1/2 quart. Gill = 1/4 pint. Fluid ounce = 1/20 pint."; read 2026-11-19'
    url: https://www.legislation.gov.uk/ukpga/1985/72/schedule/1
  - id: chef
    title: 'How chefs work, Operations: scaling goes by weight; cooking time and salt do not scale linearly'
    url: chef-practice.md#operations
  - id: vectors
    title: Test vector format
    url: vectors.md
  - id: ratios
    title: Ratios and salt percentages checked against sources
    url: ratios.md
  - id: datamodel
    title: Data model, ratio template
    url: data-model.md#ratio-template
  - id: yield
    title: 'Basic Kitchen and Food Service Management (BC Cook Articulation Committee, BCcampus; CC BY 4.0), chapter 3 "Food Costing", section 3.2 "Yield Testing" (AP, EP, yield percentage, factor; read 2026-11-18 on workforce.libretexts.org, the same book on opentextbc.ca answers 403)'
    url: https://workforce.libretexts.org/Bookshelves/Food_Production_Service_and_Culinary_Arts/Basic_Kitchen_and_Food_Service_Management_(BC_Campus)/03%3A_Food_Costing/3.02%3A_Yield_Testing
---

# Engine rules for amounts, scaling and baker's percentages

What the engine in `packages/engine/src/amounts`, `scale`, `bakers`,
`ratios`, `salt`, `components` and `yields` does, in the order a cook meets it. All functions are pure; a function
that can fail returns `{ ok: true, … }` or `{ ok: false, error: { code,
… } }`, never throws and never returns NaN. The engine rounds nowhere
except in [the output step](#rounding).

# Units and factors

The table is data: `packages/engine/data/units.json`. Its ids are those
of `amountUnit` in `common.schema.json`; a test fails if they differ.
The base of mass is the gram, of volume the millilitre.

Old measures of the sources are a second table,
`packages/engine/data/source-units.json` (`pr-pfund`, `pr-loth` and
`pr-quart`, the Prussian pound, Loth and Quart of the ordinance of 16 May
1816, each with its source, [Davidis 1849](davidis-1849.md#the-units)). It
is read only for the source amounts of a classic (`resolveSourceUnit`,
after `units.json` and before the classic's own `units`); it is not part of
`amountUnit`, so no stored amount, editor or exchange file can carry these
ids. A classic that defines one of these words itself is refused
(`unit-shadows`).

| Unit        | Kind   | Factor to base | Definition                                          |
| ----------- | ------ | -------------- | --------------------------------------------------- |
| `g`         | mass   | 1              | canonical                                           |
| `kg`        | mass   | 1000           | SI prefix                                           |
| `lb`        | mass   | 453.59237      | 0.45359237 kg exactly[^yardpound]                   |
| `oz`        | mass   | 28.349523125   | lb / 16                                             |
| `ml`        | volume | 1              | canonical                                           |
| `l`         | volume | 1000           | SI                                                  |
| `cup`       | volume | 236.5882365    | 231 · 2.54³ / 16 ml: US gallon / 16[^nist]          |
| `tbsp`      | volume | 14.78676478125 | cup / 16                                            |
| `tsp`       | volume | 4.92892159375  | tbsp / 3                                            |
| `imp-quart` | volume | 1136.5225      | imperial gallon / 4[^wm1985]                        |
| `imp-pint`  | volume | 568.26125      | imperial quart / 2                                  |
| `imp-gill`  | volume | 142.0653125    | imperial pint / 4                                   |
| `imp-floz`  | volume | 28.4130625     | imperial pint / 20                                  |
| `count`     | count  | 1              | a piece; its mass is the ingredient's `unitWeightG` |

`cup`, `tbsp` and `tsp` are **US customary**, derived exactly from
1 US gallon = 231 cubic inches and 1 inch = 2.54 cm; there is no metric
cup. Both source documents were read on 2026-11-18 (the definitions are
quoted in the source list). The handbook's own millilitre figures for
cup, tablespoon and teaspoon (237, 15, 5) are rounded to the nearest
millilitre; the table here keeps the exact values that follow from the
definitions, and `test/units.test.ts` recomputes them.

`imp-quart`, `imp-pint`, `imp-gill` and `imp-floz` are the **imperial (UK)**
units of capacity, from 1 imperial gallon = 4.546 09 cubic decimetres, quart
= 1/4 gallon, pint = 1/2 quart, gill = 1/4 pint, fluid ounce = 1/20 pint
(Weights and Measures Act 1985, Schedule 1, Part IV, read 2026-11-19). They
have their own ids so that they never clash with the US `cup`, `tbsp` and
`tsp`, and `oz` stays the mass. There is no imperial tablespoon: the Act does
not define one. Imperial pint and fluid ounce are not the US ones (a US pint is
two cups, 473.176473 ml); a dish that follows an English source uses these
ids. The table has no densities and no unit weights:
those belong to an ingredient and carry their own source.

**Words that are no unit of the table** (since 2026-11-23, issue 40): the reader of
written amounts (Cooklang quantities and the recipe import's `amount`) gives a word
a size only from a named source in `data/unit-words.json`, the one place for it; none
has one yet. `EL`, `TL`, `Prise`, `Msp.`, `Becher` and `Päckchen` stay open, like "to
taste", their words in the line's note. They are not unit ids: the schemas, the
stored records and the conversions are unchanged
([exchange](exchange.md#unit-words-without-a-table-unit)).

# Conversion and its errors

`toGrams(amount, facts?)` and `convert(amount, toUnit, facts?)`. `facts`
is `{ densityGPerMl?, unitWeightG? }` of the ingredient.

- Within one kind (mass, volume, count) the table alone decides; no
  facts are needed.
- Mass and volume need `densityGPerMl`; mass and count need
  `unitWeightG`; volume and count need both (the way goes through mass).
- A value that is not finite or not above 0, and facts that are not,
  give `invalid-value` (with `field`).

| Code                | When                                                                             |
| ------------------- | -------------------------------------------------------------------------------- |
| `invalid-value`     | value, density or unit weight not finite or not above 0                          |
| `unknown-unit`      | the unit is not in the table                                                     |
| `needs-density`     | volume and mass, no density (also volume and count, only density missing)        |
| `needs-unit-weight` | count and mass, no unit weight (also volume and count, only unit weight missing) |
| `not-convertible`   | volume and count with neither fact; `missing` lists both                         |

The engine never guesses a density or the weight of an egg.

# Rounding

`roundMass(g, stepG)` is the explicit output step: the nearest multiple
of the step, halves away from zero. Method: `g / step` is trimmed to 12
significant digits before rounding, so a tie as a decimal (2.675 at step
0.01, which binary arithmetic stores just below the tie) is a tie and
gives 2.68; the multiple is trimmed to 15 digits so that 27 · 0.1 is
2.7. Errors: `invalid-value`, `invalid-step`.

`displayStep(g)` is the default step: 0.1 g below 10 g, otherwise 1 g.
**Assumption, unverified**: household scales read 1 g and precision
scales 0.1 g; no source says so. The caller may pass any step to
`roundMass`.

**Pieces and household measures for display.** Two more display rules,
stated once here and used by every screen that shows such an amount; they
change only what is shown, never a stored or derived number, and the sums
and the nutrition keep the exact figures:

- `roundPieces(count)`: a piece count below one to the nearest quarter
  (`PIECE_STEP_BELOW_ONE` 0.25), from one to the nearest half (`PIECE_STEP`
  0.5); below an eighth the shown count is 0, which the screen writes as "a
  little" (an eighth itself rounds up, ties away from zero). `exact` is false
  where the shown count differs from the count; the screens do not write the
  exact count of a piece beside it.
- `roundMeasure(ml, measure)`: a volume in a household measure (`tsp`,
  `tbsp`, `cup`, the US sizes of the unit table) to the nearest quarter, at
  least a quarter (`MEASURE_STEP` 0.25), with `exact` as above (the screen
  writes the millilitres beside where it is false: "¼ tsp (1.6 ml)").
  `exact` allows a relative difference of 1e-8, below the 10 significant
  digits a derived amount carries.
- `householdMeasureOf(ml)`: the household measure whose size equals a
  source word's size (to 10 significant digits), so a classic's
  "tablespoonful" taken as the US tablespoon is shown in tablespoons.
- **Assumption, unverified**: a cook takes a quarter of a piece below one
  and halves from one (an onion, a lemon), and measuring spoons and cups come
  in quarters; no source says so.

Both round through `roundMass`; nothing else in the engine rounds.
Vectors: `round-pieces-*`, `round-measure-*`, `household-measure-*` in
`vectors/units/`.

# Scaling by weight

Three ways, all returning `factor`, the `lines` (amounts keep their own
unit), `unscaled` and `cautions`:

- `scaleByFactor(lines, factor)`: every amount times the factor in its
  own unit; no facts needed.
- `scaleToTotal(lines, targetG, factsById)`: every measured line goes to
  grams, factor = target / total.
- `scaleFromLine(lines, lineId, have, factsById)`: factor = what the
  cook has / the line's amount. In the same unit the plain ratio of
  values is used and no facts are needed.

Percent lines (baker's percentage of a base) and lines without an amount
("salt to taste") are never changed and are listed in `unscaled` with
reason `percent` or `no-amount`. Errors: `invalid-factor`,
`invalid-target`, `invalid-value`, `zero-total` (no measured line),
`percent-line` (in the two weighing functions), `no-amount`,
`unknown-line`, and `cannot-convert` whose `cause` is the conversion
error; each names the line in `lineId` where one is meant.

**Cautions.** Cooking time and salt do not scale linearly[^chef]. The
engine adjusts neither; it returns flags:

- `time-not-linear` whenever the factor is not 1;
- `salt-not-linear` as well when a line has a role in `saltRoles`
  (default `['salt']`).

How much to change a time or a salt amount is a cook's decision (salt
from a percentage is [below](#salt-by-basis); times are out of scope).

# Baker's percentages

`bakersPercent(lines)`: lines are `{ id, g, role? }`. The flour is the
summed mass of all lines whose role is the base role (default `flour`),
so several flours together are 100 %. Each line is `100 · g / flour`;
`totalPct` is the dough over the flour. A flour mass of 0 gives
`no-base`; a negative or non-finite mass gives `invalid-value`; a
repeated id gives `duplicate-id`.

`fromBakersPercent(formula, target)`: formula lines are `{ id, pct,
role? }`, target is `{ doughG }` or `{ flourG }`. The base lines must
add up to 100 within 1e-9 (`base-not-100` with `basePct`, `no-base` when
there is none). Flour = dough / (sum of all percentages / 100); each
line is `pct / 100 · flour`. Percentages to grams and back is the
identity within floating-point error; a test checks it.

# Hydration

`hydration(lines)`: water mass over flour mass, in percent. What is
counted:

- flour: lines with the base role (default `flour`);
- water: lines whose role is in `waterRoles` (default `['water']`);
- a line with a recorded `composition { flourG, waterG }` (a preferment
  such as a poolish or a soaker; `flourAndWater` computes it from the
  preferment's [expansion](#components)) adds its own
  flour and water instead of its `g`;
- a line flagged `component` **without** composition is on neither side;
  its id is returned in `notCounted`, so the result says what it left
  out;
- everything else (salt, yeast, fat, sugar) is on neither side.

Milk, eggs, oil and the like count **only if the caller gives them a
water role**: the engine does not know the water content of any
ingredient and derives none. Flour 0 gives `no-base`. In the lean dough
of [the vector format](vectors.md) the hydration equals the water line's
percentage.

# Ratio templates

`src/ratios/`, issue 9. A template is stored as in
[the data model](data-model.md#ratio-template)[^datamodel]: a root has
`parts` (role, parts above 0, optional `range`), a derivative has
`parentId` and `changes` (`add`, `set`, `remove`, `swap`). Everything below is
pure and returns `{ ok, … }`; the errors of this chapter are about
template **data**, never about a recipe.

## Resolving a derivative

`resolveTemplate(templates, id)` walks `parentId` to the root and applies
each derivative's `changes` in order from the root down. It returns the
effective template: `parts` (role, parts, `range`, `ingredientClass`),
`anchor` and `lineage` (root first, this id last).

- Roles keep the root's order; an added role goes last; removing a role
  and adding it again puts it last.
- A range stays with its part to every descendant. A `swap` sets
  `ingredientClass` and keeps parts and range.
- `add` puts a new role last, with parts and an optional `range`.
- `set` gives an existing role new parts and an optional `range`. It
  keeps the role's `ingredientClass` and its place in the order. A range
  belongs to the parts it was sourced for: when `set` gives none, the
  inherited range is dropped, not kept. `set` works on a role added by
  an earlier derivative or change, and a later derivative may `set`
  it again. `set` of a role that is not there (unknown, or removed
  earlier) is `unknown-role`.
- The anchor is the nearest `anchor` from the template up to the root.
  If that role is not among the effective parts, the error is
  `anchor-removed`.

| Code                     | When (fields besides `code`)                                                                                |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `duplicate-id`           | two templates in the set share an id (`templateId`); checked first, whatever the id                         |
| `unknown-template`       | the id asked for is not in the set (`templateId`)                                                           |
| `unknown-parent`         | a `parentId` is not in the set (`templateId`, `parentId`)                                                   |
| `cycle`                  | the parents lead back to a template (`path`: ids from the start to the first repeat, which ends it)         |
| `not-root-or-derivative` | not (`parts` and no `parentId`, `changes`) and not (`parentId`, `changes`, no `parts`) (`templateId`)       |
| `invalid-parts`          | parts not finite or not above 0, in a root, an `add` or a `set` (`templateId`, `role`)                      |
| `invalid-range`          | `min` above `max`, or a bound not finite or negative, in a root, an `add` or a `set` (`templateId`, `role`) |
| `duplicate-role`         | a root names a role twice (`templateId`, `role`)                                                            |
| `role-exists`            | `add` of a role that is already there (`templateId`, `role`)                                                |
| `unknown-role`           | `remove`, `swap` or `set` of a role that is not there (`templateId`, `role`)                                |
| `anchor-removed`         | the effective anchor is not a role (`templateId`, `role`)                                                   |

Only the chain of the template asked for is checked, apart from
`duplicate-id`.

## Family tree

By the `parentId` links, ids in input order: `templateChildren` (direct
children), `templateSiblings` (same parent, without itself; a root has
none), `templateAncestors` (nearest first, up to the root; the result
can be `cycle`, `unknown-template` or `unknown-parent`, with the same
`path` as above).

## Range check

`checkRatio(template, amounts, { anchor? })`: `amounts` are grams by
role. The anchor is the option or else the template's. The amounts are
scaled so that the anchor has its template parts: `parts = g · anchor
parts / anchor g`. Per template role, in template order, the result has
`parts`, `templateParts`, `deltaParts` (actual minus template),
`sharePct` (of the sum of all amounts given, extra roles included),
`templateSharePct` and, **only when the template gives a range for the
role**, `range`, `position` and `distance`:

| Position | Condition             | Distance (in parts) |
| -------- | --------------------- | ------------------- |
| `below`  | parts < `min`         | `min` − parts       |
| `within` | `min` ≤ parts ≤ `max` | 0                   |
| `above`  | parts > `max`         | parts − `max`       |

A role of the template with no amount has 0 parts and is also in
`notUsed`; a given role the template lacks is in `extra`. Parts, deltas
and distances are trimmed to 12 significant digits (as in
[rounding](#rounding)), so a value that is on a bound in decimals is on
it. Errors about the input: `no-anchor`, `unknown-anchor`,
`anchor-not-measured` (the anchor amount is absent or 0),
`invalid-value` (an amount not finite or negative, or a result that
overflows; with `role`).

**No verdicts.** Numbers are ranges, not verdicts: no function, field or
message says that a recipe is wrong, invalid or failed, or that
something is missing. A cook may leave a range on purpose; the app shows
the position, nothing more. A test searches the results for such words.
**Ranges are never invented**: where a source gives one ratio and no
range, the template has none and the check reports the deviation only.

## Scaling from an anchor and percentages

`scaleFromAnchor(template, role, g)`: `g_role = g · parts_role / parts of
the weighed role`; errors `unknown-role`, `invalid-value`.
`templatePercent(template)`: `parts / anchor parts · 100` per role, the
anchor 100; `no-anchor` when the template has none. Ratio and baker's
percentage are the same mechanism (parts 5 : 3 is flour 100, water 60).

Not in the engine yet: matching a recipe against all templates to find
candidates (materia's `matchTemplates`) is a later adapter once
ingredients and their roles exist.

# Salt by basis

`saltFor({ basis, pct, foodG?, waterG? })` in `src/salt/percent.ts`; the
basis is part of every salt percentage ([ratios](ratios.md)[^ratios]):

- `food`: salt = food · pct / 100;
- `water`: salt = water · pct / 100;
- `brine` (pct is salt per 100 of salt plus water): salt = water · pct /
  (100 − pct).

It returns `saltG` and `totalG` (food or water plus the salt). Errors:
`basis-needs-food`, `basis-needs-water`, `invalid-value` (a mass not
finite or negative), `pct-out-of-range` (not finite, negative, or at
least 100 on `brine`). Which percentage is usual for a use stays in
[ratios](ratios.md); the engine holds none.

# Seed templates

`data/templates.json`, read by `SEED_TEMPLATES`, each valid against
`template.schema.json`. **Rule:** only rows of [ratios](ratios.md)[^ratios]
with status confirmed or corrected, read as page or book (not excerpt
only), that are parts by weight or a baker's percentage. `source` names
the section, the row, its status and the source title, a pointer into the
repository that the app never shows; a test checks the prefix `docs/ratios.md`,
unique ids and that each resolves. `references` (author, title, page where the
data has it) is what a ratio card shows as its source. A range is
there only where the row gives one. `anchor` (the first role, egg for
custard, oil for the vinaigrette) is a choice for the percentages, not a
number from a source. Two seed templates are derivatives that change
parts with `set` (issue 51): `roux-whole-butter` varies `roux` (flour 1,
fat 1; no range, so the roux range is dropped) and
`bread-dough-bakers-percent` varies `bread-dough-ratio` (flour 100, water
60 by `set`, yeast 3 and salt 2 with range 1.8–2 by `add`). Pizza dough
and ciabatta stay roots. `test/seed-templates-pinned.test.ts` pins all
12 resolved seed templates (parts, ranges, anchor, lineage).

| Template id                  | Row                               | Numbers                                                  |
| ---------------------------- | --------------------------------- | -------------------------------------------------------- |
| `bread-dough-ratio`          | Bread dough                       | flour 5, water 3                                         |
| `bread-dough-bakers-percent` | Bread dough (note) and Bread salt | flour 100, water 60, fresh yeast 3, salt 2 (range 1.8–2) |
| `pasta-dough`                | Pasta dough                       | flour 3, egg 2                                           |
| `pie-dough`                  | Pie dough                         | flour 3, fat 2, water 1                                  |
| `cookie-dough`               | Cookie dough                      | flour 3, fat 2, sugar 1                                  |
| `pound-cake`                 | Pound cake                        | flour, fat (butter), sugar, egg 1 each                   |
| `vinaigrette`                | Vinaigrette                       | oil 3, acid 1                                            |
| `roux`                       | Roux (corrected)                  | flour 3, fat 2 (clarified butter)                        |
| `roux-whole-butter`          | Roux (corrected)                  | flour 1, fat 1 (whole butter)                            |
| `free-standing-custard`      | Custard                           | liquid 2, egg 1                                          |
| `neapolitan-pizza-dough`     | Pizza hydration, Pizza salt       | flour 100, water 55.6, salt 2.95 (range 2.8–3.1)         |
| `ciabatta-stiff-biga`        | Ciabatta hydration (book part)    | flour 100, water 73, salt 2                              |

Choices where the row leaves room: the pizza salt row gives only the
range 2.8–3.1 %, so the part is its **midpoint**, 2.95, the one number
here that is arithmetic and not a source figure; pizza water is the
row's 1000 / 1800 = 55.6 %. The ciabatta range 73–76 % is **not** used,
because 76 % is from an excerpt only; 73 % and the salt 2 % are Hamelman's
(book). The pie-dough blog recipe's 2–4 oz water per 12 oz flour is a
recipe, not a range of the ratio, so pie dough has none.

**Not seed templates, and why:**

- Salt rows (soups and sauces, ferments, wet brine, pasta water): basis
  is percent of food, brine or water, not parts or baker's percent of a
  template; they belong to `saltFor`. Pasta water is also excerpt only.
- Pizza hydration 60–65 % and ciabatta 75–85 %: unverified.
- Extra lines of Ruhlman's list in ratios.md (biscuit dough, thickening,
  beurre manié): no row with status and read.
- Fermentation data (NCHFP): volumes, not parts by weight.

**Mother sauces: none included.** [How chefs
work](chef-practice.md) names béchamel, velouté, espagnole, hollandaise
and tomato, but [ratios](ratios.md) has no sourced row for the structure
of any of them. Only the roux row exists, and it is the thickener, not a
sauce. Nothing was recalled or invented; a sourced row first, then a
template with derivatives.

# Components

Code: `src/components/`. A component is a recipe with its own output
weight; the engine takes the stored record as is (`id`, `percentBase`,
`lines`, `yield`; the rest is ignored). Everything below is derived from
the stored amounts every time; nothing is stored back. materia's
`resolvePrepared` walks prepared ingredients measured in ml inside the
ingredient tree; Culina's components are separate records measured by
mass, so the walk here is Culina's own until materia's prepared lines are
measure-neutral.

## Line grams

`componentLineGrams(component, factsByIngredient)` gives the grams of
every line of one component, in line order, with `unmeasured` (the
indexes of lines without amount: kept, never an error and never guessed),
`unconverted` and `inputG` (the sum of the lines with grams).

- Mass, volume and count go through `toGrams` with the facts of the line's
  ingredient. Where the ingredient lacks the fact the unit needs
  (`needs-density`, `needs-unit-weight`, `not-convertible`: one onion
  without a piece weight, a cup of something without a density) the line
  is listed in `unconverted` as `{ index, cause }` and left out of
  `inputG`, as a line without amount is: one such line never stops the
  component. Any other conversion failure (a value that is not a number
  above 0, an unknown unit) is `cannot-convert` with the `index` of the line
  and the conversion error as `cause`; so is an unconverted line whose role
  is the `percentBase` when percent lines rest on it.
- A `percent` line is its percent of the summed grams of the lines that
  are not in percent and whose role is the component's `percentBase`. It
  is `no-percent-base` when `percentBase` is absent or that sum is 0. A
  formula written entirely in percent therefore has no mass: give it one
  first (`fromBakersPercent` with a target) and enter the grams.
- A line that refers to a component must be a mass or a percent; volume
  and count are `component-needs-mass`, because a component has no
  density, only a yield in grams.
- A percent of 0 or less is `invalid-value`. Every error carries the
  `componentId`.

## Converting lines between weight and percent

`convertComponentLines(component, to, factsByIngredient)` rewrites the
amounts of the lines for the other way of entry; the grams of every line
stay the same, which the vectors check with `componentLineGrams` before
and after. The editor switches between weight and percent with it, so no
app code does that arithmetic.

- `to: 'percent'`: every measured line that is not a base line (role =
  `percentBase`) becomes percent of the summed base grams. Base lines keep
  their amount in whatever mass unit it was entered (several flours add up
  to 100 %), or become grams where they were percent. Without a
  `percentBase`, or with a base that has no mass, it is `no-percent-base`.
- `to: 'weight'`: every percent line becomes grams of the base; the other
  lines are kept as entered, in their unit.
- A line without amount stays without. Errors are those of
  `componentLineGrams`, and `cannot-convert` (with the `index` and `cause`)
  for a line listed in `unconverted`: rewriting needs the grams of every
  measured line (`cannot-convert` for a volume without density,
  `component-needs-mass`, `invalid-value`).
- The new numbers are trimmed to 10 significant digits, so converting
  there and back does not collect binary noise; a number never becomes 0.

Vectors: `convert-lines-*` in `packages/engine/vectors/components/`.

## Expansion

`expandComponent(components, id, factsByIngredient, { outputG })` walks
the tree to the raw ingredients.

- A line that uses g grams of a sub-component takes the fraction
  g / (that sub-component's yield in grams) of the sub-component's own
  expansion, to any depth. Needing 200 g of a sauce that yields 800 g
  takes a quarter of its recipe.
- Without `outputG` the top component is one run as written (`factor` 1).
  With it the amounts are for that much output: factor = `outputG` / the
  component's yield in grams.
- A sub-component, or with `outputG` the top component, without a
  recorded yield is `no-yield` with the `componentId` that lacks it and
  the `path` to it. Nothing is assumed, unless the caller asks with
  `withoutYield: 'input'`: then one run of such a component is taken as
  weighing what goes in (`runGrams`: its lines with grams, a sub-component
  line with the mass used; an input of 0 is still `no-yield`), and its id
  is listed in `unweighed` so the caller can say so. The app asks for it
  where a dish needs an amount of a component (the total list and the cook
  screen use the same rule); the component screen's own scaling does not.
- `cycle` carries the `path` of ids from the start id to the first
  repeated id (`a`, `b`, `a`); `unknown-component` carries the missing id
  and the path; `duplicate-id` the id; `invalid-value` (field `outputG`
  or `yield`) a number that is not finite and greater than 0, or a yield
  that is not a mass. A cycle is looked for before a yield is needed, and
  only below the start id.
- `raw` lists `{ ingredientId, state?, role?, g }` aggregated by
  ingredient, state and role in first-seen order (a component reports its
  own lines first, then its sub-components in line order). The role is the
  one on the line that names the ingredient. `rawG` is their sum. With
  `rawBy: 'line'` (since 2026-11-24) there is one entry per line of the
  tree instead, for rules that count lines (the share of a dish that is
  measured, in the app's character rules).
- A line that names a sub-component without an amount is `unmeasured`,
  unless the caller asks with `withoutAmount: 'run'` (since 2026-11-24):
  then it is one run of that sub-component per run of the component naming
  it, the way a shipped dish counts a component it names; a run taken as
  its input (`withoutYield: 'input'`) then weighs that run too. The app
  asks for it for an own dish's totals, nutrition and characters, together
  with one run of a component slot without an amount at the dish's stored
  portions ([dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24)).
  With `withoutYield: 'input'` a run with a line that cannot be weighed,
  at any depth, is `no-yield` (since 2026-11-24; before, the line was left
  out of the weight), and `notWeighedByLine` (ingredient ids, the app
  passes tap water) makes a component named by mass `no-yield` when its
  run, without a yield, holds one of them. **Open, owner questions:** the
  water rule is too wide (water that stays in, as in a bread dough, a stock
  or a batter named by mass, also makes the run unknown; it fails safe), and
  the narrowed input rule leaves a dish with eggs by the piece unscalable
  while eggs have no piece weight in the notebook (weighing them by the
  group's 44 g, as the characters do, is the proposed next step); see
  [dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24).
  `runWeight(components, id, facts, options)` gives what one run weighs by
  that same rule, so every reader that scales a run on a dish's page
  divides by the same weight.
  **Test:** `test/expand-without-amount.test.ts`.
- `unmeasured` lists `{ path, index, ref }` for lines without amount
  anywhere in the tree, `unconverted` the same with the `cause` for lines
  whose amount lacks a fact to be weighed: the raw amounts then lack them
  and the caller must show that.
- `flourAndWater(raw, { baseRole, waterRoles })` adds up the raw
  ingredients by role (defaults as in [hydration](#hydration)); the
  result is the `composition` of a preferment line for `hydration`, and
  the same call on the top component's expansion gives the total formula's
  flour and water.

## Yield and loss

`componentYield(component, factsByIngredient)` gives `inputG` (the
component's own measured lines; a sub-component line counts with the mass
used), `unmeasured`, `unconverted` and a `yield`: `{ known: true, outputG, lossG,
yieldPct }` with loss = input - output (negative when weight is gained)
and yield % = 100 · output / input, or `{ known: false }` when no yield
is recorded. There is no default and no estimate. `zero-input` only when
a yield is recorded and the input is 0.

`runGrams(component, factsByIngredient, withoutYield?)` is what one run
weighs where it must be scaled: the recorded yield (`weighed: true`), else
with `withoutYield: 'input'` the input (`weighed: false`), else no grams.

# Edible portion

Code: `src/yields/edible.ts`. Yield % = EP / AP x 100 (edible over as
purchased)[^yield]: the book writes "EP weight ÷ AP weight × 100 = yield
%" and calls EP "edible product"; "edible portion" is Culina's name for
the same quantity. `toEdible` is that formula solved for EP, `toPurchased`
solved for AP (the book names no formula for the amount to order, only
that the yield percentage tells "how much raw product to actually order";
the division is derived here). The helpers take the ingredient's already resolved `yields` list
(inheritance in the ingredient tree is a later issue).

- `yieldFor(yields, state)` returns `known: true` with percent and source,
  or `known: false`. An ingredient with no entry for a state is unknown,
  never 100 %. Two entries for one state are `duplicate-state`.
- `toEdible(purchasedG, yields, state)` = purchased · percent / 100;
  `toPurchased(edibleG, yields, state)` = edible · 100 / percent. Without
  a recorded yield both are `unknown-yield` with the state; grams that are
  not finite or negative, or a percent that is not finite and above 0, are
  `invalid-value`. A percent above 100 is allowed (cooked rice). The
  engine holds no yield figures: they come from user entry or sourced
  data.

# Portions

Code: `src/components/portions.ts`. `portionsFromYield(yieldG, portionG)`
gives `portions` (unrounded), `wholePortions` and `remainderG`. The whole
count floors the quotient after trimming it to 12 significant digits, so
0.3 g in portions of 0.1 g is 3 and not 2; the remainder is not negative.
`portionWeight(yieldG, count)` gives the unrounded weight of one portion.
Both need numbers that are finite and above 0 (`invalid-value` with the
field). Rounding a portion for display is the caller's step.

# Cross-record validation

`validateModel(model)` checks what the JSON Schemas cannot, because it
spans records ([data model](data-model.md#schemas-and-tests)). Input: the
collections of the export file, `ingredients`, `templates`, `components`,
`dishes`, `stock`, `affinities`, `tastings`, as stored (a record valid against its
schema is accepted as is). Only the records given exist; a collection left
out is empty, so the caller passes seed and user records together. Output:
`{ ok, findings }`; it collects every finding, never throws and does not
change its input. A finding is `{ code, kind, id, path?, ref?, ids?, role? }`:
the record (`kind`, `id`), the field (`path`, as `lines[2].ref`), the
missing id (`ref`), the ids around a cycle (`ids`) and the role.

Order: collections as above (tastings after affinities), then record order, then field order (in a
template: parent, cycle, structure and anchor, swaps; in a component:
template, lines, cycles, version). Where records share an id inside one
kind, the later ones get only `duplicate-id` and no other check; ids may
repeat across kinds.

| Code                     | Kinds                                      | When                                                                                                                                                         |
| ------------------------ | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `duplicate-id`           | any                                        | the id was used by an earlier record of the same kind                                                                                                        |
| `unknown-ingredient`     | template, component, dish, stock, affinity | an ingredient id (swap `ingredientClass`, a line, slot or stock `ref` of kind `ingredient`, affinity `a` and `b`) is no ingredient                           |
| `unknown-component`      | component, dish, stock, tasting            | a `ref` of kind `component` is no component (a tasting `ref` of that kind: no component version with that id)                                                |
| `unknown-dish`           | tasting                                    | a tasting `ref` of kind `dish` is no dish (no dish version with that id)                                                                                     |
| `unknown-template`       | component                                  | `templateId` is no template                                                                                                                                  |
| `unknown-parent`         | ingredient, template, component, dish      | `parentId` or `version.parent` is no record of that kind                                                                                                     |
| `unknown-family`         | component, dish                            | `version.family`, the id of the first version, is no record of that kind                                                                                     |
| `cycle`                  | ingredient, template, component, dish      | parents loop, components nest in a loop, or version parents loop; `ids` run from the smallest id around and end with it (length 1: `[a, a]`)                 |
| `anchor-not-a-role`      | template                                   | the effective anchor (own, else the nearest ancestor's) is not among the effective roles; `role` is the anchor; `path` is `anchor` when the template sets it |
| `invalid-range`          | template                                   | a range has `min` above `max` (or is negative or not finite); `path` `parts[i].range`, or `changes[i].range` for an `add` or `set`                           |
| `not-root-or-derivative` | template                                   | not exactly parts without parent, or parent with changes without parts                                                                                       |
| `invalid-parts`          | template                                   | parts not above 0, in a root, an `add` or a `set` (the schema refuses it too)                                                                                |
| `duplicate-role`         | template                                   | a root lists a role twice                                                                                                                                    |
| `role-exists`            | template                                   | an `add` of a role the parent chain already has                                                                                                              |
| `unknown-role`           | template                                   | a `remove`, `swap` or `set` of a role the parent chain does not have                                                                                         |

**What each check is based on.**

- Template structure (the last six codes and the anchor) is the existing
  `resolveTemplate`, mapped to findings. A template is resolved only when
  its parent chain is sound (no unknown parent, no cycle), and only an error
  in the template itself is kept: an error of an ancestor is reported with
  the ancestor, so it is not repeated for each derivative. While an
  ancestor is broken, errors further down are therefore not yet visible.
- Ingredient parents and cycles are materia's `buildTree`, its errors
  mapped (`missing-parent` is `unknown-parent`). Culina's ingredients have
  no `level`; all are passed with one level so its level-order check
  cannot fire.
- Cycles of templates, components and versions are found by a small walk
  over ids only (`src/validate/graph.ts`). `expandComponent` is not reused:
  it needs amounts and yields and stops at the first error. Each cycle the
  walk meets is reported once, with the record of its smallest id; where
  cycles overlap, not every elementary cycle is listed. The walk recurses
  once per link, so a chain of many thousands of parents is out of scope.
- A tasting note's `ref.id` is the id of a version record, and every
  version is a record of its own, so it is looked up among the ids of its
  kind: `component` in `components`, `dish` in `dishes`. `unknown-dish` is
  new with tasting notes (issue 50); no existing code named a dish that
  does not exist. A note on an ingredient is no valid record (the schema
  allows only the two kinds).
- `version.family` is the id of the first version
  ([data model](data-model.md#version)), so it must be a record of the
  same kind; a family with no first version left is reported.
  `version.parent` is a record of the same kind too.
- **Anchor is optional.** Issue 36 says "exactly one anchor role"; the
  template schema allows no anchor ("absent means no percentages"), so none
  is required. The rule checked is that an anchor that exists is one of the
  effective roles. A derivative that removes the anchor role reports
  `anchor-not-a-role` unless it sets its own anchor.
- Not checked: role ids against a role list (there is none, open question
  2 of the data model), `percentBase` against the lines, amounts.

The tree and reference checks are general (nothing here knows mass or
yield) and could move to materia later; nothing was moved. Vectors:
`packages/engine/vectors/validate/`, kind `validate_model`
([vector format](vectors.md#kind-of-cross-record-validation-issue-36)).

# Versions and variations

Culina's part of the version model; the line matching is materia's
`diffVersions`, called through `src/model.ts`. Code: `src/versions/`
(`chain.ts`, `diff.ts`). Records are the stored ones: each version is a
record with `version.family`, `parent` and `date`
([data model](data-model.md#version)). Pure: the date is a field of the
record, set by the host, never read from a clock.

- **Family and head.** `versionFamily(records, id)` returns the records
  of the family of `id`, oldest first, and the head. The order is the
  depth along the `parent` chain inside the family, then date, then id, so
  versions saved on one day stay in order and a restore (a new record
  whose parent is the previous head) is the newest. Unknown `id`:
  `unknown-version`. `familyHeads` gives one head per family;
  `versionNumber` is the position in the chain, the first being 1.
- **Variations.** Built on materia's `buildFamily` and `findFamilyCycles`
  (called through `src/model.ts`). The records are mapped to `FamilySpec`:
  `lineageId` = `version.family`, `version` = the number in the chain,
  `parentId` = `version.parent` on a first version only, `createdAt` = the
  date. `variationsOf(records, id)` lists the families that are riffs of the
  family of `id` (materia's `children`, in order of creation) with each head.
  `variationParent` answers `none`, `parent` (the record it was made from) or
  `removed` when materia reports `missingParent`. `variationCycles` returns
  materia's loops of variations (only imported data can contain one). Culina
  keeps its own `versionFamily`, `familyHeads` and `versionNumber`: materia
  has no head, order or number helper for specs.
- **Diff.** `diffComponentVersions(before, after)` and
  `diffDishVersions(before, after)` return `{ ok: true, diff }` with
  `changes` (line changes first, then fields) and `empty`; different
  families give `different-family`. Lines are matched, not compared by
  position (identical lines, then the same ref, then the same role), so a
  different order is no difference. A line change names its `fields`
  (`ref`, `amount`, `role`, `state`, `note`, `optional`); an amount is
  compared as entered (1 kg is not 1000 g). A line that exists in both
  versions with no differing field is not a change. Fields compared:
  components `name`, `role`, `templateId`, `percentBase`, `yield`,
  `method`; dishes `name`, `portions`, `note`; dish slots are lines with
  their role. Change, reason, date and tasting notes are not compared. A
  sub-component in the same role replaced by another is one changed line
  (field `ref`); without a role it reads as one removed and one added
  line.

Vectors: `packages/engine/vectors/versions/`, kinds `diff_component`,
`diff_dish`, `version_family`, `variations` and `variation_cycles`
([vector format](vectors.md#kinds-of-versions-and-variations-issue-17)),
run by `test/versions-vectors.test.ts`.

# Stock

The stock item is in the [data model](data-model.md#stock-item): presence
is the whole item, the rest is optional. Code: `src/stock/`. The rules read
dates passed in; the engine has no clock. Days and statuses come from
materia's `expiry` (`daysBetween`, `addDays`) through `src/model.ts`.

- **Remaining days** (`stockExpiry(item, today, shelfLife?, options?)`).
  With an entered `useBy`: `daysLeft` is the calendar distance from today
  to it (0 on the day itself, negative after), basis `entered`. The use-by
  day is the last good day, so on that day the status is `use-soon`, from
  the next day `past`. Status `use-soon` means `daysLeft` is at most the
  window (materia's `USE_SOON_DAYS`, 2, an assumption that no source backs;
  `soonDays` overrides it), `fresh` otherwise.
- **Derived date.** Without `useBy`, if the item has `preparedOn` and
  `state` and the ingredient's recorded `shelfLife` has exactly one value
  of days for that state, the date is `preparedOn` plus those days, basis
  `shelf-life`. No record, a record for another state, or two different
  values (fridge and freezer) give status `none`. Nothing is written back
  and no shelf life is invented; every shelf life in the data has a source.
- **Presence only and always there** have status `none`: no date, no
  days left.
- **Suggestions** (`useBySuggestions(item, shelfLife)`): per storage place
  with a value for the item's state, `preparedOn` plus the days, shortest
  first. The app offers them; the user chooses.
- **Using up** (`useAmount(stock, used, facts?)`): the used amount is
  converted to the stock's unit (same kind by the unit table, other kinds
  only with the ingredient's density or unit weight, else the conversion
  error `needs-density`, `needs-unit-weight`, `not-convertible`); the rest
  is rounded to six decimals; nothing left (or more used than there is)
  is `usedUp`.
- A date that is not a real calendar date is `invalid-date` with the field
  (`today`, `useBy`, `preparedOn`).
- `validateModel` reports a stock `ref` that is no ingredient or component
  (`unknown-ingredient`, `unknown-component`, path `ref`), also for items
  with presence only.

Vectors: `packages/engine/vectors/stock/`, kinds `stock_expiry`,
`stock_suggest` and `stock_use`
([vector format](vectors.md#kinds-of-stock-issue-20)), run by
`test/stock-vectors.test.ts`; `test/stock-schema.test.ts` covers the schema.

# What the stock allows

Culina's finder (issue #21, [recipe book decision](decisions/recipe-book.md)):
`makeable(input)` says which components, dishes and ratio templates the
stock allows, fully or partly, with substitutes named. Code:
`src/makeable/` (`context.ts` the one adapter to materia, `eligible.ts`,
`amount.ts`, `evaluate.ts`, `template.ts`, `candidate.ts`, `rank.ts`,
`for-role.ts`, `uses.ts`). Pure: `today` is an input, nothing is read from a clock.
Results are `{ ok: true, candidates, useUpFirst }` or `{ ok: false, error }`
with `invalid-tree`, `invalid-date` (today, or the use-by of an item, named
by `itemId`), `cycle` (components that make each other, with `path`) or
`invalid-template` (the template error as `cause`). Every result is a list
with reasons, not a score.

**Input.** The ingredient tree (`id`, `parentId`, `roles`), components,
dishes, ratio templates, stock items, `today` (`YYYY-MM-DD`), optional
`facts` (density and unit weight per ingredient, as for conversion) and
`options`. A stock item has `ref` and optional `amount`, `state`,
`useBy` and `always`; `preparedOn` is accepted and not read, because
no use-by is derived from it here (open). The input types are structural
subsets, so stored records pass as they are. `always` is the name the
finder expects for the "always there" flag of the stock item; the stock
schema owns the field.

**Candidates are family heads.** Components and dishes enter once per
family, as the head version (`familyHeads`); a line or stock item that
refers to any version of a component is resolved to its family head. Every
ratio template is a candidate (templates have no versions).

**Per line** (a component line, a dish slot, a made sub-component's line,
a template role), `status` is one of:

| Status                 | Meaning                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `have`                 | Stock fits and the known amounts cover the need (or the line has no usable amount)     |
| `have-by-substitution` | A sibling stands in and covers the need; the `substitution` names asked and substitute |
| `have-amount-unknown`  | Fits, but an item has no amount (presence only) or one that cannot be converted        |
| `short`                | Amount known and below the need; `need` and `have` are in the line's unit              |
| `missing`              | Nothing fits; `stateMismatch` lists items of the right ingredient in the wrong state   |

The first tier that has an item decides the line: (1) the line's own
items; (2) for a component line, a sub-component made from its own lines;
(3) for an ingredient line, a group in stock above it; (4) a whole in stock
whose part the line names; (5) a sibling; (6) a declared substitute.
Substitution is therefore consulted only where there is nothing of the
line's own, never to top up a short amount.

- **The tree is the class mechanism.** A line that names a parent
  ingredient ("butter") is satisfied by any stocked descendant ("salted
  butter"), which is no substitution: a member covers a line that asks for
  its group.
- **A group in stock covers its members** (`options.groupInStock`, default
  `true`; since 2026-11-21). A stock item of an ingredient that has members
  below it in the tree ("Egg", "Wheat flour") covers a line that names any
  of them ("Egg, whole", "Wheat flour, white, all-purpose, enriched"), at any
  depth. The nearest group above the line with a fitting item wins (then the
  item used first); state and amount are judged as for the line's own items
  (a group that is too little is `short`). The status is the ordinary one
  (`have`, `have-amount-unknown`, `short`), not a substitution, and the line
  carries `through: { rule: 'group', asked, inStock, itemId }` so a screen
  names it. Why: a cook who ticks "Egg" has eggs and expects the egg noodles;
  the picker offers the group first for the plain word, and the old rule ("a
  generic item in stock does not satisfy a line that names a specific
  child") left a tester with twelve everyday foods and no shipped dish (cause
  of 28 of the lacking lines he saw, 2026-11-21). **What it does not cover:**
  the tree comes from the commas of USDA's names, not from a cook's kinds, so
  a group can hold foods a cook would not count: "Cream" holds sour cream,
  "Milk" holds buttermilk and milk powder, "Cheese" every cheese. The rule
  counts them; `through` names the pair ("Cream in stock counts for Cream,
  sour, reduced fat") so the user sees it. A narrower rule needs data that
  says which members a group stands for; the catalogue has none. Vectors
  `group-in-stock-*`, the old rule as `group-in-stock-off`.
- **A whole in stock covers its parts** (`input.parts`, default none). A
  line that names a part exactly, as a `{ whole, parts }` entry lists it, is
  covered by stock of the whole or below it ("Egg, whole, fresh" for "Egg,
  yolk"). Only data says what is a part of what, never a name; the app's table
  is `packages/app/data/ingredient-parts.json` (a whole egg: yolk and white,
  each entry with its basis). The whole's amount says nothing exact about the
  part's, so a line with an amount is `have-amount-unknown` (an always-there
  item makes it `have`); `through: { rule: 'part', ... }`. **Not covered:** a
  variant of a part (dried yolk from a fresh egg), how many parts a whole
  gives, and a part used up by another line of the same dish. Vectors
  `part-*`.
- **Water is the kitchen's** (since 2026-11-21). A template role `water`, and
  an ingredient line whose ingredient has the role `water` (own or
  inherited), is there with no item: `status: 'have'`, `source: 'kitchen'`.
  Water in stock is read first, as for any line; what it cannot cover the
  kitchen does. A kitchen line adds no role and is not the "one line that is
  there" a partial candidate needs, so a bread card is not listed on water
  alone. This is data, not a name: an ingredient called water without the
  role is asked for like any other. Vectors `kitchen-water-*`,
  `template-water-*`.
- **Sibling substitution** (`options.siblingSubstitution`, default `true`):
  a line that names a leaf ingredient (no children) with a parent may be
  satisfied by an item of another child of that parent, or below it. A
  line that names a class, a root or a component never takes a sibling.
  The substitute is the stocked ingredient whose item is used first
  (earliest use-by, then id); the report names it, always. **Substitution
  never changes an amount**: `need` is the line's amount, a substitute that
  is too little is `short` (test `makeable.test.ts` and vector
  `substitution-short-keeps-amount`). The effect on the result (taste,
  texture) is not computed.
- **Declared substitution** (`input.substitutes`, default none): a line that
  names an ingredient may take stock of the `to` of a shipped
  [substitute effect](#substitute-effects) declared for it or for a group
  above it. It is consulted last, only where the line's own tier, a component
  made from its lines and the sibling rule all found nothing. The first
  substitute with stock that fits wins (the ingredient itself before its
  group, then by id); the report's `substitution` names `asked`, `substitute`
  and `itemId` as for a sibling, plus `effect` (the substitute's id, for the
  text of what changes) and, where the source gives one, `factor`. With a
  `factor` the line needs `factor` times its amount in the same unit, and the
  report's `need` is that amount of the substitute (a short substitute is
  `short` against it); without one the amount is unchanged. Vectors
  `declared-substitute-*`.
- **State.** When line and item both have a state they must be equal; an
  item without a state fits; a raw item never stands for a component (a
  prepared thing).
- **Amounts.** Stock amounts are converted to the line's unit with the
  engine's `convert` and the facts of the stock item's ingredient (else the
  line's); only values already in one unit are added. Several items of one
  ingredient add up, taken earliest use-by first until the need is covered;
  the items taken are the line's `items`. A line without an amount, or a
  percent line of a made sub-component, has no `need` and cannot be short.
  An always-there item covers a line the other items cannot, without an
  amount flag.
- **Each line is judged against the whole stock**, not against what the
  lines before it leave: butter 50 g and 80 g with 100 g in stock are both
  `have`. Why: the finder answers whether the food is there, and the daily
  flow keeps no amounts; sharing the stock out would need an order of the
  lines the recipe does not give. What reads the report must not take the
  same stock off twice: `foodNeeds` (`src/makeable/food-need.ts`) adds the
  needs of the lacking lines of one food in one unit and counts each stock
  item once (issue 331), by the line's `holds`: per item that fits, what it
  is and what it holds in the line's unit. An item two foods could use
  (salted butter for butter and for salted butter) is taken off **one food
  only**, first the food the item is itself, then the first in the order of
  the lines (issue 336): butter 50 g and salted butter 80 g with 20 g of
  salted butter in stock lack 50 g and 60 g. Once a line is `short`, the
  need of a required `have` or `have-by-substitution` line that takes from
  the same item counts too, with the food the item went to, also in the
  `parts` of a component that is made (issue 334): butter 10 g and 80 g with
  20 g in stock need 90 g, and so does the salted butter when only the 80 g
  are salted. Such a line uses up first what no short line wants.
  `lackingItems` (the hand-over to the shopping list) and `lackingFoods` (the
  rows) both read it. Not covered: lines in different units, which are each
  asked less the whole stock within one food, and not added to each other.
- **Nested components.** A line that refers to a component is satisfied
  either by a stock item that is that prepared component (`source:
'stock'`) or, when there is none, by making it from its own lines
  (`source: 'made'`, with `parts`). The made lines are scaled by the amount
  needed over the recorded yield (`scaleByFactor`, `scaled: true`); without
  a yield or a mass amount they are one run as written (`scaled: false`).
  A sub-component that cannot be made makes the line `missing` and shows
  its `parts`; the threshold below applies to the outer lines only.
- **Optional lines** never count as lacking and add no role.

**Partial matches.** `options.maxMissing` (default 0) is the number of
foods that may lack: the ingredients and components whose required lines are
`missing` or `short`, each counted once however many lines name it
(`lackingFoods`, issue 302: breadcrumbs in a meat loaf and as its coating are
one thing to get). `lacking` is that number, and the app names the same list;
a `short` food has the need and the stock of all its lines in that unit
together (`foodNeed`, above); a component that cannot be made is named itself,
without its lines. A candidate is listed when
it lacks at most that many and at least one required line is there;
`complete` means none lacking, `have-amount-unknown` counts as there.

**Ratio templates.** A template has roles and parts but no amounts, so it
cannot be short. Ingredient `roles` and template roles share one id space
([roles](data-model.md#roles)), so a role is covered by a stocked
ingredient whose roles, own or inherited from the tree (materia's
`inheritedValue`), include it; where a derivative swapped the role to an
ingredient class, by an ingredient in that class. The item used first is
the one reported. Where none fits, a group in stock above an ingredient that
plays the role (or is in the class) covers it, nearest member first, with
`through` naming that member ("Egg" in stock for the egg of the pasta dough,
whose role is on "Egg, whole"); vector `template-group-covers-role`. The role
`water` is the kitchen's (above). Templates are resolved with `resolveTemplate`; the
ingredient data that ships does not yet carry roles, so templates are
findable once the user's or the shipped ingredients do.

**Urgency.** The urgency of a candidate is the earliest `useBy` among the
stock items it would use (`usedItems`, through made sub-components), with
`daysLeft` from `today` (negative when past, still the most urgent) and the
item that sets it. Items without `useBy` and always-there items never drive
it; a candidate with no dated item has no urgency and is the least urgent.

**Ranking contract.** Candidates are ordered by urgency first (earliest
use-by first, none last), then by the number of distinct roles covered
(more first), then by name, id and kind as plain string comparison; the
order does not depend on the order of the input. Complete and partial
candidates share the list (`complete`, `lacking` tell them apart); the
reasons are the urgency's item and `roles`. The contract is exported as
`rankCandidates(list)`, generic over anything with `kind`, `id`, `name`,
`roles` and an optional `urgency.daysLeft`: `makeable` and
`classicsMakeable` both return their candidates in this order, and because
it is a total order the union of their lists ranked again is the merge of
both by the same rule (the app's one list of own and shipped dishes).
Vectors `rank-merge-own-and-classic`, `rank-merge-ties` (kind
`rank_candidates`, each also run on the reversed input); property in
`test/makeable.test.ts`.

**Use up first.** `useUpFirst` lists the stock items that have a use-by,
earliest first, each with the candidates that use it (in ranking order);
an item no candidate uses stays in the list, always-there items are left
out.

**Open roles.** A dish candidate carries `openRoles`: the dish roles no
slot has (`DEFAULT_DISH_ROLES`: main, sauce, crunch, acid, garnish, a
parameter `options.dishRoles`; the same rule as the app's `openRoles`,
which is not moved). `stockForRole({ ingredients, components, stock, today },
role)` lists the stock items whose ingredient roles (inherited) include the
role, or whose component has that `role`, earliest use-by first, so a
screen can offer candidates for an open slot.

**Starting from one ingredient.** `usesIngredient(input, ingredientId)`
(same input as `makeable`; ingredients, components, dishes and
`options.siblingSubstitution` are read) lists the family heads of
components and dishes that use the ingredient or one it can stand in for,
by the rules that decide a line: a line naming the ingredient, a line
naming a class above it (the tree), with `groupInStock` on a line naming a
member below it, a line naming a part of it (`input.parts`), and, with
sibling substitution on, a line naming a leaf beside it. A line or slot that names a component counts
when that component (its head) does, through any depth; optional lines
count. Result `{ ok: true, records: [{ kind, id }] }` in name, then id
order, or the tree or date error of `makeable`. Ratio templates are not
listed (their roles are not ingredient lines). The ranking and the reasons
of a record come from `makeable`; this only says which records to keep.

**Materia.** Used: `buildTree` (the tree, with its errors), `isA` (a stocked
descendant), `inheritedValue` (roles from ancestors), `dayNumber` (dates);
the heads of families are Culina's own `familyHeads` (see
[versions](#versions-and-variations)).
Not usable: `makeableSpecs`, `missingOne` and `unlockRanking` read
presence only (no amounts, no state, no partial threshold, no component
lines), `satisfyLine` ties substitution to spec-listed stand-ins and to the
`substitutionClass` property, which Culina's ingredients do not have, and
`substitutesFor`, `sameClass` read that class too (Culina's class is the
tree). `expiry` and `limitingShelfLife` derive a date from shelf life, which
this issue does not.

**Open.** A recipe line cannot name a class beyond the tree (a "fat" that
is not an ingredient node): no schema field was added; if wanted it needs a
field on lines and slots. `useBy` is not derived from `preparedOn` plus a
shelf life. Taste effects and shopping lists are out of scope.

Vectors: `packages/engine/vectors/makeable/`, kinds `makeable`,
`stock_for_role` and `uses_ingredient` ([vector format](vectors.md#kinds-of-the-finder-issue-21)),
run by `test/makeable-vectors.test.ts`; `test/makeable.test.ts` holds the
properties (a substitute never changes an amount, the stock order does not
matter).

## The shipped classics in the finder

`classicsMakeable(input)` (`src/classics/makeable.ts`) judges the shipped
classics on the stock with **the same finder**, not a second logic. For each
classic it calls `deriveClassic` (portions default 2, `lang` default `en`),
writes the dish out as slots (every classic component is expanded into its
own lines, so the finder names the ingredient that lacks, not the component;
a line takes the role of the slot that names its component; the line's state
is not asked) and hands the dish to `makeable`'s rule for dishes (`dishCandidates`). Only the components a slot
reaches count: the alternatives of a base are neither lacking nor named in
`notInCatalogue` (`test/classics-base.test.ts`). The input is `makeable`'s
(`ingredients`, `stock`, `today`, `facts`, `substitutes`, `options`) with
`classics`, optional `portions` and `lang`; the app passes the notebook's tree
completed by the catalogue and the shipped substitute effects, as for an own
dish, so a declared substitute stands in on a shipped dish's line by the same
rule (vectors `declared-substitute`, `declared-substitute-absent`). The result is `{ ok: true, candidates }` or
`{ ok: false, error }` with the `makeable` or `deriveClassic` code and the
`classic` id. A candidate is the finder's dish candidate with `kind: 'classic'`,
`country`, `course`, `vegetarian` and `notInCatalogue`; the order is the
finder's (`rankCandidates`: urgency, roles covered, name, id, kind) across
all classics, so a list of own candidates and classics ranked again with
`rankCandidates` is ordered by one rule, and
`maxMissing` (default 0) and "at least one line that is there" decide what is
listed, as for an own dish.

- **A `wanted` line** (no catalogue ingredient yet) is left out of the lines:
  it never counts as lacking, and its name in `lang` is in `notInCatalogue`,
  once each, in file order.
- **Water** (`isWater`: a `wanted` text whose English or German begins with
  water, cold water, ice-cold water, "Wasser", "kaltes Wasser") is neither
  asked for nor named: a kitchen has it (the same judgement as the kitchen's
  water of `makeable`, which reads the role, not a text).
- `input.parts` and `options.groupInStock` are passed through to `makeable`
  unchanged, so a group or a whole in stock covers a classic's line as an own
  one's.
- A line without an amount is only asked for by presence; an amount in a unit
  the stock cannot be converted to is `have-amount-unknown`, as for any dish.
- A component that names itself is expanded once.

`classicsFinder(input)` is the same question for classics asked a few at a
time ("What it can become" works in steps): it takes the input without
`classics` and returns a function from classics to the result of
`classicsMakeable`. The ingredient tree and the stock are read once, on the
first classic, which takes far longer than judging one; `classicsMakeable` is
one call of it (`test/classics-finder.test.ts`: the same answers and errors, and
the tree read as often for four classics as for one).

Vectors: `packages/engine/vectors/classics-makeable/`, kind
`classics_makeable` ([vector format](vectors.md#kind-of-the-classics-in-the-finder)),
run by `test/classics-makeable-vectors.test.ts`.

# Techniques, steps and classics

Issue 87 (work package 2 of the [helper plan](helper-plan.md)). Code:
`src/text/` (the text in two languages), `src/content/` (findings),
`src/steps/`, `src/techniques/`, `src/classics/` and `src/skills/`. The
formats are in the [data model](data-model.md#technique); the guide for writers
is [classic format](classic-format.md). Every function returns
`{ ok: true, ... }` or `{ ok: false, error }` and never throws; none reads a
clock or a random number.

**Validation.** The JSON Schemas check the shape; these rules span fields and
records. A validator returns `{ ok: true }` or
`{ ok: false, error: { code: 'invalid', findings } }`, every finding a
`code`, a `path` and where it helps a `value`.

| Function                                        | Checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `validateTechnique`, `validateTechniques`       | texts complete in both languages (`text-incomplete`: white space counts as empty), a `level` among the five words (`unknown-level`), at least one source (`no-source`), each source sentence at most 25 words (`sentence-too-long`), no id twice (`duplicate-id`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `validateHandlingRule`, `validateHandlingRules` | as `validateTechnique` for `text` and `why`, plus a known `technique` and `target` when the context gives them (`unknown-technique`, `unknown-ingredient`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `validateSteps`                                 | line keys unique (`duplicate-key`), each step's text complete, its `technique` known (`unknown-technique`), each `uses` key a line (`unknown-line`), a range ending above its start (`bad-range`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `validateClassic`                               | the step rules for every component with the shipped plain actions (`unknown-action`), texts complete (names, `wanted`, notes), component ids unique and not `slots` (`duplicate-id`, `reserved-id`), component references exist (`unknown-component`), no cycle (`cycle`), no unused component (`unused-component`; in a base, a component no slot reaches is used when it has the role of a slot a component fills, an alternative, with the components its lines name), a base has a slot filled by a component (`base-without-component`), ingredient ids in the catalogue when the ids are passed (`unknown-ingredient`), every unit resolves (`unknown-unit`), a defined unit is used and does not shadow a table unit (`unused-unit`, `unit-shadows`), a line that refers to a component is a mass (`unit-kind`), a range ends above its start (`bad-range`), settled lines and persons have their entries and every entry its target (a settled line or slot may have no amount: its entry then records a choice) (`settled-without-entry`, `settled-target`, `persons-unsettled`, `persons-entry`), `amountWord` only on a line without an amount (`amount-word`), the texts of `sourceNote` complete |

**Deriving a classic.** `deriveClassic(classic, { portions?, lang })`
returns the dish and the components in the shapes the model has, so the app
does no arithmetic:

- The unit of an amount is looked up in the unit table first, then in the
  classic's `units`. Mass goes to grams, volume to millilitres, count to
  count: the table's own factors for `tsp`, `tbsp` and `cup` (US customary),
  the classic's `factor` for its words. Nothing is converted between kinds:
  that still needs the ingredient's density or unit weight, as always.
- Scaling: `factor = portions / persons`, default 2 portions. Every amount
  is multiplied by the factor and trimmed to 10 significant digits; there is
  no other rounding (rounding is the display's explicit step).
- A range keeps its middle in `amount` and is listed in `ranges` with `min` and
  `max`, so the app can show "2 to 3" and the arithmetic uses one number.
- A line without an amount stays without one and is listed in `unmeasured`;
  it carries its `amountWord` (`to-taste` or `as-needed`) where the classic
  says so, and the app shows nothing for a missing amount otherwise; a
  `wanted` line is carried with its name in the language asked and without a
  `ref`. A line's `note` (cooking help) and `sourceNote` (a remark about the
  source) come through in the language asked; a step keeps its `sourceNote` in
  both.
- A volume whose source word has the size of a household measure
  (`householdMeasureOf`: the table's `tsp`, `tbsp`, `cup`, or a classic's
  word with the same factor) also carries `measure` on its line or slot;
  `amount` stays in millilitres. It is for display only (`roundMeasure`).
- Names and notes come in `lang`; steps keep both languages. Errors:
  `invalid-portions`, `unknown-unit` (with `unit`), `invalid-amount`, each with
  the `path` of the amount.

**Technique notes.** `techniqueNotes(steps, techniques, learned)` gives the
notes to show along the steps of a dish: **at the first step that uses a
technique the user has not marked as learned**, not at every use. The same
note at each fold or each sear would become noise, and the cook can open the
technique again from any step that names it; a learned technique gives none.
The steps are all components' steps in cooking order. An unknown technique id
is `unknown-technique` with the step index.

**Handling rules.** `handlingRules(ingredients, rules, tree, learned, options?)`
gives the rules to show for the ingredient ids of a dish (all components
together, in order). A rule matches an ingredient when its `target` is that
ingredient or any group above it in the catalogue tree (`tree` is a list of
`{ id, parentId? }`; the walk goes up through `parentId`). An ingredient that is
not in the tree (the user's own) matches only a rule that names it. A rule whose
`technique` is in `learned` is left out, as is, when `options.used` (the set of
techniques the dish uses) is given, a rule whose technique is not in it: a rule
about pasta water stays away from a dish without pasta. Each rule shows **once**,
beside the first ingredient it matched; the result is ordered by ingredient
(list order), then by rule list order: `{ ok: true, rules: [{ rule, ingredient }] }`.
A loop in the tree is `{ ok: false, error: { code: 'cycle', id } }`.
`validateHandlingRule(rule, context?)` and `validateHandlingRules(list,
context?)` check the texts (`text-incomplete`), at least one source
(`no-source`), sentences of at most 25 words (`sentence-too-long`), unique ids
(`duplicate-id`) and, when `context` gives `techniqueIds` or `ingredientIds`, a
known technique (`unknown-technique`) and a known target (`unknown-ingredient`).
The rules are data files in `data/handling/`; the app gets them from
`dist/classics.json` (`handling`), so the engine keeps no list of them.

**Copying into the notebook.** `copyClassic(classic, { portions?, lang, date,
newId, ingredientIds? })` returns the records the app writes: one component
record per component and the dish, each version 1 of a new family (`family` is
its own id), with the source named in `version.change` and in the vendor field
`x-origin`. Amounts are the derived ones, a component's lines for all the
portions and a slot's amount per portion, as a dish record holds it (since
2026-11-24; before, the slot held the total and a copy's ingredient slot
counted `portions` times; vectors `copy-basic`, `copy-ingredient-remap`); a component's `ref` points at the new
component ids, an ingredient `ref` at `ingredientIds[id]` where the ingredient
was adopted under another id, else at the catalogue id. The source's own
wording and a range go into the line's note (`(1 Pfund)`, `(125-150 ml)`), a
slot's range shows as its middle only. The source's remarks (`sourceNote` of a
line, of a step) stay with the classic: a copy is the cook's own and names its
source in `x-origin`. The ids come from `newId` and the day from
`date`, so the function is pure. A classic with a `wanted` line cannot be
copied (`wanted-ingredient`, listing the names): the notebook has no
ingredient for it. `wantedLines(classic)` lists them.

**Copying one component** (since 2026-11-22, issue 44 point 4).
`copyClassicComponent(classic, componentId, options)` is `copyClassic` on the
file narrowed to that component and the components its lines name, all the way
down (`componentsReached(classic, [id])`), without slots: the same amounts,
notes, origin and version 1 per record. It returns the components, the one
asked for first; the dish `copyClassic` builds alongside is dropped (it takes
one id from `newId`). A `wanted` line in the component or in one it names
refuses the copy (`wanted-ingredient`); one elsewhere in the file does not. An
id the file lacks is `unknown-component`. A base's alternative is copied like
any other component, with its role. **Test:** `test/classics-base.test.ts`
(invented base; no shipped file is read).

**Skill state.** `skillRecord(technique, learned)` is the record
(`skill-<technique>`), `learnedTechniques(records)` the set of learned ids; a
record whose id is not the id of its technique is ignored.

**The shipped lists.** `TECHNIQUES` is every file of `data/techniques/`, read
through an index that `scripts/make-techniques.mjs` writes before tests and
typecheck (`techniques.generated.ts`, not committed), so adding a technique is
adding one file and touches no shared file. The classics are indexed the same
way in the app (`packages/app/make-classics.mjs`).

Vectors: `vectors/techniques/`, `vectors/classics/`, `vectors/skills/`, `vectors/handling/`
([vector format](vectors.md#kinds-of-techniques-classics-and-skills-issue-87)).

## Proposing a step from a sentence

`proposeStep(text, lines)` (`src/steps/propose.ts`, since 2026-11-20) reads one
sentence of a recipe, in English or German, and proposes the parts of a
[step](data-model.md#steps). It is for an importer: the recipe arrives as free
text and is stored as steps of the kit, and the user confirms each proposal.
There is no language model and no scoring; each rule fits in a sentence.

- **What is done.** `data/step-words.json` lists words for every technique and
  every plain action, in both languages (written by the project, a matching
  aid, not teaching). A pattern matches where its words stand next to each
  other in the sentence, each beginning a word of it: `anbrat` matches
  "anbraten", and `braten` does not match "anbraten". The technique or action
  whose pattern stands **first** in the sentence is proposed; at the same
  place the pattern of more words wins ("scharf anbraten" over "anbraten",
  "Mehl anschwitzen" as a roux over "anschwitzen"), then the longer one, then
  the technique.
- **What goes in.** A line is used when every word of one of its names stands
  in the sentence, alone or with a plural or case ending (`s`, `es`, `n`, `e`,
  `en`, `er`, `ern`, and `y` to `ies`). A name counts up to its first comma, so
  the catalogue's "Potatoes, white, flesh and skin" is found as "potatoes".
  A name is a whole word: "eine" is no egg, "Buttermilch" no butter.
- **Time.** The first number or range ("30 bis 40", "2-3", "10 to 15") before
  a unit of time (s, min, h and their words).
- **Temperature.** A number or range before `°C`, `°F` or "degrees
  Celsius/Fahrenheit"; "Grad" alone is Celsius. A bare degree sign or
  "degrees" names no scale and gives no temperature.

Where no rule applies nothing is proposed, and the importer keeps the sentence
as the note of the step. **Limits, pinned by a test:** the list knows words,
not grammar. A noun that is also a verb is taken for the verb ("put the milk and
the lemon peel into a pot" proposes Peel), a participle for its verb ("die
gekochten Kartoffeln schneiden" proposes Boiling), and a separated German verb
("brate das Fleisch an") is not found. **Test:** `test/steps-propose.test.ts`;
one test holds the word lists to the techniques and the plain actions, so a
new technique without words fails.

**Tried on the 447 steps of the shipped dishes** (2026-11-20,
`tools/content/propose-steps.mjs`, `npm run propose:steps`). Each step was
given its word by reading; against those 445 words the proposal from the
English sentence was the same for 215, another word for 159 and none for 71
with the lists as they were, and is the same for 244, another for 157 and
none for 44 with the lists as they are (from the German sentence 176 before,
207 now). So it is right for about half of the sentences of an old cookbook
and is an aid, not a decision. What was changed from the reading: "garen" no
longer counts as the proof of a dough ("gare"); "heat" counts only as a verb
with its object ("heat the", "heat gently"), and "off the heat", "vom Feuer"
are the new action take off the heat; the English "form" no longer matches
the German "Form" (a mould); "binden" alone proposes nothing (it is also
tying); "cook" is a plain action only with its object or manner ("cook the",
"cook until"); "beat", "pour", "sprinkle", "dust", "pound", "pass" and "dress"
have a word. What stays wrong, and why: the first word wins, so a step that
adds something and then does the thing that matters is "add"; a participle is
taken for the verb ("boiled potatoes", "boiling water", "melted butter",
"browned butter"); "mixture" is "mix"; the lists cannot know that a technique's
note does not fit.

# Substitute effects

Work package 10 of the [helper plan](helper-plan.md) (issue 93). Code:
`src/substitutes/` (`types.ts`, `validate.ts`, `lookup.ts`, `shipped.ts`). The
format is in the [data model](data-model.md#substitute-effect); the guide for
writers is [classic format](classic-format.md#a-substitute-file). Every
function returns `{ ok: true, ... }` or `{ ok: false, error }` or a list and
never throws; none reads a clock or a random number.

- `validateSubstitute(substitute, { ingredientIds? })` and
  `validateSubstitutes(list, { ingredientIds? })` return the findings of
  [content](#techniques-steps-and-classics): `text-incomplete` (`changes` empty
  in a language), `unknown-level`, `no-source`, `sentence-too-long` (more than 25 words),
  `same-ingredient` (`from` equals `to`), `bad-range` (`factor` not a positive
  number), `unknown-ingredient` (only with `ingredientIds`, the catalogue) and,
  for a list, `duplicate-id`. The shape is checked by `substitute.schema.json`.
- `substituteEffects(id, ingredients, list)` returns the substitutes that
  replace an ingredient: those declared for it, then for its parent, and so on
  up the tree (a group covers all below it), within a level by id.
- `SUBSTITUTES` is every file of `data/substitutes/`, read through an index that
  `scripts/make-substitutes.mjs` writes before tests and typecheck
  (`substitutes.generated.ts`, not committed). `substituteById(id)` finds one.
  The app ships them in `dist/classics.json` (key `substitutes`), not in `main.js`.
- The finder uses them through `makeable`'s `substitutes` input
  ([what the stock allows](#what-the-stock-allows)).

Vectors: `vectors/substitutes/` and `vectors/makeable/declared-substitute-*`
([vector format](vectors.md#kinds-of-substitute-effects-issue-93)).

# Nutrition

Work package 11 of the [helper plan](helper-plan.md) (issue 94). Code:
`src/nutrition/` (`types.ts`, `figures.ts`, `dish.ts`, `round.ts`). `dishNutrition` and `roundNutrition` return
`{ ok: true, ... }` or `{ ok: false, error }` (`lineFigures` cannot fail); none throws or reads a clock or
random number. The data is the catalogue's `x-nutrition`
([data model](data-model.md#ingredient), [catalogue](ingredient-catalogue.md#nutrition)).

- `dishNutrition(derived, { facts, nutrition, seasonings? })` takes the `dish` and
  `components` of a `deriveClassic` result, the density and unit weight per
  ingredient id and the nutrients per 100 g per id. A component named by a slot
  (or by a line) is written out into its lines and its own amount is not used,
  as in [the finder](#the-shipped-classics-in-the-finder). Each ingredient line
  with an amount is turned into grams by `toGrams` (mass directly, volume by
  the density, count by the unit weight; a range is its middle, as `deriveClassic`
  gives it), multiplied by the figures per 100 g, summed per nutrient and divided
  by the dish's portions. Salt is sodium x 2.5 (`SALT_PER_SODIUM`, Annex I
  point 11 of Regulation (EU) No 1169/2011). Nothing is rounded beyond 12
  significant digits.
- **Coverage.** A line is counted or left out with a reason: `wanted` (not in the
  catalogue yet), `no-amount`, `cannot-convert` (with `missing`: `densityGPerMl`
  or `unitWeightG`), `no-nutrition`, `optional` (an optional slot is not
  counted), `unknown-component` (a component the dish does not have, or one
  that names itself). `coverage` has `counted`, `total` (all lines, components
  written out), `notCounted` (component id, index, ref or wanted name, reason)
  and `massShare`: counted grams over the grams of all lines whose weight is
  known, present only when every line left out has a known weight (otherwise
  the share cannot be stated and is absent).
- **Fibre and salt** are in `perPortion` only when every counted line has the
  figure; otherwise they are absent and named in `notReported`. When nothing is
  counted the figures are zero and `coverage.counted` is 0; the caller says that
  there are no figures.
- **The figures of a line** (`lineFigures(id, lookup)`, `src/nutrition/figures.ts`,
  since 2026-11-21). For each of density, unit weight and nutrients per 100 g:
  the record's own value; else the nearest own value of a record above it (a
  parent carries a value only when it is true of every row below, by the
  [grouping rule](ingredient-catalogue.md#grouping-rule)); else, when the record
  is a group that names a **usual member** (`usualId`, the catalogue's
  `x-group.usual.id`, [usual member](ingredient-catalogue.md#usual-member)) and
  that member is really below it, the member's value by the same two steps. A
  usual member's value serves the group only and is never handed down: "Egg,
  whole, dried" does not get the piece weight of a fresh egg. The result says
  where each value came from (`own`, `parent`, `usual`). So a line "6 eggs" that
  points at `fdc-group-egg-whole` is weighed with 44 g and counted with the
  figures of "Egg, whole, raw, fresh" (FDC 171287), and "a cup of milk" on
  `fdc-group-milk` with the density and figures of whole milk (FDC 172217). The
  amounts shown on the dish are not touched: `deriveClassic` keeps a count a
  count; only the nutrition reads these facts.
- **When figures are shown** (`shown`, since 2026-11-21). The result carries
  `shown: { figures: true }` or `{ figures: false, why, lines }`. `why` is
  `nothing-counted` (no line counted) or `left-out-matters`, with the lines
  that keep the figures back. A line left out does **not** keep them back when
  it is optional (not part of the dish as counted), a **seasoning** (its id is in
  `input.seasonings`; the app passes the ingredients that USDA files under
  "Spices and Herbs", on the record or its nearest parent with a category:
  salt, pepper, spices, dried and fresh herbs, vinegar), an ingredient of at
  most **`LOW_ENERGY_KCAL_PER_100G` = 50 kcal per 100 g** (whatever its amount,
  it lowers the energy of what is counted by at most that per 100 g of it:
  parsley, lemon juice and peel, celery, leafy and watery vegetables), or a
  `wanted` line that names water (the regex of `isWater`; USDA gives tap water
  0 kcal, FDC 173647). Anything else left out keeps the figures back, whatever
  the reason (no amount, weight unknown, no figures, not in the catalogue, a
  component not found). **Why so strict:** the energy of a portion is a sum, and
  a sum without a main part does not read as "less exact" but as a different
  dish: the herb omelette showed "5 kcal / 20 kJ" from its salt and pepper while
  its eggs (weight unknown) and its 90 g of butter (no figures) were left out.
  Counting lines did not catch it ("2 of 5" passed the old rule of two counted
  and a quarter of all, `MIN_COUNTED` and `MIN_SHARE` in the app, now removed);
  `MIN_MEASURED_FIGURES` (0.8 of the lines with a mass) belongs to the
  [characters](#characters), counts lines too, and was never applied to the
  nutrition. The rule here asks of each line left out whether it can carry
  energy, which is what the figure is about. **Judgements, not sources:** the
  50 kcal bound, seasonings by USDA's category, and that a line without
  amount counts like any other (a source that gives butter "for the pan" or
  sugar "to sprinkle" still adds energy). Not proved: that a seasoning with a
  large amount is small (none of the shipped dishes has one).
  taken as given (raw, as bought). The [edible portion](#edible-portion) needs the
  state of each amount, which the shipped dishes do not state, and the catalogue
  has refuse yields only for 162 foods and none for cooked states. The docs
  and the screen say so ([evaluation](nutrition-evaluation.md#what-was-built)).
- **Errors.** `invalid-portions` (portions not above zero),
  `invalid-nutrition` (with `ingredient`: a used figure is negative or not a number).
- `roundNutrition(figures)` is the display step and the only place nutrition is
  rounded. The steps are those of 21 CFR 101.9(c), read at www.ecfr.gov
  (`ROUNDING_SOURCE`): calories to the nearest 5 up to and including 50, the nearest 10
  above (below 2.5 is 0); protein, carbohydrate and fibre to the nearest gram
  (below 0.5 g is 0); fat to the nearest 0.5 g below 5 g, the nearest gram from
  5 g (below 0.5 g is 0); sodium to the nearest 5 mg up to 140 mg and the
  nearest 10 mg above (below 5 mg is 0). Halves round away from zero (`roundMass`).
  **Culina's choices where the rule is silent:** kJ to the nearest 10, and the
  sodium steps applied to the salt equivalent (in mg, shown in g). The EU
  Commission's guidance on rounding could not be read (host refused), so the
  US rule is a display convention, not the EU rule. A negative or non-finite
  figure is `invalid-value` with the `field`.

Vectors: `vectors/nutrition/` ([vector format](vectors.md#kinds-of-nutrition-issue-94)).

# Characters

`dishCharacters(facts, rules)` (`src/characters/evaluate.ts`) says which
characters a dish has. Pure: the facts of the dish and the rules come in as
arguments; the table with its catalogue ids is the app's
(`packages/app/data/dish-characters.json`), every row a judgement.

**Facts.** `lines`: one per ingredient line, components written out, with
`classes` (the ingredient's id, its ancestors, `category:<USDA food
category>`), `g` when the mass is known and fat and energy per 100 g when
the catalogue has them. `techniques`: the technique ids of the steps.
`actions`: the plain action ids of the steps (since 2026-11-24; absent
counts as none).
`stepsKnown`: whether a step names what is done. `course`: the course the
dish states (since 2026-11-21; a shipped dish always states one, a dish of
the notebook none yet).

**A rule** has `when` (any clause gives the character) and `unless` (any
clause takes it away). Every condition of a clause must hold:

| Condition           | Holds when                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------- |
| `ingredients`       | a line has one of the classes (presence)                                                                       |
| `minShare`          | with `ingredients`: their share of the measured mass reaches it; share unknown: holds unless `presence: false` |
| `alsoIngredients`   | each of its lists has a line of one of its classes as well (presence, no share)                                |
| `techniques`        | a step names one of them                                                                                       |
| `withoutTechniques` | no step names one of them, and `stepsKnown`                                                                    |
| `withoutActions`    | no step names one of these plain actions, and `stepsKnown` (since 2026-11-24, for "uncooked")                  |
| `courses`           | the dish states one of them; a dish without a course never matches                                             |
| `fat`, `kcal`       | the figure per 100 g of the measured mass is within `min` and `max`                                            |

`alsoIngredients` and `courses` were added on 2026-11-21 for rules that need
two ingredients together (egg yolk with oil in a cold emulsion; potatoes or
rice with milk) and the course (a dessert with sugar is sweet; a soup is
never fried), see [dish characters](dish-characters.md#every-shipped-dish-read-as-a-cook-would-2026-11-21).

**Coverage.** A share is judged when at least half of the lines have a mass
(`MIN_MEASURED`) and every line of the classes asked has one; otherwise it
is unknown. Fat and energy are judged when at least four of five lines have
a mass (`MIN_MEASURED_FIGURES`) and every measured line has the figure: a
figure of the whole dish is wrong as soon as a main ingredient is left out.
The result carries `coverage` (lines, measured, covered) and for each
character the clause that held and by what (`share` with its value,
`presence`, `technique`, `course`, `figures`).

**Mass of a shipped line** (the app's `conversionOf`, not the engine): the
ingredient's own density and unit weight; else those of the nearest
ingredient above it (as the nutrition view converts); else, for a group, the
one value every food below it that states one agrees on. The egg groups
state no weight; the one egg below each that does gives 44 g (whole), 17 g
(yolk), 33 g (white), USDA portions. Foods that disagree (apples, milks)
give none, and the line stays without mass. The nutrition view does not use
the last step, so it still lists egg lines as not counted.

**Not proven.** No vectors: `test/characters.test.ts` holds hand-computed
cases. The thresholds are in the table, not here, and come from no source.

## The cook's correction

A dish may store what the cook corrects (`characters: { add, remove }`,
[data model](data-model.md#dish)); `src/characters/correct.ts` applies it.
`correctCharacters(computed, correction, order)`: the computed ids without
`remove`, with `add`, in the order of the table (`order`). An id in both
lists is shown: the cook said the dish is so. An id that `order` does not
have is left out, so a row can leave the table. `correctionOf(computed,
shown, order)` is the way back: the difference that turns the computed
set into the shown one, `undefined` when they are equal.
`correctionText` gives the comparison of two versions one text, `+id` for
added and `-id` for taken away (`diffDishVersions`, field `characters`,
after `cuisine`). **Test:** `test/characters.test.ts`, the vector
`vectors/versions/diff-dish-characters.json`.

# Pairing fit in bands

For the ingredients in the pan, `pairingFit` (`packages/engine/src/pairing/fit.ts`)
gives every candidate, not only the best eight of the dish editor's
"Goes with", with a band, the ingredients of the pan it goes with, and
whether the project's own table of kitchen affinities pairs them
(`data/affinities.json`, [kitchen affinities](kitchen-affinities.md),
read by the app). The order is by band, then by how many of the pan's
ingredients the table pairs the candidate with, then by how early the
table names it (the caller's strength), then by score, then by FlavorDB
entity, then in the order given. Decided by the
owner ([daily helper](decisions/daily-helper.md)): the band and the
reason are shown, the number is not.

- **The score** is that of `pairingsForDish`, from one function
  (`standOut` in `pair.ts`): for each ingredient of the pan of another
  family with which the candidate shares at least 5 molecules, how many
  spreads its weighted overlap lies above its usual overlap; summed and
  divided by the number of ingredients in the pan
  ([pairings](decisions/flavordb.md)). A candidate of the same entity
  as an ingredient of the pan (another tomato beside the tomato) is not
  measured against itself; that one counts 0.
- **The bands** (changed 2026-12-20, [useful first](decisions/useful-first.md)):
  the caller's table decides first. `strong`: the table pairs the candidate
  with at least two of the pan's ingredients (with the one, for a pan of
  one); `some`: with one. Only then the flavour score: `maybe` from 0.25
  (`FIT_SOME`), `little` below it (also at 0 and below 0). The score
  no longer gives `strong` or `some` on its own: shared flavour molecules
  are a tie-breaker and a weaker last band. `bandOf` still gives the old
  three-way split of a score (`strong` from `FIT_STRONG` 0.75, `some` from
  0.25, `little`), for the thresholds below; `pairingFit` calls both the
  score bands `maybe`. The thresholds are inclusive.
- **`none`, no data**: a candidate the table does not pair and without a FlavorDB link (93 of the
  795 catalogue ingredients, groups included, by their own link or that
  of a group above them), linked to an entity with fewer than 10
  molecules (105 more, cream among them), or without a spread, and
  every candidate when no ingredient of the pan has data. These come
  after every other candidate, in the order given, with nothing named
  as the reason. `none` says the data cannot speak; it is never a bad
  fit. A candidate the table pairs is never `none`, whatever the flavour
  data says (cream, with mushrooms, is `some`).
- **What a band means**: `strong` and `some`, that cooks combine it with
  what is in the pan (the project's own judgement, unreviewed by a cook);
  `maybe`, that it shares flavour molecules with the pan, more than it
  usually does with anything; `little`, that the molecules give no reason,
  not that it does not go.

**How the thresholds were chosen.** Every shipped dish whose ingredient
lines have a link (all 135 files) was taken as a pan of its linked
entities (6.2 on average), and every linked entity (248) as a
candidate: 28,360 scores. The score is already relative to each
candidate's own usual (the baseline), so one scale serves all. Its
95th percentile is 0.739 and its 80th 0.198; rounded to the nearest
quarter, 0.75 and 0.25. So about one score in twenty is strong (4.9 %),
and about one in six some or strong (17.7 %); 31 % lie above 0. Over
the first one, two, three and four ingredients of each dish the 95th
percentile is 1.66, 1.05, 0.83 and 0.76: a pan of one or two
ingredients gives more strong rows, since a single ingredient's
overlaps are not averaged with others. The rule and the two numbers
are pinned by `test/pairing-fit-data.test.ts` in the app (a change of
data or rule that moves a percentile off its quarter fails) and by the
vector `fit-band-thresholds`.

For the owner's pan of 2026-11-27 (carrots, mushrooms, onions, coconut
oil), of the 769 catalogue ingredients not in it, with the flavour data
alone 209 were strong, 120 some, 245 little and 195 none (milk was strong,
oranges strong). Since 2026-12-20: 71 strong, 108 some, 204 might work, 217
little, 184 none (members of the groups the table names count, the screen
lists the group once); coconut milk, soy sauce, coriander, chili, butter,
lemon juice, garlic and ginger lead the strong band, milk and oranges are
"might work" ([the pan test](kitchen-affinities.md#the-pan-that-led-to-this)).
The editor's "Goes with" is unchanged: it still offers the eight of the
flavour data, as in `test/pairing-fit-data.test.ts`.

**What the tests do not prove**: that a band matches what a cook
tastes. The vectors are constructed and check the rule (their expected
values were computed again by a second implementation, a Python script
of 2026-11-27, not kept); the data test only pins what the rule gives
on the data fetched on 2026-11-23. Nobody tasted any of it.

# Vectors

`packages/engine/vectors/units/` (conversion for every unit pair,
rounding, the three scalings), `vectors/percentages/` (baker's
percentages, formulas, hydration, the zero-flour and the unequal-base
errors), `vectors/ratios/templates/` (derivative resolution, nested
derivatives, every error code, family queries, the range check in all
three positions and on the bounds, a template without range, scaling from
an anchor, percentages) `vectors/ratios/salt/` (three bases, errors) and `vectors/components/` (flat, two- and three-level nesting, the 200 g of 800 g example, `outputG`, percent lines, unmeasured lines, every error, yield with loss and gain and unknown, edible round trip, a yield above 100, unknown yield, portions), `vectors/stock/` (remaining days in the future, today, past, without use-by, presence only, from a recorded shelf life, suggestions, using up an amount), `vectors/pairing/fit-*` (the bands at and around their thresholds, the order, the `none` group, a pan the data does not know, what is in the pan left out, the proven mark) in the format of [the vector format](vectors.md)[^vectors]. Each
names its basis. Expected numbers are plain arithmetic written out in
the vector's `source`; densities and unit weights in vectors are
synthetic and say so. `test/units-vectors.test.ts` and
`test/percentages-vectors.test.ts`, `test/templates-vectors.test.ts`,
`test/salt-vectors.test.ts` and `test/components-vectors.test.ts` run every file, fail on an unknown
kind and on an empty folder. The scaling property test (`test/scale.test.ts`)
scales 200 fixed factors from 0.001 to 1000 by k and then 1/k and
requires the original within a relative 1e-12.

The component property test (`test/components-property.test.ts`) builds
300 nested components of depth up to 4 from a fixed-seed generator and
requires `rawG` to equal the input weight computed on the side (the sum
over leaves of g times the product of the use fractions along the path)
within a relative 1e-12; with every sub-component's yield equal to its
own input, `rawG` equals the top component's `inputG`.
