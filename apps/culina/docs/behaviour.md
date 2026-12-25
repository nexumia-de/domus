---
type: Specification
title: Behaviour
description: Screens, navigation, the ratio list and cards with the calculator and the neutral range display, the component and dish screens with role slots, interaction rules, states, offline behaviour and the installability check of Cook's Workbench, each rule with the test that checks it.
tags: [behaviour, ui, navigation, pwa, accessibility]
generated: { by: claude-code/2.1.326, at: 2026-11-18 }
sources:
  - id: wcag
    title: 'W3C, Web Content Accessibility Guidelines (WCAG) 2.2, read 2026-11-18: 2.4.3 Focus Order, 2.4.7 Focus Visible, 2.5.5 Target Size (Enhanced), 4.1.2 Name, Role, Value'
    url: https://www.w3.org/TR/WCAG22/
  - id: mixtura
    title: "Mixtura's behaviour document (docs/behaviour.md in nexumia-de/mixtura), read for the shared conventions: one back stack, no focused field on open, 44 px targets, no data leaving the device"
    url: ../../mixtura
---

# Behaviour

What Cook's Workbench does today. It has four screens; Ratios, Components
and Dishes have their content, and Components and Dishes can be written and
edited by the user ([editor](#editor)); what is entered is kept in the local
store. Colours, type and layout are in
[design](design.md). The audience is an experienced cook who wants the
numbers fast: no tutorial, no first-run tour. The same conventions as
Mixtura[^mixtura].

# Screens

| Screen   | Route                                                                                              | Today                                                                                                                                                                                                                                                                                                              | Source                                               |
| -------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| Ratios   | `#/ratios`, `#/ratios/<id>`                                                                        | The ratio list and the ratio cards ([below](#ratios))                                                                                                                                                                                                                                                              | `src/screens/ratios.ts`                              |
| Notebook | `#/components`, `#/components/<id>`, `#/dishes`, `#/dishes/<id>`, `#/dishes/random`, `#/variety`   | Called Mine since 2026-12-20. Three parts, My dishes, Components and Variety (`#/variety`, [below](#variety)): the lists and the screens of one entry; My dishes lists the favourites and the own dishes ([below](#mine-says-where-one-is-2026-12-23), [components](#components), [dishes](#dishes))               | `src/screens/components.ts`, `src/screens/dishes.ts` |
| Cook     | `#/cook`, `#/cook/have`, `#/cook/now`, `#/cook/<id>/with`, `#/classic/<id>`, `#/classic/<id>/cook` | One screen: the one list of every dish, own and shipped, under the one filter, with "Only with what I have" and the order "Use up first", the way to the stock, and the way to "What I have"; the first screen ([below](#cook), [the one list](#one-filter-over-every-dish), [decision](decisions/cook-screen.md)) | `src/screens/cook/`, `src/screens/dish-list.ts`      |
| Stock    | `#/stock`, `#/stock/add`, `#/stock/<id>/edit`                                                      | Reached from Cook, "Stock": the list, the quick entry and the detail of one item ([below](#stock))                                                                                                                                                                                                                 | `src/screens/stock/`                                 |
| Settings | `#/settings` (the gear in the header)                                                              | Language and theme (Follow device, Light, Dark: the frame's segmented buttons), Your data (export, import, reminder; [below](#export-and-import)), the statement that data stays on the device, the engine name                                                                                                    | `src/screens/settings.ts`                            |

An unknown route (`#/nope`, empty), and the old start screen `#/start`,
show Cook and rewrite the URL to `#/cook` without a new history entry. The
old address `#/cook/use-up` keeps the order "Use up first" and is rewritten
to `#/cook`; the old addresses of the country lists, `#/classics` and
`#/classics/<country>`, set the one filter to the shipped dishes (of that
country) and are rewritten to `#/cook`, also without a new history entry
([below](#one-filter-over-every-dish), [decision](decisions/cook-screen.md)).
**Test:** `test/router.test.ts`, `test/cook-list.test.ts`, `e2e/smoke.mjs`,
`e2e/navigation.mjs`, `e2e/dish-browse.mjs`.

# Ratios

The seed templates of the engine (`SEED_TEMPLATES`, 12 today), shown by
`src/screens/ratios.ts`, `ratio-list.ts`, `ratio-card.ts`,
`ratio-calculator.ts` and `ratio-compare.ts`. All arithmetic is the
engine's; the app formats. The pure view logic is in `src/ratios/`
(`families.ts`, `search.ts`, `parse.ts`, `calc.ts`, `compare.ts`,
`format.ts`), without DOM. A ratio is read only; the calculator's amounts can
start a component ([editor](#editor)).

**Routes.** `#/ratios` is the list, `#/ratios/<templateId>` a card. An
unknown id shows the list with a quiet line ("That ratio is not in the
list.") and keeps the URL. Back is the browser history. **Test:**
`test/router.test.ts`, `e2e/ratios.mjs`.

**List.** A search field at the top (not focused when the screen opens),
case-insensitive substring of the name, trimmed; an empty search shows
all. Every ratio is one link, at least 44 px high, with the name and the
ratio in short form in template order ("3 : 2 : 1", "flour : fat :
water"). The names and the role words are the user's language (the shipped ratios have their names and
notes in `strings.ratios.seed`, the role words in `strings.roles`, so German shows "Brotteig, Verhältnis" and
"Mehl : Wasser"); a ratio of the user's own is shown as typed. The search finds a ratio by the name shown.
No match: one quiet line. Ratios are grouped by family (the root
of the lineage, root first, then variations in seed order). **A heading
never repeats a row**: a family of one member has none, and a shipped
family is headed by what it makes (`strings.ratios.families`, by the id
of the root), not by its first row. The seed has two families with
headings, "Bread dough" (rows "Bread dough, ratio" and "Bread dough,
baker's percentages") and "Roux" (rows "Roux with clarified butter" and
"Roux with whole butter"; the root was named "Roux" until issue 56); the
other templates are single rows. A family without a name of its own
(none today) would be headed by its root's name. The search text stays when
a card opens and when the user comes back. **Test:**
`test/ratios-view.test.ts`, `e2e/ratios.mjs`.

**Card.** Name; table of parts (ingredient role, parts, percent of the
anchor from `templatePercent` where the template has one); the usual range
as plain text beside the part ("usual 1.8-2", only where the template
gives one); the source line (author, title and page of the template's `references`, for example "Source:
Michael Ruhlman, Ratio, p. 17"; the template's `source` is a pointer into the repository and is never
shown; a ratio without references has no source line); a short note where one is worth showing (a
cross-reference by id is not shown as text);
the family (a "Variation of" link to the parent and a "Variations" list of
links to the children, none where there are none); the calculator; "Compare my amounts". On a phone (below 720 px) the
card is its own screen with a link back to the list; from 720 px the list
stays in a column beside the card, the open card marked with
`aria-current`. **Test:** `e2e/ratios.mjs` at 360 and 1000 px, `e2e/ratio-family.mjs` for the family links.

**Calculator.** A radio group chooses what is entered:

| Mode                | Entry                                     | Result per role                                                   | Engine                       |
| ------------------- | ----------------------------------------- | ----------------------------------------------------------------- | ---------------------------- |
| From one ingredient | a role, an amount, a unit (g, kg, oz, lb) | amount x parts of the role / parts of the weighed one             | `toGrams`, `scaleFromAnchor` |
| Total weight        | an amount, a unit                         | the role's share of the template's parts                          | `toGrams`                    |
| Factor              | a number                                  | parts times the factor, **one part is one gram times the factor** | none                         |

Results update on every input and are shown in the unit chosen with
"Show amounts in" (g by default). Display: the grams are rounded once with
the engine's `roundMass` and `displayStep` (0.1 g below 10 g, else 1 g;
333.33 g shows as 333 g, 247.5 g as 248 g), then converted with `convert`;
kg and lb show 3 decimals, oz 2, which only trims conversion noise. Numbers
sit right-aligned with tabular figures.

**Number entry.** `500`, `500.5` and `500,5` (comma as decimal mark),
trimmed, are numbers; everything else, and anything not above 0, is not.
The hint "Enter a number above 0." appears under the field (inline,
`aria-live`, field `aria-invalid`, dashed outline), never a dialog. The
previous results stay visible, dimmed with the `--dim` token, not red. An
empty field shows no hint and no results. **Test:** `test/ratios-view.test.ts`,
`e2e/ratios.mjs` (also asserts that no dialog opens).

**Cautions.** A quiet note under the results: "Cooking time does not scale
with the amounts." always when something is calculated (the parts read as
grams are no real reference batch), and "Salt does not scale linearly:
taste." when the engine's `cautionsFor` flags `salt-not-linear`, that is
when the template has a role `salt` (the engine gives no flag at factor 1).

**Compare my amounts.** A collapsible `<details>`, closed by default. The
cook enters grams per role, starting with the anchor; the app shows, from
`checkRatio`, the parts each role comes to, the template's parts and the
difference, and where the template has a range one neutral phrase:
"below the usual range by 0.3", "within the usual range", "above the usual
range by 0.2" (the bounds belong to "within"). A role left blank says "not
entered". No red, no warning icon. **Test:** `test/ratios-compare.test.ts`
(vectors `ratio-check-pie-dough`, `ratio-check-below-range`),
`e2e/ratios.mjs` (bread dough salt 8, 9, 10, 11 g on 500 g flour).

**The wording rule.** No text says that a recipe or a ratio is wrong,
invalid, failed or missing, and none says too much or too little (the only
word about the entry itself is the number hint above). **Test:**
`test/strings.test.ts` scans every `strings-*.ts` and, with the German words
(falsch, Fehler, fehlt, zu viel, zu wenig, schlecht, ungültig and their forms), every file in
`src/de/`;
`e2e/ratios.mjs` scans the rendered card.

**Calculator output equals the engine vectors.** `test/ratios-calc.test.ts`
reads `scale-anchor-pasta-egg` (3:2 from 165 g egg), `scale-anchor-three-roles`
(3:2:1 from 80 g water) and `percent-ratio-to-bakers` (5:3, 100 g flour
gives 100 and 60) from disk and checks `calc.ts` in all three modes and in
four units; `e2e/ratios.mjs` enters the same weights in the browser and
compares the displayed amounts with those vectors (via
`e2e/ratio-fixture.mjs`), and 500 g flour in pie dough 3:2:1 (500, 333.33...,
166.66...; displayed 500 g, 333 g, 167 g).

**Variations.** Derivatives may change parts (`set`, issue 51), so the seed
has two families: `roux` with `roux-whole-butter`, and `bread-dough-ratio`
with `bread-dough-bakers-percent`. The list shows them under headings and
the cards link to each other. Grouping and links are unit-tested with
fixture templates (`test/ratios-view.test.ts`); the seed itself is pinned
by the engine's `test/seed-templates-pinned.test.ts`. The browser test
`e2e/ratio-family.mjs` (called from `e2e/ratios.mjs`) checks the headings,
the "Variations" and "Variation of" links and the way back with the
browser's back (`page.goBack()`).

# Components

`src/screens/components.ts` (list), `component-detail.ts` and its parts
`component-lines.ts`, `component-yield.ts`, `component-scale.ts`, with the
view logic without DOM in `src/components/` (`lines.ts`, `figures.ts`,
`raw.ts`, `names.ts`). All arithmetic is the engine's (`componentLineGrams`,
`bakersPercent`, `componentYield`, `expandComponent`, `portionsFromYield`,
`toPurchased`); the app rounds once for display (`src/shared/mass.ts`).

**Keeps and the stock (meal prep, since 2026-11-20).** The editor has a
section **Keeps** after the yield: one row per storage place (fridge,
freezer, pantry; "Add a storage place" offers the first one not used yet)
with the days and a line on how it is kept. The figures are the user's own
and are stored with the source `user`; the app proposes none, because a
shelf life is a food-safety figure. Save refuses days that are no whole
number and a place given twice, at the row. The component shows the
entries ("Fridge: 3 days · airtight") and, on its current version, the
button **Made it: put it in stock**: it stores a new stock item for the
component, prepared today, and opens it. The stock item has a new field
**Where it lies**. Without it the dates of every place the component keeps
in are offered; with it only that place counts, and the use-by date is
derived from the day of preparation and the component's days
(`shelfLifeOf` in `src/screens/stock/lookup.ts`, the engine's
`stockExpiry` and `useBySuggestions`). The date is shown and counted in
the stock list, and never written into the item. Each "Made it" is a batch
of its own, so two batches keep their own dates. **Test:**
`test/meal-prep.test.ts`, `e2e/meal-prep.mjs`; in the engine
`test/keeps.test.ts`. Not proved: looked at in Chromium at 360 px in
English only; the test store is the in-memory one.

**Steps and cooking (since 2026-11-20).** A component with `steps` shows
them under **Steps**, one line per step: the word, the lines it uses, time,
temperature, the note ("Searing: Beef · 10 min · until brown"); a copied
step shows its text. Below stands **Cook step by step**, which opens
`#/components/<id>/cook` (`src/screens/component-cook.ts`, since
2026-11-21 the one cook screen of every origin, [dishes](#dishes)): the
screen of the shipped dishes with the component's own steps, one step at a time with
the lines it uses and their amounts, time and temperature, the note of a
skill at its first step until the skill is marked as learned, and the
handling rules of the ingredients in the step, "Instead" on a line
with substitutes, and the component's lines in "Whole recipe"
(`ownCookView` in `src/components/steps-view.ts`; the notes are placed by
the same `techniqueNotes` and `handlingNotes` as for a shipped dish). A
handling rule shows only for an ingredient that is in the catalogue or
under one of its groups: an ingredient the user made up has no rule. A
whole dish is cooked the same way ([dishes](#dishes)). **Test:**
`test/steps-view.test.ts`, `test/router.test.ts`, `e2e/steps-kit.mjs`.

**Data and the example-data rule.** Records come from the notebook in memory
(`src/notebook/`: `listComponents`, `getComponent`, `listDishes`, `getDish`,
`ingredientName`, `factsByIngredient`), filled from the local store at
startup ([editor](#editor)). The hand-written example set stays in
`src/demo/` as plain data: 12 ingredients, 5 components and 2 dishes, valid
against the schemas, no `validateModel` finding, every name, note and yield
source says "Example", all numbers are made-up round figures, none is a real
recipe or a real yield. It reaches the store only through "Add example
data". **Test:** `test/demo-data.test.ts`.

**Routes and list.** `#/components` is the list, `#/components/<id>` the
screen; an unknown id shows the list with a quiet line and keeps the URL.
Search by name works as on the ratio list (trimmed, case-insensitive, text
kept when a screen opens and when the user comes back). Phone: the screen is
its own page; from 720 px the list stays beside it, the open entry marked
with `aria-current`. **Test:** `e2e/components.mjs` at 360 and 1000 px.

**Shipped components in the same list** (since 2026-11-22, issue 44 point 4,
decided by the owner). The list (`src/screens/notebook-list.ts`, the same
pane as My dishes; rows in `src/components/list.ts`) holds the notebook's components and every component
of every shipped dish and base, a base's alternatives included
(`shippedEntries` in `src/components/shipped.ts`): 82 from the 68 dishes on
2026-11-23. Two groups, each under a heading: "In my notebook" first (in its
order; while it has none, it says so and offers the example data), then
"Shipped with the app", sorted by the dish's name and then in file order, so
the parts of one dish stand together. A shipped row says "Shipped"
("Mitgeliefert") and names its dish under the name ("Sauce · Shipped ·
Tomato sauce"). Beside the search, a select **From** with "All components",
"Mine" and "Shipped" (the origin values of the [one filter](#one-filter-over-every-dish),
kept while the page is open, not stored) leaves a group out; the search also
finds a shipped component by its dish's name. Nothing shipped is written to
the store. The dish editor, Swap and the finder still offer only the
notebook's components (`listComponents` is unchanged).

**A shipped component** opens at `#/components/<classic id>.<component id>`
(`shippedKey`, `parseShippedKey`): ids are slugs or `u-` plus a UUID and hold
no dot, so the address cannot meet an own id or `new`; the router is
unchanged. The screen (`src/screens/shipped-component.ts`) is read-only: the
name, the role and "Shipped with the app", "Part of <dish>" (a link to the
dish), Keep in my notebook, the portions of the dish (shared with the dish
screen) with "The amounts are for these portions of the whole dish", the
lines with their amounts (the dish screen's own view, `dishView` through
`deriveClassic`; a line that names another shipped component links it, with
the "component" tag), the component's own steps numbered from 1 (`cookView`),
and the dish's source closed at the foot, its remarks narrowed to this
component's lines and steps. No edit, no history, no versions, no "Cook step
by step" (the dish has it). **Keep in my notebook** copies the component and
the components its lines name as version 1 of own components with their role
and origin (`keepShippedComponent` in `src/classics/keep.ts`, the engine's
`copyClassicComponent`, [engine rules](engine-rules.md));
the ingredients are adopted from the catalogue as when a dish is kept; then the
new component opens. The components it names are written before it, so a
store failure half way never leaves a component naming one that is not there
(`test/components-shipped-order.test.ts` pins the order). **Not rolled back:**
a store failure half way leaves the ingredients already adopted and the
components already written in the notebook, as when a whole dish is kept; the
screen shows the store's message under the button. No test makes the store fail half
way. A component whose lines, or those of a component it
names, still have an ingredient the catalogue lacks shows "This component
cannot be kept yet: the notebook does not know Water. The recipe stays here to
cook." instead of the button (40 of the 59 on that day, mostly for water; since 2026-11-24 water is a catalogue ingredient and no recipe is held back for it).
**Test:** `test/components-shipped.test.ts` (fictional example dishes,
in-memory store), `e2e/components-shipped.mjs` (the real shipped content, 360
and 1000 px, English and German). Not proved: a screen reader; a real phone.

**Component screen**, top to bottom: name and usual role; **Lines** (name,
grams, and the percent of the `percentBase` where the component has one; a
sub-component line is a link with a small "component" tag and opens that
component, one level only, no inline tree; a line without an amount says
"to taste" and has no number; under an ingredient line with a state and a
recorded yield for it, "buy about X g" from `toPurchased`, and nothing where
none is recorded, never 100 %); **Yield** (input, output, loss, yield percent
and the output's source; a gain is called gain); **Scale** (the output weight
wanted in grams, or a factor when the component has no output weight);
**Portions** (only with an output weight: the weight of one portion gives
"About 2.7 portions: 2 whole, 50 g left over."); **What goes in, all the way
down** (raw ingredients through every nesting level for the wanted output,
one row per ingredient and state, a total, and the lines without an amount
listed apart). Without an entry the list is the recipe as written; the line
table always shows the recipe as written.

**"Not weighed yet".** A component without a recorded output shows the
neutral line "Output not weighed yet" and a factor field instead of the
output field; it cannot be used by weight inside another component, and the
screens say so where that matters (below). **Test:** `test/components-view.test.ts`,
`e2e/components.mjs`.

**Engine errors never crash a screen.** A cycle, an unknown component, a
percent line whose base cannot be weighed, an output weight asked of a
component that has none, or an unusable number gives one
quiet sentence in the place of the amounts ("These components use each other
in a circle: ...", "The output of X is not weighed yet, so it cannot be
scaled."), and the rest of the screen renders. **Test:**
`test/components-view.test.ts` with the engine's error vectors and a broken
fixture.

**Amounts as a cook writes them (since 2026-11-21).** A tester found that
one onion written as "1 pcs" (an ingredient without a piece weight) replaced
the lines, the yield and the raw list with one sentence, and that the steps
then named the lines by their ids ("Simmering: fdc-group-tomatoes"),
because the step lines took their names from the same engine result as the
amounts. Now:

- **One line that cannot be weighed is one line.** The engine lists it in
  `unconverted` and leaves it out of the sums, as a line without amount
  ([engine rules](engine-rules.md#line-grams)). The Lines table shows it as
  written ("1 pcs", "1 Stück") with a quiet note ("no piece weight recorded,
  not in the sums"); the yield's input adds up the other lines and says "The
  input counts only the lines whose amount can be weighed."; the raw list
  adds up the rest and lists it under "Not weighed"; the editor shows the
  same note in place of the line's figure; the dish and cook screens show
  it with its amount (pieces scaled and rounded to a half) and the note
  beside its own; the nutrition lists it as not counted. A dish that needs
  such a component by weight, and the component has no recorded output,
  cannot scale it (since 2026-11-24: its run's weight is not known without
  that line; before, the run was weighed without it and the sauce came out
  too large without a word): the dish and cook screens show it as written,
  one run, under "Quick tomato sauce cannot be scaled: Onion has no weight
  here. Weigh its output, or give Onion a weight. For one run as written.",
  and the total list leaves it out under "Not added up" (`test/amounts-written.test.ts` B,
  `e2e/amounts-written.mjs`). Only a percent line
  that rests on such a line still gives the one sentence.
- **A name is never an id.** Every line, on every screen, takes its name
  from the notebook (`refName`), whatever the engine says about the amounts
  (`lineViews` in `src/components/steps-view.ts`). An id shows only where
  the record itself is gone.
- **One rule for an unweighed component in a dish.** The dish's total list
  and its cook screen both take one run of a component without a weighed
  output as weighing what goes into it (the engine's `withoutYield:
'input'` and `runGrams`), so they give the same amounts; the total list
  says quietly "The output of X is not weighed: one run is taken as
  weighing what goes in." Before, the total list left the component out
  ("Not added up") while the cook screen computed it. The component's own
  screen still scales by a factor until it has an output weight.
- **Pieces and spoons.** A piece count is shown in quarters below one
  piece (¼, ½, ¾, 1), in halves from one ("1½", "5"), and as "a little" below
  an eighth; the exact count is not written beside it, since a piece is cut by
  eye. Where the catalogue gives the ingredient a piece name (`x-kitchen.piece`,
  [kitchen names](ingredient-catalogue.md#kitchen-names)) the dish page writes
  the figure before the noun in place of "pcs" and the name: "¼ Onion", "1½
  Onions", "2–3 Bay leaves"; the noun is singular up to one shown piece and
  plural above, a range by its top (German "¼ Zwiebel", "1½ Zwiebeln"). Where
  there is none, or the line is not a catalogue ingredient, the unit stays: "¼
  pcs". A volume
  the source wrote in a spoon or cup is shown in that measure to a quarter
  ("½ tbsp", "1 cup"), the millilitres beside where they differ. Both rules
  are the engine's (`roundPieces`, `roundMeasure`,
  [engine rules](engine-rules.md#rounding)) and change only what is shown:
  the derived amounts, the sums and the nutrition keep the exact figures.
- **Unit names.** Every unit has a name per language in one table
  (`strings.units`, written through `src/shared/units.ts`): the unit
  selects of the editors and the stock, the stock rows, the finder's
  shortfalls and the history ("1 Stück → 100 g"). German: g, kg, oz, lb,
  ml, l, TL, EL, Tasse, Flüssigunze (brit.), Gill (brit.), Pint (brit.),
  Quart (brit.), Stück; English: tsp, tbsp, cup, fl oz (UK), gill (UK),
  pint (UK), quart (UK), pcs. The stored value stays the unit id.

**Test:** `test/amounts-written.test.ts` (the tester's sauce: rows, input,
step names, cook amounts, dish total list and cook screen by one rule,
pieces and spoons, unit names), `test/components-view.test.ts`,
`test/dishes-view.test.ts`; in the engine `test/components.test.ts` and the
vectors `expand-unconverted-*`, `expand-without-yield-*`,
`expand-error-cannot-convert-percent-base`, `yield-unconverted-line`,
`round-pieces-*`, `round-measure-*`, `household-measure-*`;
`e2e/amounts-written.mjs` (the sauce and a dish at 360 px in English and
German: lines, input, raw list, step names, both cook screens, the
dish's total list and note, the editor's unit names). Not proved: a real
phone, desktop width, the stock and history screens in a browser (the unit
names there are checked through `unitName` only); the rounding steps (a
half, a quarter) are an assumption without a source.

**Amounts equal the engine.** `test/components-view.test.ts` reads
`expand-three-level`, `expand-fractional-sub-component`,
`expand-output-g-nested`, `expand-percent-lines`,
`expand-aggregates-by-state-and-role`, `expand-unmeasured-nested`,
`yield-loss`, `yield-gain`, `yield-unknown`, `portions-remainder`,
`portions-exact`, `portions-binary-noise` and the error vectors from disk and
checks the view functions against them and against direct engine calls on
the example data. `e2e/components.mjs` loads it through "Add example data" and compares the rendered tables with numbers
that `e2e/notebook-fixture.mjs` computes by calling the engine on the example
data (200 g of the sauce, three levels deep, 75 g portions, a factor of 2,
the dough's percentages).

# Dishes

`src/screens/dishes.ts`, `dish-detail.ts`, `dish-slots.ts`, `stepper.ts`;
view logic in `src/dishes/` (`shown.ts`, `slots.ts`, `raw.ts`, `roles.ts`).

**One dish screen and one cook screen for both origins (since
2026-11-21).** A dish looks and works the same whether it is in the
notebook or shipped. One view model, `ShownDish` in `src/dishes/shown.ts`
(pure, no DOM), is built from a shipped classic (`shownOfClassic`, through
`deriveClassic`: `dishView`, `cookView`, `nutritionView`, `entryOfClassic`)
and from a dish of the notebook (`shownOfDish`: `slotRows`, `dishParts`,
`dishRaw`, `ownNutritionView`, `entryOfDish`). One screen module,
`src/screens/dish-detail.ts`, draws it for `#/dishes/<id>` and
`#/classic/<id>`; one cook screen module, `src/screens/component-cook.ts`,
serves `#/dishes/<id>/cook`, `#/components/<id>/cook` and
`#/classic/<id>/cook`. The addresses did not change.

**Width (since 2026-12-06, issue 55).** The page of a dish is one reading
column of at most `--content-w` (720 px, `.dish-card`), so its rows do not
run the width of a wide window (the name and the star stand in the frame's
header). From 720 px
it stands beside a list as an own dish stands beside My dishes: a
shipped dish (`#/classic/<id>`), unless it is a favourite opened from My
dishes, beside Cook's one list (`.cook-pane`, named
"Cook" for assistive technology like the Notebook's pane beside a dish: the
dish list with its filter, the dish shown marked `aria-current`; the arrow back
in the header is hidden there); on a phone the list is hidden and the dish is
its own screen, with the arrow "Back to the list". The list on that pane is the one of Cook, the same
filter and order. **Test:** `e2e/dish-page.mjs` (1280 and 360 px, English and
German: the column at most 720 px beside the list, the star in the header,
the list hidden on a phone, the onion as a figure and its noun, the two texts).
Not proved: a real desktop window, a screen reader, the pane with a long list.

- **Top to bottom, for both:** Back; the name in full
  ([below](#the-name-of-the-dish)); the original name (only a
  shipped dish has one); the **quiet line**: course, cuisine, "Without
  meat and fish" or "With meat or fish", and the origin ("In my notebook",
  "Shipped with the app"), each part only where it is known (an own
  dish's course and cuisine are read where the record has them, its meat
  flag is the derived one of the lists and is left out when not known);
  the note of an own dish; what the dish can do (own: version, Edit and
  the rest as before; shipped: **Copy to my notebook to change it**, the same
  copy as the end of cooking's "Keep in my notebook", left out for a dish with an ingredient the catalogue
  lacks; since 2026-11-24 a copy's ingredient slots hold their amount per
  portion, so it shows its shipped dish's amounts at any portions; a copy
  kept before holds the total, `portions` times too much, which only the
  pizza, the miso ramen, the soup with dumplings and the risotto have
  (their ingredient slots), and is not rewritten: keeping the dish again
  gives a right copy, and what becomes of old copies is a question for the
  owner ([data model](data-model.md#dish),
  [dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24));
  **Test:** `test/kept-characters.test.ts`); the character chips (without "with meat" and "with fish", which
  the quiet line says); **Portions**; **Ingredients**, a heading per
  component and, where something is left for it, "For the dish"
  ([no part twice](#no-part-twice)), each line with its amount for the
  portions, its note, "optional", the settled mark of a shipped line and
  "Instead" where there are substitutes; for an own dish the role slots
  with Swap ([below](#dishes)); **Method**, every step grouped by the part
  it belongs to; the day it was last cooked with **Cooked today** and the
  verdict ([below](#the-date-a-dish-was-cooked), after the method since issue
  102, where it was under the name before); for an own dish "What goes in,
  all the way down"; **Dishes like this**, only
  where some dish is alike enough ([below](#dishes-like-this)); then behind
  a tap **Goes with**, **Nutrition per portion** and, for a shipped dish,
  **Source**. **Cook step by step**, where there are steps, stands in a bar
  that sticks above the bottom navigation (issue 102), as Back and Next do
  while cooking, so that the page's main action is on its first screen and
  stays there while it scrolls (`e2e/classics-finder.mjs` checks it in view
  at 360 x 720).
- **Portions** are kept in memory per dish while the app is open
  (`src/classics/session.ts`): a shipped dish starts at 2, an own dish at
  its stored `portions` or 1. The cook screen cooks the portions chosen on
  the dish screen, for both origins; before, an own dish was always
  cooked for its stored portions.
- **An own dish's ingredients.** Every component the dish makes is a group
  with its lines at what the dish needs of it: a component that fills a
  slot by the grams its slots ask for over one run, as when cooking, and,
  since 2026-11-24, each component its lines name too, by the line's grams
  over one run of it, or one run per run where the line has no amount
  (before, a nested component had no group and no steps: a kept crème
  caramel showed no caramel). One run weighs what the engine says
  (`runWeight`: its yield, else what goes in, with one run of a component
  named without an amount), for the ingredients, the cook screen, the
  total list and the nutrition alike (`dishParts`, `dishRaw`; until the
  review of 2026-11-24 the ingredients left the nested run out and showed
  500 g of pasta where the total list said 417 g). The runs of one
  component from every place it is needed add up, whatever the order of the
  slots. **A run whose weight is not known is not scaled** (since the second
  review): a component without a yield with a line that cannot be weighed
  (no density or piece weight), or named by mass while its run holds tap
  water, is shown as written, one run, under a quiet line that names the
  cause and what would help, on the page under its heading and on the cook
  screen at every step of it, under the amounts: for a line that cannot be
  weighed "Béchamel cannot be scaled: milk has no weight here. Weigh its
  output, or give milk a weight. For one run as written." ("Béchamel lässt
  sich nicht skalieren: Milch hat hier kein Gewicht. Wiege das Ergebnis
  oder gib Milch ein Gewicht. Für einen Ansatz wie notiert."); for a run
  that holds tap water "The output of Boiled green beans is not weighed
  yet, so it cannot be scaled. For one run as written." ("Das Ergebnis von
  Gekochte grüne Bohnen ist noch nicht gewogen, deshalb lässt es sich nicht
  skalieren. Für einen Ansatz wie notiert."); the total list and the
  nutrition list it under "Not added up" with all but the last sentence.
  Both rules are open questions for the owner
  ([dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24)); before, the line was left out of the run's weight and the
  amounts came out too large without a word. Parts come in the order the
  notebook keeps components (by name). A component ready in stock still
  lists its lines, and what is below it is not made.
  **Test:** `test/dish-nested-run.test.ts`, `test/kept-characters.test.ts`. The "For the dish" lines are the slots with their totals; a component without a total of its own is not repeated there
  ([no part twice](#no-part-twice)).
  The role slot table below says the same totals again, with the role,
  the amount per portion and Swap.
- **An own dish's method** lists every step the cook screen cooks, the
  components' first, one line per step as on a component ("Pan-frying:
  Beef · 8 min"); before, only the assembly was listed.
- **Nutrition per portion of an own dish** counts its raw ingredients all
  the way down (`dishRaw`, the engine's expansion) with the same
  `dishNutrition`, rounding, coverage and words as a shipped dish. An
  optional slot is not counted, as on a shipped dish. A component slot
  without an amount is one run of the component at the dish's stored
  portions, and a component named without an amount inside another one run
  of it (since 2026-11-24, the rule of a shipped dish; before, such a slot
  was "not added up" and hid the figures of every kept copy). A dish that
  stores no portions does not add such a slot up and shows no figures, as
  before: what one run makes is not known (`runsWithoutAmount`;
  [dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24)).
  A line without an
  amount is listed as not counted with "no amount"; a slot that cannot be
  added up (a component without an output weight, an unknown component, an
  amount without a known weight) with "weight not known" (since
  2026-11-21: `unweighed`). Both keep the figures back under the same rule
  as a shipped dish; an own line without amount reaches the view by its
  name only, so it is never taken for a seasoning (not proved otherwise:
  `UnmeasuredRow` carries no ingredient id). A slot of a group (milk, egg)
  is counted with the group's usual member where its grams are known; the
  notebook's own conversion of a cup of a group to grams is not changed
  here. Cooked or prepared ingredients are counted with the
  figures of the raw food, as the catalogue gives only those.

What each screen had that the other lacked, before (2026-11-21):

| On the screen of | Shipped had, own lacked                                                                                      | Own had, shipped lacked                                                                |
| ---------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| the dish         | original name, quiet line, ingredient lines per component, "Instead", method, nutrition, source              | note, version and its actions, role slots with Swap and open roles, "all the way down" |
| cooking          | ingredients in "Whole recipe", "Instead" on a step's lines, the portions of the dish screen, Keep at the end | "From stock" for a ready component, a back link at the end                             |

Now given to the other origin, because the function was there: the quiet
line, the ingredient lines per component, "Instead", the whole method,
nutrition per portion and the dish screen's portions reaching the cook
screen for an own dish (and "Instead" and the ingredients in "Whole
recipe" for an own component); Keep in my notebook on a shipped dish's
screen. **Not built:** Swap, role slots, open roles and "all the way
down" for a shipped dish (a shipped slot's amount is in the source's
units, the slot table is in grams, and shipped dishes are never written);
a source block, settled marks and an original name for an own dish (no
data); versions, history and tasting notes for a shipped dish (it is
read-only; Keep makes it an own dish that has them); folding Swap into
the ingredient lines so that the role slot table can go (the browser
checks of the slot table would have to be rewritten).

**Test:** `test/dish-shown.test.ts` (every shipped classic at 2 and 5
portions against `dishView`, `cookView` and its list entry; a notebook in
memory: the groups, the totals, the portions, the steps against
`dishCookView`, the stock, the slot rows, the nutrition and what it leaves
out, course and cuisine read defensively), `e2e/dish-cook.mjs` (the quiet
line, the groups, the nutrition tap and 3 portions reaching the cook
screen at 360 px), `e2e/classics.mjs` (the quiet line and Keep on a
shipped dish). Not proved: the nutrition test uses the catalogue's own
records as the notebook's ingredients and made-up output weights; the
browser checks ran in Chromium at 360 and 1000 px in English only; no
real phone.

**Assembly and cooking a dish (since 2026-11-20).** The dish editor has a
section **Assembly** after the slots: the steps of the
[kit](#editor), with one difference, a step ticks **fillings** (the slots
of the dish, each named by what fills it) where a component's step ticks
lines. A slot gets its `key` when a step first ticks it (`s1`, `s2`, ...).
The dish shows the assembly, one line per step ("Serve: Patties, Mash"),
and **Cook step by step**, which opens `#/dishes/<id>/cook`: the screen of
a component ([components](#components)) for the whole dish
(`dishCookView` in `src/components/steps-view.ts`,
`src/screens/component-cook.ts`).

- **Order.** The components in the order of the slots, each with its own
  steps, then the assembly. A step says which part it belongs to
  ("From: Patties"). A component that fills two slots is made once. A
  slot filled by an ingredient has no steps.
- **Amounts.** A component's lines show what the dish needs: the grams
  its slots ask for, times the portions, over one run of the component
  (its recorded yield, else the sum of its lines). A slot without an
  amount leaves the component as it is written. The portions are the
  ones chosen on the dish screen (before any choice, the ones stored
  with the dish).
- **Ready in stock.** A component with a stock item is not cooked again:
  its steps are replaced by one step, "From stock: Mash", and its skill
  is not taught there. This looks only at whether an item is there, not
  at its amount or its date, and nothing is taken out of stock.
- **Notes.** The note of a skill shows at its first step in the whole
  dish, and the handling rules of the ingredients as for a component.

**Test:** `test/dish-cook.test.ts`, `test/router.test.ts`,
`e2e/dish-cook.mjs`. Not proved: looked at in Chromium at 360 px in English
only; the unit tests build the notebook in memory.

**Alternatives and the random pick (since 2026-11-20).** A dish is put
together from components, and a component names the role it usually fills
(`role`). Both features read that and store no list of their own
(`src/dishes/alternatives.ts`, `pick.ts`, `session.ts`).

- **Alternatives of a slot.** The components of the notebook, in their
  current version, whose `role` is the role of the slot, other than the
  one that fills it. The role is the slot's, not the filling's. A slot
  filled by an ingredient has none, and a component without a role is
  nobody's alternative.
- **Swap.** On the current version of a dish a slot with alternatives has
  **Swap** under its filling; it opens a row with one button per
  alternative. Choosing one changes the filling for now: the slot keeps
  its role, its amount per portion and its key, so the totals, the list of
  what goes in, the assembly lines and the cook screen follow. The slot
  says "swapped for now", and under the table stands "Swapped for now.
  Nothing is stored." with two buttons. **Back to the stored fillings**
  drops every swap of the dish. **Keep as my version** stores the dish as
  shown as the next version of its family, by the rule of the editor's
  Save (`asNextVersion`), with the change named ("Rice in place of Mash"),
  and opens that version. An older version of a dish has no Swap.
- **How the swap reaches the cook screen.** The swaps are kept in memory
  per dish version and slot (`src/dishes/session.ts`, as
  `src/classics/session.ts` keeps the step). The dish screen writes them;
  `#/dishes/<id>/cook` reads them and cooks the stored dish with those
  fillings (`withSwaps`). They last until the page is loaded again, until
  they are dropped or kept; the address does not carry them, so a link to
  the cook screen opened elsewhere cooks the stored dish. A swap sets the
  step of the cook screen back to the first.
- **Random pick**, `#/dishes/random`, reached by "Put a dish together at
  random" beside "Add a dish" (`src/screens/dish-random.ts`): what do I
  feel like? Two rolls, each with its button first, working at once with
  what is set; the choices that narrow a roll are folded under its result
  behind one line (since 2026-11-24, a `<details>`, `src/screens/fold.ts`,
  the look of Cook's folded filter): its name and, in the quiet colour,
  what is chosen, so a closed fold says what narrows the roll. Folded at
  first; open or closed as left while the app is open, closed again after
  a reload. Under **Surprise me**, its result, then the fold "What you
  feel like" with one line on what the roll does, the controls of the
  [one filter over every dish](#one-filter-over-every-dish) and the tick
  "Only what the stock allows now"; the summary names the active choices
  and the tick, or "Everything". Before, the filter's four selects (about
  30 options) and three ticks stood above the button, which at 360 px was
  below the first screen. A choice made here is stored in the one filter
  (`culina.dishes`) and holds for the list and the finder too. A change by
  keyboard keeps the focus on the control that was changed
  (`replaceFilterControls` in `src/screens/dish-filter.ts`).
  Opening a fold does not move the result above it.
- **Surprise me with a dish** (since 2026-11-21, `src/dishes/pick-dish.ts`).
  **Surprise me** takes one whole dish by chance, each with the same share,
  among the entries of both origins (`allEntries`) that pass the filter.
  The tick "Only what the stock allows now" narrows it to the dishes whose
  every required line the stock covers today, as the finder judges it: the
  screen asks `find` (the notebook's dishes) and `classicsWithin` (the
  shipped ones) with no line allowed to lack and keeps the complete ones
  (`src/dishes/ready-now.ts`; the finder is called, not changed). The result
  names the dish as a link to its own screen (own or shipped), its origin,
  course and cuisine, and "By chance among n dishes."; with more than one
  dish **Roll again** gives another, never the same. When nothing fits, the
  quiet sentence of the list ("No dish fits these choices.", or "The stock
  allows none of these dishes now." when only the tick empties it) and
  **Show all**, which drops every choice of the filter and the tick and
  rolls again. A dish rolled earlier that no longer fits a changed choice
  is no longer shown. The entries are read once when the screen opens (and
  again when the catalogue has loaded), not on every choice or roll.
- **Without own components (since 2026-11-23)** the section "Put one
  together from your components" shows no ticks and no roll: one sentence
  says that the notebook has no components to put together yet, and a
  link leads to the Components list, where a shipped one is kept or a new
  one written. Before, the roll answered "No component of yours has this
  role yet" for every role. **Test:** `e2e/editor-pairing.mjs` (German).
- **The roll per role** ("Put one together from your components"). **Roll**
  comes first, then the picks, then the fold "Which roles" with the six
  role ticks and "Only what is ready in stock"; its summary names the
  ticked roles ("Main element · Sauce · Starch", or "Tick at least one
  role." when none is), the stock tick when it is ticked, and the choices
  of the filter this roll is judged by, the character and "Without meat
  and fish" ("Main element · Sauce · Starch · Tomatoey"): their controls
  stand in the fold of **Surprise me**, so a closed fold of the roles
  still says what narrows the roll (since the review of 96735d9; before,
  a stored character narrowed the roll unnamed). The cook
  ticks the roles wanted (main element, sauce and starch are ticked at
  first), may tick "Only what is ready in stock", and presses **Roll**:
  one component per ticked role, by chance. Without a character or
  "Without meat and fish" chosen, each candidate of a role has the same
  share; with one chosen, see below: then the draw is even over the
  combinations that fit, not over the candidates of a role. A component counts as in stock when a stock item of it
  exists, whatever its amount or date, as on the cook screen. A role with
  more than one candidate has **Roll again**, which gives another
  component of that role and leaves the other roles. A role without a
  candidate says so in the quiet text colour ("No component of yours has
  this role yet.", "Nothing with this role is in stock."). The screen says
  in one line what the pick does not know: "The pick is random within each
  role. It does not know what goes together." **Make it a dish** opens the
  dish editor with one slot per picked component (role and filling; name
  and amounts are still to be given), the way a ratio hands its amounts to
  the component editor (`src/editor/prefill.ts`); nothing is stored until
  the dish is saved there, and an unfinished new dish it replaces comes back
  with Undo ([drafts](#editor)). The ticks and the last picks are kept in memory
  while the app is open. Each pick is kept under its role, never by its
  place in the list, so a later change of what a role may hold cannot move
  a component into another role's row. Ticking or unticking "Only what is
  ready in stock" drops the picks (they were rolled under the other choice);
  the next **Roll** follows the tick.
- **The roll per role under the filter** (since 2026-11-21,
  `src/dishes/pick-judge.ts`, `rollFitting` in `pick.ts`). A combination is
  a dish that does not exist yet, so it is put together in memory (one slot
  per picked component, no amounts) and judged as a dish of the notebook is
  (`entryOfDish`): its characters, and "without meat and fish" derived the
  same way, so a component with an ingredient the catalogue does not place
  is never meat-free. Without amounts and stored portions a character
  that needs a share is judged on what is there, as for a dish of the
  notebook without them.
  With a character or "Without meat and fish" chosen, the roll is among the
  combinations that have it, and a quiet line above **Roll** names the
  choice: "Only combinations like your choice under "What you feel
  like": Tomatoey." (before 2026-11-24 "… like your choice above", which
  named nothing). Every combination that
  fits has the same share, so a component that fits with more of the others
  comes up more often: with main A or B and sauce x or y, where A+x, A+y
  and B+x fit, A comes up in two rolls of three. The search is bounded:
  up to 200 combinations (the product of the candidates of the ticked roles
  that have any) every one is judged and one of those that fit is taken;
  above, 60 combinations are drawn by chance and the first that fits is
  taken. None found: "No combination of your components is like that."
  when all were judged, and "No combination of your components was like
  that in 60 tries by chance (of n)." when only tries were made, since then
  one may exist. **Roll again** on a role stays among its candidates that
  fit with the other picks, and is offered only where there is a second
  that fits; the other roles keep their picks, and a role with no other
  that fits keeps its own. Origin, course, cuisine and "Only with every amount given"
  say nothing about a combination of components and do not apply to this
  roll; the screen does not judge them for it. A change of the character or
  "Without meat and fish" drops the picks and "none found", since they were
  judged by the choice before; this holds too when the choice was changed
  on the list or in the finder: the screen compares, when it opens, the
  stored filter with the one the picks were judged under. "Nothing fits"
  of **Surprise me** is dropped the same way when the filter or the tick
  differ.
- **The pick is a pure function.** `roll`, `rollRole`, `rollFitting`,
  `rollRoleFitting` and `surpriseDish` take the roles or entries, the
  candidates, the stock question, the judge and the random numbers as
  arguments; the screen passes `Math.random`. The engine stays without
  randomness.
- **In the dish editor**, a slot added with "Add an ingredient or component" takes the usual
  role of the component picked for it, as long as nobody chose the slot's
  role by hand; before, it kept the first open role, so a mash picked into
  a new slot stood there as a sauce and had the sauces as alternatives.

**Test:** `test/dish-swap-pick.test.ts` (candidates, alternatives, the
swapped dish as shown and as cooked, the session, the next version, the
pick with fixed numbers, only from stock, an empty role, rolling again,
the prefill), `test/dish-pick-filter.test.ts` (with fixed numbers: every
dish of both origins reachable, the filter and the stock keys narrow the
pool, rolling again never gives the same dish, none fits; the combinations
judged with catalogue ingredients for "without meat and fish" and a
character, each that fits reachable, rolling a role again within what fits,
none found when all are judged, the bounded tries above 200 combinations;
every pick stays in its own role when the stock option changes between
Roll and Roll again, and when nothing is in stock; the draw is even over the
combinations that fit;
what the closed folds name: the filter's choices and the stock tick in the
order of the controls, the ticked roles in the order of the ticks),
`test/router.test.ts`, `e2e/dish-swap.mjs` (since 2026-11-24 also: each
button stands before its fold, both folds closed at first and named
"Everything" and "Main element · Sauce · Starch", Enter on a summary opens
it with the focus kept, the summaries follow a tick and the stored choice
after a reload; with "Tomatoey" stored, after a reload both folds are
closed, the roles' summary names "Tomatoey" and the line above Roll names
it, and without it the summary names only the roles; the checks open a
fold before they change a choice in it), `e2e/editor-pairing.mjs`
(German: "Überrasch mich" ends above the bottom navigation at 360 x 720,
its filter folded as "Alles"). Not proved: the unit tests build
the notebook in memory, give the stock as a list of ids and never call
`Math.random`; what the stock allows now is the finder's answer and is
checked in the browser only for "none allowed"; the browser check runs in
Chromium at 360 px in English only, its components are made of typed
ingredients without a character, so there the roll per role under a
character shows only "none found", and the pick is by chance, so it checks
only what holds for every number. It also checks that the focus stays on a
select and on a tick changed by keyboard, that the stock tick drops the
picks, and that a character dropped on the list drops a "none found" judged
under it. No test shows that the shares are equal
over many rolls with `Math.random`, and no real phone was used.

**Role slots.** Slots appear in stored order: the role label (main element,
sauce, crunch, acid, garnish, starch), the filling (a component is a link,
an ingredient plain text), the amount per portion and the total for the
chosen portions. A slot can be marked optional.

**The empty slot rule.** The stored model has no empty slot (a slot always
has a filling), so an open slot is derived: a role of main, sauce, crunch,
acid or garnish that no slot has is shown after the filled slots as a dashed
row with an invitation ("Open: add a crunch"). It has no red, no icon, no
alert role and the quiet text colour; there is no error or warning colour in
the design at all. Starch is often there but is never invited. **Test:**
`test/dishes-view.test.ts`, `e2e/components.mjs`.

**Portion control.** A number field with minus and plus buttons of 44 px,
starting at the dish's `portions` or 1 and kept in memory while the app
is open (since 2026-11-21, so that the cook screen cooks them; a reload
starts again).
Typing `6` or `2,5` recalculates at once; the buttons step by whole portions
and never go below 1; text that is not a number above 0 gets the hint "Enter
a number above 0." and keeps the last results. The totals are per-portion
amounts times the portions; the list "What goes in, all the way down" expands
each component slot by the engine with its total as the wanted output (the
nested-yield rule) and adds the ingredient slots. A component slot without
an amount is one run of the component at the dish's stored portions, scaled
with the portions shown, and so are its lines in the ingredients and the cook
screen (`runsWithoutAmount`, since 2026-11-24; before, it was "not added up",
and the cook screen showed one run at any portions); its row in the slot
table still shows no amount, as none is stored. In a dish without stored
portions such a slot is "not added up", as before. A component without an
output weight is taken as weighing what goes into it, the same rule as the
cook screen, unless a line of it cannot be weighed (then it is not added up
and the dish's page shows it as written, said; since 2026-11-24), with a
quiet note under the list
([amounts as a cook writes them](#components)); a slot that still cannot be
expanded (a circle, a component that is gone) stays in the table, the sum
leaves it out and a "Not added up" list says why; the other slots still add
up. Lines without an amount, and lines that cannot be weighed, are listed
apart. **Test:** `test/dishes-view.test.ts`,
`e2e/components.mjs` (4, 6, 7, 2.5 portions against the engine).

**Navigation.** A component link in a slot or in a component line is an
ordinary navigation: dish, sauce, stock, base is four history entries and the
browser's back goes back through them. **Test:** `e2e/components.mjs`.

**Layout.** One column on the phone, list beside the screen from 720 px; the
slot, line and raw tables use a fixed layout, so long names wrap, very long
numbers wrap inside their cell and nothing scrolls sideways (tested at 360 px
with the longest ingredient name, three levels of nesting and 9-digit
entries). Every link, button and field is at least 44 x 44 px.

## The cooking mode (2026-12-20)

`#/classic/<id>/cook`, `#/dishes/<id>/cook`, `#/components/<id>/cook` (`src/screens/component-cook.ts`
with `cook-ready.ts`, `cook-step.ts`, `cook-timers.ts`, `cook-rescue.ts`).

- **Get ready** comes before step 1 (once per visit; Back on step 1 returns to it): every
  ingredient with its amount for the chosen portions, grouped by component, a tick box each
  (session state only: never stored, never written to the stock), the total of the timed
  steps, and "Start cooking". A dish with no steps skips it.
- **A step** shows its text as the largest text, then "You use" (compact, amounts follow the
  portions), time and temperature, the timer, handling rules, and last the technique note
  behind one closed line "Learn: <technique>". Today's learning point line stays under it.
- **Timers**: a step with a time has "Start timer: <time>" (a range runs for its lower end).
  The countdown is computed from an end time (`cooking/timers.ts`, pure, injected clock), so
  a throttled tab stays right. Several may run; those of other steps show in a bar under the
  progress and a tap returns to their step; pause, resume, cancel. **Timers run app-wide**:
  they live in the app's timer store (`cooking/timer-store.ts`) and the shell ticks them
  (`shell/timer-alerts.ts`), so one that ends on Whole recipe, Today or a technique page rings
  there and then: a banner above the screen (the frame's slim banner, `role="alert"`) names the
  dish and the step ("<dish>: the timer of step 8 is done."), "To the step" goes back to that
  step on its cooking screen and "OK" dismisses it; where the browser allows without a prompt,
  vibration and three beeps (Web Audio, no asset; the audio context is made on the tap that
  starts a timer) ring once per timer. Timers live in memory only, for the session: a reload or
  closing the app drops them, and a tab the browser suspended rings when it comes back to the
  front (the end time is kept, not a count of ticks).
- **Something off?** on every screen of the mode opens a sheet with eleven cases and two or
  three lines each ([rescue](rescue.md)).
- Pinned by `test/cook-timers.test.ts`, `test/timer-store.test.ts`, `test/ticker.test.ts`,
  `test/rescue.test.ts`, `e2e/cooking-tools.mjs`.

## The name of the dish

Since 2026-12-23 ([issue 258](https://github.com/nexumia-de/domus/issues/258)).
The header has room for two lines of a name at most ("Ordinary cocido (boil…"),
so the first line of a dish's page is its name in full, on as many lines as it
takes (`src/screens/dish-name.ts`), own and shipped, on a phone and beside the
list. As in the native app the name stands there once: while that line is in view
the header does not paint its title, and once it has scrolled away the header
names the dish. The header's title stays the page's `h1` for a screen reader
throughout, and the line is not read a second time. A browser without
`IntersectionObserver` or `:has()` shows both.
**Test:** `e2e/dish-name.mjs` (two long names and a short one, 360 and 1000 px,
English and German; control: the header alone cuts the long ones off at 360 px).
Not proved: a real phone, a screen reader.

## The date a dish was cooked

Built on 2026-11-24 under the owner's answer of 2026-11-23 ("the notebook
keeps when a dish was cooked, and no more",
[building kit](decisions/building-kit.md), answer 3). The notebook keeps
**one day per dish, own or shipped**: the day it was last cooked, a calendar date with
no time, no list of earlier days and no count, so it is no food diary
([data model](data-model.md#date-a-dish-was-cooked)).

- **Per dish, not per version.** The day belongs to the family: any version
  of the dish shows it, and a new version (an edit, a filling kept by Swap,
  a restore) keeps it. A variation is a dish of its own. Why: a version is
  append-only, and the question "not cooked for long" is about the dish.
- **Set at the end of cooking.** On an own dish cooked step by step
  (`#/dishes/<id>/cook`), Finish on the last step keeps today as the day and
  the status line under "That was the last step." says "Marked as cooked on
  24 Nov 2026." (German "Als gekocht am 24.11.2026 vermerkt.");
  the focus stays on that heading. Only the move past the last step writes:
  a screen opened at its end (the step is kept while the page lives) writes
  nothing, nor does a dish with no steps (it has no Finish), nor Finish
  again on a day already kept (Back, then Finish: the stored row is not
  touched). A dish that another tab deleted meanwhile gets no day; the
  status line then says the store's sentence for "not found". When the store
  refuses the write the status line says the store's sentence instead (not
  pinned on the screen: the unit tests pin that the day is not kept, no test
  drives a refusing store under the cook screen). Before
  2026-11-24 the end of an own dish only said "That was the last step." and
  led back; it still does. A filling swapped on the dish screen and cooked
  dates the same dish.
- **Set and cleared by hand** on the dish page, under the version line:
  "Last cooked: 18 Nov 2026" (German "Zuletzt gekocht: 18.11.2026") or "Not
  marked as cooked yet." ("Noch nicht als gekocht vermerkt."), then **Cooked
  today** ("Heute gekocht") and, while a day is kept, **Clear the date**
  ("Datum entfernen"). After either the box is drawn again and the status
  line, which says what was done ("Date removed.", "Datum entfernt."), takes
  the focus. A
  store that refuses the write says why there (the store's sentence) and the
  day stays as it was. A verdict given on the page sets the day too
  ([below](#verdict-after-cooking)).
- **Shown where own dishes are listed**: the Notebook's Dishes and Cook's
  list end the quiet line of an own dish with a kept day with "cooked 3 Nov
  2026" (German "gekocht am 03.11.2026"), in every order; a dish with no day
  says nothing about it. The date is the app's date form (`formatDate`:
  "3 Nov 2026", "03.11.2026"). The Notebook's list beside a dish page (from
  720 px) follows "Cooked today" and "Clear the date" at once: the row's
  quiet line is changed in place (`onCookedChange` in
  `src/notebook/cooked.ts`, heard by `src/screens/dishes.ts`), so the list
  neither jumps nor takes the focus from the status line. (The first version
  of 2026-11-24 drew the row anew only on the next draw; found by the
  review.) The cook screen has no list beside it.
- **Shipped dishes keep nothing.** A shipped dish is not in the notebook;
  cooking it to its end, also when "Keep in my notebook" follows, records no
  day. That is the choice that stores less, since the decision does not say
  whether cooking a shipped dish is to be kept; it is a question for the
  owner. The kept copy has no day until it is cooked or "Cooked today" is
  tapped. Own components, also cooked step by step, have no day.
- **Delete and Undo**: deleting a dish removes its day with it; Undo brings
  both back.
- **The day** is the device's calendar day at the app clock's instant, in
  the device's time zone (`today`, `src/shared/day.ts`): a dish cooked
  at 00:30 in Berlin is kept on that day, one cooked at 23:30 in New York on
  that day, whatever the UTC day. (The first version of 2026-11-24 kept the
  UTC day; found by the review in a browser at 00:30 Berlin.) Every other
  date of the notebook (a version's date, a tasting note's, a batch made,
  the stock's "today") is the same device day (`today()`) since issue #147;
  until then it was the UTC day.
- **A day without its dish is dropped** ("the date, no more"): it is not
  exported, "replace everything" keeps only the days of the dishes the
  notebook then has (with a file of any format; Undo of the replace brings
  them back), and a merge takes a day only for a dish that is here or comes
  with the file. Such a day is not swept at start: a start writes nothing to
  the notebook, and a day without its dish is shown nowhere
  (`cookedByFamily` keeps live families only) and not exported.
- **An impossible day** (`2026-02-30`, which the schema's pattern lets
  through) in an import refuses the file like any record that breaks its
  format. A day in the future is accepted as it is; it stands last among the
  dated dishes in "Not cooked for long", and "Cooked today" replaces it.
- **"Not cooked for long"** is an order of [Cook](#cook)'s list (below).

**Test:** `test/notebook-cooked.test.ts` (the injected day for the family;
the device's day in Berlin at 00:30 and New York at 23:30, with noon UTC as
the control; Finish again on the same day writes nothing; a dish deleted by
another tab gets no day;
cooking again replaces it; a new version keeps it and the old version's id
sets it; clear; delete and Undo, with the control of a dish never cooked;
read again at the next start; a refused write and no store leave it as it
was; a record of a family with no dish or with a stray id dates nothing),
`test/store-cooked.test.ts`, `test/backup-cooked.test.ts`,
`test/cooked-orphans.test.ts` (export, replace with format 3 and 4, merge,
Undo), `test/day.test.ts`, the export vector
`parse-refuses-a-cooked-day-the-calendar-lacks`,
`test/cook-not-cooked.test.ts` (the Notebook's row), `e2e/dish-cooked.mjs`
(English and German at 360 x 720 on an injected clock: a shipped dish cooked
to its end keeps nothing; a kept dish cooked to its end keeps the day, the
status says so, opening the end again writes nothing; the dish page's line,
Clear and Cooked today with the focus on the status; the Notebook's row;
Cook's order and its sentence with no dish marked; no horizontal scroll, 44
px targets; at 1000 px the list beside following set and clear with the
focus kept and nothing scrolled; Berlin at 00:30 and New York at 23:30 by
the browser's time zone). What they do not prove: a real device's clock (it
is injected) and the zone it reports, a screen reader reading the status, two
tabs in a browser (`test/store-cooked.test.ts` has two stores in one
process), a real phone.

# Editor

Issue #16. The user writes components and dishes the way a cook thinks:
amounts by weight or as baker's percentages, switchable at any time. Data
goes into the local store; every figure shown is derived and never stored.
Routes: `#/components/new`, `#/components/<id>/edit`, `#/dishes/new`,
`#/dishes/<id>/edit` (`src/router.ts`, `action` in the navigation). Code:
form state and its translations without DOM in `src/editor/`
(`component-form.ts`, `component-convert.ts`, `figures.ts`, `cycle.ts`,
`dish-form.ts`, `ingredient-form.ts`, `prefill.ts`), the screens in
`src/screens/editor/`, the notebook access in `src/notebook/`.
**Test:** `test/editor-component.test.ts`, `test/notebook.test.ts`,
`test/router.test.ts`, `e2e/editor.mjs`, `e2e/editor-more.mjs`.

**The notebook and the store.** The screens read the notebook from memory
(`src/notebook/`, replacing `src/demo/index.ts` as their data access): the
store is opened and read once before the first screen, and a write goes
through the store (which validates it) first and changes the memory only
when the store accepted it. A store that cannot open (`unavailable`,
`newer-schema`, `migration-failed`) leaves the empty notebook and says why
in one quiet line on the lists, in Settings and when a save is tried; the
app never crashes on it. Lists are sorted by name, ignoring case.

**Empty notebook.** Components and Dishes say, quietly, that nothing is
there yet and invite ("Add a component", "Add a dish"). "Add example data"
(on the empty lists and in Settings) writes the hand-written example
records into the store through the same writes; they stay marked "Example"
in name, note and yield source, can be edited and deleted like any record,
and are not added twice. **Test:** `test/notebook.test.ts`, `e2e/components.mjs`
(which loads them this way first).

**Component editor.** Name, the role it usually fills in a dish, ingredients
and sub-components with amount and unit (every unit of the schemas; a
sub-component takes a mass), the yield as weighed (left empty until then;
the source is `user`), and method and notes (one per line, stored as
`method`). A line without an amount is kept ("to taste" in the component view). The state and
note of an existing line are kept as they are.

- **Steps of a component (the kit, since 2026-11-20).** Between the lines
  and the yield stands **Steps**: one card per step, added with "Add a
  step". A card has **What is done** (one select with two groups: the
  skills, which are the techniques and show their note when cooking, and
  the simple actions, which only name the step), **What goes in** (the
  lines of the component as checkboxes; a line gets its `key` when a
  step first ticks it, `l1`, `l2`, ...), time and temperature with their
  unit, and one line of note. Buttons move a step up or down and remove
  it; after a move the focus is on the step that moved. No text is
  typed for a step: it is shown from its word and its lines, in the
  language of the content. A step copied from a shipped dish keeps its
  text, shown above the fields and not edited. A card nothing was
  entered in is left out on Save. Save refuses two things, each said at
  its card: lines or a time without a word and without a note, and a
  time or temperature that is not a number above 0. The lists of lines
  in the cards follow the lines above (a new line appears, a removed one
  goes, and with it its use in the steps); they are redrawn only when
  the names of the lines changed, so typing elsewhere does not move the
  focus. Code: `StepForm` in `src/editor/component-form.ts`,
  `src/screens/editor/component-steps-editor.ts`, the words and the
  line of a step in `src/components/steps-view.ts`. **Fixed with it:**
  the editor read and wrote neither `steps` nor the `key` of a line, so
  a copied dish lost its steps the first time it was saved from the
  editor. **Test:** `test/editor-steps.test.ts` ("editing a copied dish
  keeps its steps and the keys of its lines" fails on the form of
  commit `e6f1d45` and its control passes there),
  `test/steps-view.test.ts`, `e2e/steps-kit.mjs`. Not proved: the kit
  was looked at in Chromium at 360 px in English only.

- **Weight or percent.** The two radio buttons switch at any time. In
  percent entry the lines that are not the reference are percent of the
  reference mass (`percentBase`, `percent` lines in the stored record);
  the reference lines (role = `percentBase`) stay in their mass unit, so
  several flours add up. Switching converts every line with the engine's
  `convertComponentLines` ([engine rules](engine-rules.md#converting-lines-between-weight-and-percent));
  the app does no arithmetic of its own. Choosing the reference ingredient
  in percent entry converts the lines anew; without one the lines stay
  weights until one is chosen. Each percent line shows the grams it comes
  to, each weight line its percent of the reference, both from
  `componentLineGrams` and `bakersPercent`. A line the engine cannot
  convert (a cup of an ingredient without a density) is said quietly and
  nothing changes. **Test:** `test/editor-component.test.ts` (grams unchanged
  by the conversion), `e2e/editor.mjs` (percentages equal the engine's,
  switch to weight, reload, values equal).
- **Ingredient picker.** Search over the user's own ingredients (or
  components, for a sub-component line); an ingredient is created on the
  spot with a name, an optional role, an optional yield (percent of the
  purchased weight) and an optional shelf life, all with the source `user`.
  Nothing is looked up outside the device. An ingredient is found by every
  name it has (`searchNotebook`, `src/shared/notebook-search.ts`): what was
  picked as "courgette" is found by that word again, and the row says
  "Zucchini" with "Courgettes" below it, marked with its `lang`. Rows whose
  shown name has the text come first. A copy taken earlier is searched with
  the catalogue's [English aliases](ingredient-catalogue.md#english-aliases) of
  today, from the moment the catalogue is loaded; nothing is written. Rows
  that this changes nothing in stay, with their focus. Until
  2026-12-24 only the shown name was searched, and the picker offered to
  create the food a second time (issue 305). **Test:**
  `test/notebook-search.test.ts`, `e2e/catalogue-again.mjs`.
- **From the catalogue.** In the ingredient picker (a component line, a
  dish slot) a section "From the catalogue" sits below the user's own
  entries and the search text filters it too. With no text it says how many
  entries it holds. The catalogue is a tree
  ([ingredient catalogue](ingredient-catalogue.md#grouping-rule)): a result is
  a **parent first, its variants below it**. A parent that matches the text
  itself shows its variants **collapsed** with a toggle that says "N variants"
  and names what it opens ("Show the variants of Wheat flour"); a parent that is
  only on the way to a matching variant is shown **open**, so a matched
  variant always stands under the parents that lead to it, each row named by the
  part that follows its parent's name ("unbleached") with the full name as its
  accessible name. The toggle is a button (Enter or Space, `aria-expanded`, the
  focus stays on it) and, like every row, at least 44 px; what the user opened
  or closed is kept while the text stays the same. Entries whose name or alias
  contains the text, in English or any other language the entry has names in
  (German: a search for "Mehl" finds the flours), ignoring case, accents and
  umlauts ("kase" finds "Käse") and sharp s as ss; one predicate
  (`shared/names.ts`: all searchable names of a record) that the import matcher
  and the stock entry can use later. In the English app a row found through
  another language shows that name beside the English one, marked with its
  `lang`, so "Rosenkohl" gives "Brussels sprouts Rosenkohl by volume"; so does
  one found through an [English alias](ingredient-catalogue.md#english-aliases)
  ("Courgettes"); a row found by its own English name shows no second name. **In the German app the
  German name leads and the English name stands beside it** (marked `lang="en"`):
  "Rosenkohl" with "Brussels sprouts" below it, however it was found; an entry
  without a German name shows its English name as it is, with nothing beside
  it. The German names come from the catalogue's `names.de` and are not
  invented; the classics' ingredient ids without one are listed for the owner. The rows of the catalogue stay in the English tree (variants are shown
  by what follows the parent's name); the names of the user's own ingredients follow the language
  setting. Those
  that start with the text in any name come first, at most 25 top-level results at
  once with a quiet line "Showing 25 of N" for the rest. Each row shows the
  name and "by volume", "by piece" or both (a parent without numbers shows just
  its name). An entry already in the notebook is not offered again (it is in the
  user's own list) but stays as the way to its variants. **Choosing an entry**
  copies the catalogue row, unchanged, into the notebook through the ordinary
  save path (`saveRecord`) and picks it: a variant also saves its parent chain,
  root first, only the entries not in the notebook yet; a parent saves itself and
  its own parents. The notebook's ingredient tree is therefore whole, and a
  record the user already has, changed or not, is never written again. The
  pick lands once it is stored, a moment later: by then the cook may be
  typing the amount, and drawing the lines again keeps the focus, the caret
  and every key in that field (and in a unit select); the focus moves to the
  pick button only while it is still in the picker. Until 2026-11-22 it
  always moved there, so the keys typed after the pick landed were lost and
  the line could be saved without its amount (seen as "to taste" in
  `e2e/catalogue.mjs`, about 1 run in 6; pinned by its check "an amount typed
  while the pick lands", which fails on the old code every time). The
  catalogue is the file `catalogue.json` of the app's own origin, fetched the
  first time a picker opens and kept for the session; it is precached by the
  service worker, so the section works offline, and `main.js` does not carry
  it. While it loads the section says so quietly; if it cannot be loaded (or is
  not a catalogue of format 1) it says "The catalogue could not be loaded. Your
  own ingredients still work." and the picker works as before, and the next
  picker tries again. Entries that do not fit the ingredient schema are left
  out; an entry whose parent is not in the file is a top-level result.
  **Test:** `test/catalogue-app.test.ts` (reading, loading once, retry, copying
  without overwriting), `test/catalogue-tree.test.ts` (tree, search, chain,
  adopting with the chain), `test/names.test.ts` (the name predicate),
  `e2e/catalogue-german.mjs` (search by a German name and an alias, the name
  shown, choosing it stores the names, offline), `e2e/catalogue.mjs` and `e2e/catalogue-tree.mjs`
  (empty notebook, search, a collapsed parent and its count, keyboard, a
  matched variant under its parents, choosing a parent and a variant, the
  stored chain and `validateModel`, volume and count amounts against the
  engine from the catalogue rows, reload, offline under the service worker, an
  unavailable file, no console error or foreign request, 360 px).
- **Cycles.** A component that is the one edited, or that uses it
  (directly or through another), is shown in the picker as "this component"
  or "uses this component" and cannot be chosen; a draft that would still
  make a cycle is not stored and says so. The check is the engine's
  `validateModel`. **Test:** `e2e/editor.mjs`.
- **Make a recipe from this ratio.** The calculator section of a ratio
  card has the link; it opens `#/components/new` with one line per role of
  the ratio, amounts as the calculator shows them, the role kept and the
  template in `templateId`; the anchor role is the reference. The
  ingredient of each line is still to pick and a line without one is only
  in the draft: saving says so quietly. The usual range of the ratio is
  shown under the lines as information, in the neutral words of the ratio
  card, and never blocks saving. **Test:** `e2e/editor-more.mjs`.

**Dish editor.** Name, portions (a whole number or empty), then what goes
into the dish (the role slots: a role, a filling, a component or an
ingredient from the same picker, and an amount per portion; heading "What
goes into the dish", button "Add an ingredient or component"), then
course, cuisine and a note. Until 2026-11-23 the slots stood below course,
cuisine and note. A new dish or component is asked for a tasting note
only under "This version"; "What changed" and "Why" are shown when a
stored one is edited (`version-fields.ts`; `e2e/editor-pairing.mjs`). A stored slot
always has a filling; a slot without one lives only in the draft. Open
roles remain derived on the dish screen. **Test:** `test/notebook.test.ts`,
`e2e/editor-more.mjs`.

- **Goes with (since 2026-11-23)**, a section under the slots and "Add a
  slot" (`src/screens/editor/pairing-suggest.ts`, the draft's ingredients
  in `src/pairing/draft.ts`; the rule and the data are those of
  [Goes with on the dish](#classics), [decision](decisions/flavordb.md)).
  While no slot has a filling it says to choose a first ingredient or
  component, and the pairing data is not fetched. From 2026-11-23 the
  offers come in two parts: **Proven together** first, from the project's
  own table (`data/affinities.json`, `src/pairing/affinity.ts`; written by
  an AI model, which the section says), there at once without a fetch; then
  **From the flavour data**, the computed offers described next, without
  what stands above. Since 2026-12-20 both parts come from one ranking,
  `goesWith` (`src/pairing/goes-with.ts`): the bands of Cooking now
  (`fitView`); strong and some fit are "Proven together", maybe is "From
  the flavour data", on the dish page and here alike. From the first filling
  on it offers up to eight ingredients of the catalogue that stand out
  with what the draft holds: the ingredients that fill a slot and the
  ingredients of the components that fill one, through the components
  they name. Each offer is a button of at least 44 px with the name and
  the fillings it goes with; its accessible name is "Add <name> to the
  dish". **By role (since 2026-12-02, issue 22):** inside each of the two
  parts the offers stand in groups under quiet headings, "Another
  vegetable", "A protein", "A spice or aromatic", "Something for the
  sauce", "To finish" and "Something else", in that order, each group in
  the order of the offers; a group without offers is not drawn, and a line
  under the lists says that the grouping is a judgement of the app, written
  by an AI model. The role of an offer is read from `offerRoles` in
  `data/ingredient-roles.json` (`src/pairing/roles.ts`, [data
  model](data-model.md)): from the ingredient up through its groups,
  the first row of the table, else a role of a dish or ratio card the table
  maps (crunch and garnish to finish, acid to sauce), else the USDA
  category the entry states itself, unless a group above with a row states
  the same category (the vinegars state Spices and Herbs and are for the
  sauce, peanuts are a finish); garlic, onions (spring onions too),
  shallots and fresh ginger are "A spice or aromatic", not vegetables (the
  owner's decision on pull request 107); fruit counts as vegetable, cheese as
  finish, and what none places (grains, bread, sweets, drinks) as
  something else. A tap copies the ingredient from the catalogue into the
  notebook (as the picker does) and puts it, without an amount, in the
  slot of the role the offer belongs to (vegetable and protein: main
  element; spice and sauce: sauce; finish: garnish; a nut is a crunch,
  vinegar and lemon juice an acid, as the table already says, where that
  role stands for the offer's group: tahini goes to the sauce): in a slot of
  that role that has no filling yet, else in a new slot of that role; where
  the role is taken by a slot with a filling it becomes a garnish, as the
  next open role used to when none was open (an empty garnish slot is
  filled first). The groups wait for the catalogue: offers drawn before it
  is in are grouped and named again once it is. The focus moves to that slot
  and the cook changes the role on the row; the role is still the app's
  judgement. The offers are drawn again with every change of the fillings,
  never with one already in the dish. Not grouped: "Goes with" on the dish
  page and in the classics, and "Cooking now" (issue 19, not merged), which
  will use the same `offerRoleOf` and `groupByRole`. Below them the hint that this is computed
  and the source with its licence. Only ingredients are offered, no
  components. Not in the native app. **Test:** `test/pairing-draft.test.ts`,
  `test/pairing-roles.test.ts` (the table's rows, a role for every
  ingredient, the groups, the slot, with a control where the role is
  taken), `e2e/editor-pairing.mjs` (Chromium at 360 px; English in full, in
  German the heading and the empty state only), `e2e/editor-pairing-roles.mjs`
  (the groups and the slot chosen by role, English and German at 360 px;
  whether the offers help a cook is tested nowhere).
- **Course and cuisine (since 2026-11-21)** are two labelled selects of
  44 px, "Course" and "Cuisine", each starting with "Not stated", which
  stores no field. The courses are a classic's (starter to snack); the
  cuisines are the four countries the app names (Germany, Italy, France,
  Spain), [why only these](data-model.md#dish). They are fields of the
  version like the name: a change is a new version, and the history says
  "Course: empty → Main course". A copy of a classic keeps its course and
  its country as the cuisine. The dish screen shows what is stated in one
  quiet line under the name ("Main course · Italy"); nothing when neither
  is. With them, the [one filter](#one-filter-over-every-dish) finds a dish
  of the notebook by course and cuisine as it finds a classic. An older
  draft without the fields saves without them. **Test:**
  `test/dish-kind.test.ts` (form, schema, export and import, the copy, the
  history), `test/browse.test.ts` (the entry and the filter),
  `e2e/editor-more.mjs` (the selects at 360 px: 44 px, "Not stated"
  first, saved, shown on the dish screen, read back by Edit).

**What blocks saving.** Only what cannot be stored: no name, no line or
slot, a line or slot without its ingredient or filling, an amount that is
not a number above 0 (empty is allowed), a portions or yield entry that is
not, a cycle. Each is one quiet sentence next to Save (`strings.editor.needs`).
Nothing about the recipe itself ever blocks: ranges are information. A new
record is version 1 of its own family with the date of the store's clock
(`version.family` = its id). Saving an edit never overwrites: it adds a new
version record ([versions](#versions-history-and-variations)). Ids are `u-`
and a random UUID, made in the app shell.

**Drafts.** Every change is kept as a draft in the store's own `drafts`
object store ([data model](data-model.md#drafts)) after a pause of 0.3 s,
and at once when the screen is left or the page is hidden. One draft per
edited record, one for "new component", one for "new dish". Opening the
editor again shows the draft's state directly, without a dialog. Save
removes the draft; "Discard changes" removes it and shows the stored record
(or an empty form) again. A prefill ("Make it a dish" of the random pick,
"Save as dish" of Cooking now, "Make a recipe from this ratio") becomes the
draft of the new dish or component at once; when the draft it replaces holds
anything (it is not the empty form), a toast says "Replaced the unfinished
dish …" ("… component …"; without a name "the unfinished new dish") and its
Undo puts that draft back and shows it (issue 139; Undo, not a question, as
for Delete). **Test:** `test/store-drafts.test.ts`,
`e2e/editor.mjs` (leave at once, return, reload), `test/prefill-draft.test.ts`
(what counts as unfinished), `e2e/dish-swap.mjs` (random pick: the toast,
Undo), `e2e/editor-more.mjs` (the ratio's toast).

**Delete.** "Delete" on a component or dish, and in its editor, acts at once:
every version record of the component or dish and every tasting note on one
is tombstoned in the store (the user's delete of the whole thing, not a
rewrite of history) and a toast offers "Undo" for 8 seconds (it goes by itself
then, and also when the user goes to another screen: see
[Toast](#toast-and-undo)); there is no confirmation dialog. Undo writes all kept records again.
**Test:** `e2e/editor.mjs`, `e2e/editor-more.mjs`.

**Form behaviour.** No field is focused when an editor opens. A field that
gets focus scrolls clear of the on-screen keyboard (`scroll-margin` on the
form controls; the page itself scrolls). Every control is at least 44 x 44
px. Lines and slots are reordered with "Move up" and "Move down" buttons
(focus follows the moved line); there is no drag-only interaction. The
screens fit 360 px without horizontal scroll. **Test:** `e2e/editor.mjs`
(`layout`), `e2e/editor-more.mjs`.

**Save stays on the screen; a message is at its field.** Save, Discard
changes and (for a stored record) Delete are a bar that sticks above the
bottom navigation (`.editor-bar`), so Save is on the screen however long the
form is; Save and Discard sit side by side at 360 px, in German too: a
button's label breaks only between words ("Änderungen / verwerfen"), never
inside one. What cannot be saved is
said **at the field it concerns**, not only at the end: under the Name field
(no name), under the add buttons (no lines, a cycle), at the line or slot whose
ingredient or filling is not chosen or whose amount is not a number, under
Portions and under the yield. Each message is a quiet line (dashed outline, no
alarm colour) with `role="alert"` so it is announced when it appears, the
field it concerns points at it (`aria-describedby`, `aria-invalid` on inputs),
and the first such field takes the focus, which also scrolls it into view. The
message goes when the field is changed. The bar itself says only "Check the
fields marked above to save." (`strings.editor.needs.summary`); a refusal of
the store, which is no field's, stays there in words. **Test:**
`e2e/editor.mjs`.

# Versions, history and variations

Every save of an existing component or dish adds a **version**; nothing
stored is ever written again ([data model](data-model.md#version)).
**Test:** `test/versions.test.ts`, `e2e/versions.mjs`.

- **Save.** Next to Save, three optional fields: what changed, why, and a
  tasting note. Save of a new record stores version 1; Save of an existing
  one stores a new record (new id, same family, `parent` = the version
  edited, today's date from the injected clock) and opens it. A tasting note
  typed there becomes a `tastings` record that refers to the new version.
  The editor always opens the current version of a family, also when it is
  reached with the id of an older one. The three fields are kept in the
  draft like everything else.
- **Lists and references.** Lists and pickers show one entry per family, its
  head (the latest version). A line or slot stores the id of the **family**
  (the id of its first version) when picked in the editor; any version id
  works as a reference, and the screens resolve it to the head of that
  family, so sub-components always follow the current version of what they
  use. An older version shown read-only keeps its own lines but resolves its
  sub-components the same way.
- **Detail.** Under the name: "Version 3 · 2026-11-18", the change and the
  reason if written, links "History" and (on the current version only)
  "Make a variation", Edit and Delete. An older version opens at
  `#/components/<versionId>` (or `#/dishes/<versionId>`), read-only, with the
  quiet line "This is an older version." and a link to the current one.
- **History** (`#/components/<id>/history`, `#/dishes/<id>/history`, `id` any
  version of the family): the versions newest first, each with number, date,
  change and reason, "Open this version", "Restore as a new version" (not on
  the current one), the difference to the version before from the engine
  ([engine rules](engine-rules.md#versions-and-variations)) as one row per
  changed line or field ("Changed: Butter, 40 g → Butter, 50 g (amount)"),
  and its tasting notes. A note is added, edited or removed afterwards with
  its date (default today) and text; Remove acts at once with a toast and
  Undo; notes are records of their own, so the version is
  never touched.
- **Restore.** Adds a new current version with the content of the old one,
  `parent` = the current head and the change text "Restored version N". The
  history only grows.
- **Variation.** "Make a variation" copies the current version into a new
  record in a **new family** with `version.parent` = the version it came
  from, named "<name> (variation)", and opens it. The parent lists its
  variations (their current versions) and the variation says "Variation of
  <name> (from version N)", each a link. When the parent is deleted the
  variations stay and say "Variation of a record that was removed".
- **Append-only.** `saveRecord` refuses a version record that is already
  stored (`invalid-record`, path `id`); no function puts a stored version
  again. The test spies on the store and requires that no component or dish
  id is put twice across Save, Restore, Make a variation and tasting-note
  edits.

Screenshots: [design](design.md#screenshots). Out of scope: merging
branches, sharing versions between devices, comparing different recipes.

# Characters

What a dish is like (tomatoey, creamy, fried), derived when it is shown and
never stored ([analysis](dish-characters.md),
[engine rules](engine-rules.md#characters)). Code: `src/characters/`
(`table.ts`, `classes.ts`, `dish.ts`, `classic.ts`, `view.ts`), the table
`data/dish-characters.json`, `src/screens/character-chips.ts`.

- **A dish of the notebook is judged as a shipped dish is** (since
  2026-11-24): a component slot without an amount is one run of the
  component at the dish's stored portions (without stored portions it
  counts by presence), a component named without an amount inside another
  one run of it, an amount in pieces or spoons is
  weighed as on a shipped dish (an egg of a group at the 44 g its foods
  agree on) and each line of a recipe counts as a line. So a shipped dish
  kept unchanged has its shipped dish's characters, for all 130 that can be
  kept and every filling of a frame; before, 36 of the 103 dishes Cook lists
  did not (the kept pizza was not cheesy). A copy is judged by what is in
  it, not by its origin. What was wrong, the counts and what changed for
  own dishes: [dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24).
  **Test:** `test/kept-characters.test.ts`, `e2e/cook-groups.mjs`.
- **Chips on a dish.** A dish of the notebook and a shipped classic show
  their characters as quiet chips under the name: text in a pill, no
  control, the muted text colour; the chip's title says what its rule rests
  on. A dish with no character shows no row. On a dish of the notebook the
  chips are those of the dish **as shown**: a swapped filling changes them
  at once. A classic does not show "With meat" and "With fish": its line
  "Without meat and fish" is set by hand and stays the one statement.
- **Filter by character.** The select "What it is like" of the one filter
  ([below](#one-filter-over-every-dish)), on Cook: "Anything"
  and the characters at least one dish has, own or shipped, in the table's
  order. It replaced the single select of the Dishes list on 2026-11-21 and
  is kept with the other choices, across a reload.
- **The catalogue.** Groups and food categories above an ingredient come
  with the catalogue, which loads after the first draw; the dish is drawn
  again when it is there. So do the egg weights of a shipped dish (a group
  takes the weight its foods agree on), so eggy shows once it is loaded.
- **Which dishes have which character** changed on 2026-11-21 after a
  reading of every shipped dish: eggy, cheesy, sweet, rich and garlicky now
  show on shipped dishes, a soup is never fried, a baked soufflé is not
  creamy; the table of changes, the counts and what was left as it is are in
  [dish characters](dish-characters.md#every-shipped-dish-read-as-a-cook-would-2026-11-21).
- **The cook's correction (since 2026-11-22).** Every rule is a judgement
  and can be wrong on a dish, so the dish editor has a section **What it is
  like** under the assembly: one tick box of 44 px per character of the
  table, ticked where the dish shows it, the title of each the rule's
  basis. Unticking a computed character takes it away from this dish;
  ticking one no rule gives adds it; such a row says "taken away by you" or
  "added by you", and **As worked out** drops every correction. The ticks
  are worked out from the draft as it stands (the filled slots, their
  amounts, the course), again on every change and when the catalogue is
  there. Stored is only the difference
  ([data model](data-model.md#dish)), so a changed recipe still changes
  the characters the cook did not touch. The corrected set is what the
  chips, the one filter, the finder and the pick of a dish read
  (`entryOfDish`); a combination of the random pick is no stored dish and
  is judged by the rules alone. It is a field of the version: the history
  says "What it is like: empty → added: Creamy". A shipped dish is
  read-only and is corrected on its copy. Code: `src/editor/dish-characters.ts`,
  `src/characters/correction.ts`, `src/screens/editor/dish-characters-editor.ts`.
  **Folded (since 2026-11-24).** The 18 ticks stand behind one line under
  the assembly (a `<details>`, `src/screens/fold.ts`), closed on every dish
  when the editor opens, so that the editor asks first for what goes into
  the dish. The summary names "What it is like" and the characters the dish
  shows, in the table's order ("Tomatoey · Creamy"), or "Nothing ticked",
  and "n changed by you" when ticks differ from the rules; it follows every
  change of the draft. A dish with a correction says so without opening
  it. The fold stays as the cook left it while the editor is open. Nothing
  stored changed.
  **Test:** `test/dish-character-correction.test.ts` (entry and filter,
  the ticks, the form, schema, export and import, the history, what the
  closed fold names), `e2e/editor-more.mjs` (closed at first and naming no
  change, opened before the tick, tick, the mark, focus, the summary after
  the tick, save, chip, read back in the closed summary, at 360 px),
  `e2e/editor-pairing.mjs` (one closed line under the slots in English and
  German, "Nothing ticked", "Nichts angehakt"). Not verified: a screen
  reader on the ticks or the fold, the native Linux app (it shows no dish
  of the notebook).

**Test:** `test/characters.test.ts` (the table against the catalogue, the
facts of a dish and of a classic, shipped dishes by name),
`e2e/dish-characters.mjs` (chips, the character choice over the user's
dishes, 360 px; the ingredients there are the user's own, so only a
technique gives a character). Not verified:
desktop width, the German texts in a browser, a screen reader on the chips.

- **Shipped dishes keep the day too** (issue 43, 2026-11-28: "new for me"
  needs it). Finish on the last step of a shipped dish or frame
  (`#/classic/<id>/cook`) keeps today as the day (the same sentence under
  the heading), and its page has the same box: "Cooked today", "Clear the
  date", the quiet line. The day is kept under the shipped dish's id; an own
  dish with the same id has its own. "Not cooked for long" orders shipped
  dishes by it too, and their rows say "cooked 3 Nov 2026" as the own rows do.
  Cooking an own component keeps nothing (as before).
- **What the end of cooking does with the dish page's day for older data:**
  a day kept before 2026-11-28 was an own dish's and stays so (the local
  store and a file of an older format are migrated,
  [data model](data-model.md#date-a-dish-was-cooked)).

## Verdict after cooking

Built on 2026-11-28 (issue 43, [daily flow](decisions/daily-flow.md): "ten
seconds, good / okay / not for me and an optional line"). One record per
dish, own or shipped, frames included: the latest verdict and note only
([data model](data-model.md#verdict)); no date, no count, no history.

- **Asked at the end of cooking.** On the end screen of a dish cooked step
  by step (an own dish, a shipped dish, a frame), under "That was the last
  step.", a small prompt: "How was it?" ("Wie war es?"), a line "A line about
  it (optional)" (120 characters at most), and the buttons **Good** / **Okay**
  / **Not for me** (German **Gut** / **Geht so** / **Nichts für mich**) and
  "Skip" ("Überspringen"). A tap on a verdict keeps it with the note as it
  stands and the prompt becomes "Kept." ("Gespeichert."). **Skip writes
  nothing**, and so does leaving the screen. An own component and a dish with
  no steps have no prompt.
- **After "Cooked today".** The dish page's "Cooked today" opens the same
  prompt under the day's line (the focus stays on the status line, as
  before); it closes after a verdict or "Skip".
- **A verdict on the dish page marks the dish as cooked today** (since
  2026-12-23, [issue 258](https://github.com/nexumia-de/domus/issues/258);
  before, "Good" left "Not marked as cooked yet." above "Last time: good"). The
  day is the device's, as with "Cooked today", and replaces an earlier one, also
  when the verdict is changed on a later day; a dish marked for today already is
  not written again. The toast says "Kept, and marked as cooked today."
  ("Gespeichert und als heute gekocht vermerkt."), or "Verdict kept." when the
  day was there, and its one **Undo** takes back what was written: the verdict
  and the day go back to what they were before. The focus goes to the verdict's
  line, after Undo to the status line ("Undone."). Anything else done in the
  section takes the Undo away. Both or neither: when the store refuses the
  verdict, the day goes back, and when it refuses the day in an Undo, the
  verdict stays (`src/notebook/verdict-today.ts`). When the page is drawn anew
  under the toast (the stock is read again when the page comes to the front), it follows the Undo and a
  toast says "Undone." At the end of
  cooking the verdict keeps no day of its own: Finish has kept it, and a verdict
  after midnight does not move it.
- **Shown as one quiet line** on the dish page, own or shipped: "Last time:
  good – less salt" ("Letztes Mal: gut – weniger Salz"), or "No verdict yet."
  ("Noch kein Urteil."). **Change** ("Ändern", "Give a verdict" / "Urteil
  geben" while none is given) opens the prompt with the note filled in; a new
  verdict replaces the old one, note included, and marks today. "Remove the verdict" ("Urteil
  entfernen") takes it away. The line says nothing about when.
- **Store refuses:** the prompt says the store's sentence and stays open.
- **Read by others** through `cookedDishes()` and `verdictOf(origin, id)` of
  the notebook (pure functions of the engine underneath), so that today's
  ideas ([issue 23](#todays-ideas)) use them without knowing the store.
- **Not here:** the verdict is not in the lists' rows (today's ideas use it), the
  native Linux app neither shows nor writes it (it has no export reader, so format 6
  does not touch it).
- **Test:** `test/notebook-verdicts.test.ts`, `test/verdict-today.test.ts`,
  `e2e/dish-verdict.mjs`, `e2e/dish-verdict-today.mjs`.

## Today's learning point

Built on 2026-12-02 (issue 42, [daily flow](decisions/daily-flow.md): "one thing
per dish, practised while cooking"). It stores nothing new: the choice is
derived from the steps and the skill state ([data model](data-model.md#skill-state)).

- **The choice** (`src/classics/learning-point.ts`, pure, no randomness): of the
  techniques the dish's steps name, in step order, the first one that is not
  marked as learned. The same dish shows the same point until it is learned. A
  dish whose steps name no technique, or only learned ones, has none and shows
  nothing: no section, no sentence. It is chosen from the steps as shown (a
  swapped or chosen filling changes them), for own dishes, shipped dishes and
  frames; an own component has none.
- **On the dish page**, under the ingredients (and the slots of an own dish),
  above "Cook step by step": one block "Today's learning point" ("Heute lernst
  du") with the technique's note as the step note shows it: name, what to
  watch, "Why, and where it comes from" behind a tap with the evidence level
  and the sources.
- **At the start of cooking** (first step of the step-by-step screen): one line
  "Today's learning point: Knife cuts. Watch for it at step 1." ("Heute lernst
  du: … Achte darauf in Schritt 1."). The point is chosen when the screen opens
  and kept: marking another technique as learned on the way does not change it.
- **On the step that uses it** the technique note carries the mark "Today's
  learning point" above its heading. The other technique notes (first use of
  each technique not learned) stay as they were, without the mark.
- **At the end of cooking**, between the day line and "How was it?": "Got it?"
  ("Sitzt?") with the technique's name and two buttons, **Yes, mark as learned**
  ("Ja, als gelernt markieren"), which writes the skill state (the same record
  as "I know this"), and **Not yet** ("Noch nicht"), which writes nothing and
  says "Not marked. It stays the learning point of this dish." The question is
  not asked when the point was marked as learned on the way. A refusal of the
  store is said under the buttons and the question stays. While "Yes" is
  written, both buttons wait. The answer takes the question's place and
  leaves the rest of the end as it is (the day line, a verdict line being
  typed). The dish page then shows the next point, or none.
- **Shipped dishes with a point.** With nothing learned, 110 of the 134
  shipped recipes and 14 of the 14 frames get one (the rest name no technique);
  the count is pinned in `test/learning-point.test.ts`, so a new dish that
  changes it makes the test fail until this line is updated.
- **Not here:** no model, no choice by the day or by chance, not in the
  native Linux app. The block and the technique note link to the technique's
  page (issue 72, [technique pages](#technique-pages)). Checked at 360 x 720 in English and
  German in `e2e/learning-point.mjs`; not checked: a real phone, a screen
  reader, or an own dish (the screen is the same code as the shipped dish's;
  its steps carry the technique as in the existing own-dish checks).

## Skills: the learning path (2026-12-20)

`#/techniques` is the **Skills** screen, under Mine, with the way back to Mine
in the header ("Back to Mine"), as the Ratios ("Tools") list has; Stock keeps
its way back to Today. It replaces the plain list of the technique pages below
([learning path](skills-path.md)).

- **Stages**, a handful a home cook understands, each a heading with a quiet
  progress ("3 of 7"): Knife and prep; Heat: searing, frying, sautéing; Wet
  cooking: boiling, braising; Sauces and emulsions; Doughs and baking. Every
  shipped technique is in one of them (`src/skills/stages.ts`, a test).
- **A skill row** (a link to its page): the name and where the cook stands:
  Learned (marked), "Practised in n dishes" (the cook cooked n dishes whose
  steps use it, derived from the kept cooked days, each dish once) or New.
- **Next:** the first skill, in the order of the path, that is not learned and
  that no cooked dish has used; failing that, the first not learned. Under it
  "Next · Practise with:" and up to three dishes, quick ones first, then those
  never cooked. Dishes marked "Not for me", and with "Without meat and fish"
  on every dish not known to be without, are never offered
  (`src/dishes/offered.ts`); a skill no offered dish uses is passed over.
  None when everything is learned. No points, no streaks, no badges.
- **Today** has one quiet line under the ideas: "Skill to practise next:
  Searing · try <dish>" (one link, to the dish), hidden when there is none.

## Technique pages

Built on 2026-12-03 (issue 72, [frameworks](decisions/frameworks.md), point 5).
Nothing new is stored: the page reads the technique as shipped, the skill state
and the steps of the dishes ([data model](data-model.md#skill-state)).

- **Where.** `#/techniques` is the list of every technique, one link each with
  the number of dishes that practise it and the mark "Learned"; `#/techniques/<id>`
  is one technique. Both stand under the Ratios destination of the navigation
  (the bar and the rail mark it) and are reached from the "More about …" link
  of a technique note (on a step, on the dish page) and of the learning point,
  and from the link "Techniques" at the top of the Ratios list. An id the content
  does not know shows the list with a note.
- **The page** (`src/screens/technique-page.ts`): the name, "What it does" (the
  note as the steps show it: what to watch, "Why, and where it comes from" with
  the evidence level and the sources behind a tap), whether it is learned with
  the one button that changes it ("I know this", "Teach again": the same skill
  record as the step's button), and "Dishes that practise it".
- **The dishes** (`src/techniques/practising.ts`, pure, and
  `src/techniques/dishes.ts`): every dish whose steps name the technique,
  derived anew each time: the shipped dishes and frames as the cook chose their
  fillings, and the dishes of the notebook through the steps of their
  components and their own, with nothing read as ready in stock. They pass the
  one dish filter ("Without meat and fish", "Without shopping" and the rest),
  and the page and the list name the choices that are on, as "What you feel
  like" calls them. A technique no dish names says "No
  dish practises this technique yet."; one whose dishes the filter hides says
  so in other words.
- **Reaction and heat are not shown.** The shipped technique data has neither a
  reaction (browning, emulsion, setting) nor a heat (pan, oven, water) with a
  source, and the issue says missing fields are left out, not invented. They are
  data work with sources (issue 32 surveyed the sources); when a technique file
  gets the fields, the page needs a line for each.
- **What the data gives** (2026-12-03, pinned in `test/technique-pages.test.ts`):
  41 techniques; shaping dumplings is practised by the three potato dumplings,
  searing by five dishes (a frame among them), all with meat, baking by nine
  (seven without meat and fish); brining, deep-frying, resting meat and the warm
  emulsion sauce by none yet.
- **Checked** at 360 x 720 in English and German in `e2e/technique-pages.mjs`:
  the link from the learning point, the dishes of searing, the filter leaving
  none, a technique no dish uses, "I know this" and "Teach again", the list
  under Ratios with its "Learned" mark, the link on a step while cooking and
  back to that step, an unknown address; targets of 44 px, no horizontal scroll. Not
  checked: a real phone, a screen reader, an own dish on the page (the
  derivation is tested).

## Variety

Built on 2026-12-03 (issue 73, [frameworks](decisions/frameworks.md), point 6). Nothing is
stored: the page reads the day kept per dish ([data model](data-model.md#date-a-dish-was-cooked)),
the techniques the steps of each dish name ([technique pages](#technique-pages)) and the one dish
filter. Culina's goal is more varied, not more often, so the page shows breadth and what was left
aside, and rewards nothing.

- **Where.** `#/variety`, the third part of Mine next to My dishes and Components (the bar
  and the rail mark Mine). The owner's issue named the Notebook or the profile place of issue
  50, which does not exist yet; moving the part there later is a link, not a rebuild.
- **The window** (`packages/engine/src/variety/variety.ts`, pure, `today` comes in from the host):
  "In the last 12 months" is every day after the same day a year ago; "Not for a long time" is
  every value whose latest dish was cooked before the same day three months ago, however long ago.
  A rolling window, not the calendar year, so that on 2 January the page does not start from
  nothing. A value cooked 4 to 12 months ago stands in both lists.
- **Counts** by cuisine, by frame ("Put together": the shipped frame a dish is, or was kept from)
  and by technique (the techniques the steps name, each once per dish). A dish counts once per
  value, on the day it was last marked as cooked: one day per dish is the honest limit of "no food
  diary", so a dish cooked twice counts once and the older day is gone. Most dishes first, equal
  counts by name. A dish without a cuisine, frame or technique adds nothing to that kind; a
  kind with no row is not drawn.
- **Not for a long time** lists the same kinds, the longest ago first, each with "last cooked 9
  months ago" and a link to its dishes: a cuisine opens Cook under that cuisine (the other
  choices of the one filter stay), a frame opens its dish, a technique its page. The "this year"
  rows are no links.
- **The one dish filter** applies (a cook who keeps "Without meat and fish" sees only what that
  keeps), and the page names the choices that are on, as the technique pages do. With no dish
  marked as cooked (or none the filter keeps) the page says so in one sentence and shows nothing
  else.
- **Not here:** no streak, no score, no goal, no number to reach, no setting, nothing stored, not
  in the native Linux app. The three parts of the Notebook share one row (`notebookTabs`); its
  links take the room their words need, so that "Components" and "Komponenten" stay on one line
  at 360 px.
- **Checked** at 360 x 720 in English and German in `e2e/variety.mjs` on a fixed clock: the
  empty state, the part under Notebook, five shipped dishes cooked on set days (counts, order,
  the frame cooked 14 months ago, the links and where each leads, the filter, a filter that keeps
  no cooked dish), no streak or goal word on the page, the tabs on one line, targets of 44 px, no
  horizontal scroll. Engine vectors (`vectors/variety`) and `test/variety.test.ts` pin the
  derivation. Not checked: a real phone, a screen reader, an own dish on the page (the derivation
  is tested), a year of real use.

## Favourites

Built on 2026-11-27 (issue 24, [daily helper](decisions/daily-helper.md)).
The user marks a dish, own or shipped, a frame included, as a favourite and
finds the favourites again quickly. A mark and no more: it holds no date, no
count and no place in an order, so it says nothing about how often a dish was
cooked ([data model](data-model.md#favourite), no food diary).

- **The toggle** is a star button at the end of the dish's name on the page of
  every dish (`#/classic/<id>` and `#/dishes/<id>`), at least 44 x 44 px. Its
  name is the same in both states ("Favourite", German "Favorit"); `aria-pressed`
  says which, the star is filled while the dish is marked, and the tooltip
  names what a tap does ("Add to favourites" or "Remove from favourites";
  German "Zu den Favoriten", "Aus den Favoriten entfernen"). The status line
  under the name says what was done ("Added to favourites.", "Removed from
  favourites."; German "Zu den Favoriten hinzugefügt.", "Aus den Favoriten
  entfernt.") or, when the store refuses, the store's sentence, and the mark
  stays as it was. The focus stays on the star. A second tap while a write is
  running does nothing.
- **What the star is for** is said in one quiet line under the quiet line
  (the status line's place) until the star is tapped ("The star marks a favourite.", German "Der Stern
  markiert einen Favoriten."); the button under it on a shipped dish is named for
  what it does, "Copy to my notebook to change it" (German "In mein Notizbuch
  kopieren, um es zu ändern"), and the note "It becomes version 1 of your own
  dish, with its source named" stays at the end of cooking. Two actions, each
  named for its own effect (issue 55).
- **Per dish, not per version**: a new version of an own dish keeps the mark.
  A copy kept from a marked shipped dish is an own dish and starts unmarked; a
  variation is a dish of its own. Deleting an own dish takes its mark with it,
  and Undo brings both back; the mark of a shipped dish is not touched by it.
- **On the rows of Cook's list** a favourite says so at the end of its quiet
  line ("Favourite", German "Favorit"). The row has no toggle of its own: it is
  one link, and a second target of 44 px on a 360 px row would crowd the name
  and the quiet line. The toggle is one tap away on the dish page.
- **Under Mine** (since 2026-12-23, issue 257) My dishes begins with the list
  **Favourites** ("Favoriten"): every marked dish, shipped or own, by name,
  absent when there is none ([Mine](#mine-says-where-one-is-2026-12-23)).
- **"Favourites only"** ("Nur Favoriten") is a tick of the one dish filter,
  with the other choices (it narrows like they do, shows in the folded
  filter's summary and is kept with the filter on this device).
- **"Favourites first"** ("Favoriten zuerst") is a fourth choice of Cook's
  order, after name, "Use up first" and "Not cooked for long": the favourites,
  own and shipped, come first, both groups follow by name, as one list without
  groups. While no dish is marked the list is by name and says so ("No dish is
  marked as a favourite yet, so the list is by name."). The choice is kept on
  this device; a build before 2026-11-27 reads it as by name.
- **Export and import**: the marks are in the export file since format 5 and
  an older file still imports ([exchange](exchange.md)).
- **Not built here**: the native Linux app, which has no notebook and
  reads "Favourites only" as no choice and "Favourites first" as by name
  ([native app](native-linux.md)).

**Test:** `test/notebook-favourites.test.ts` (the mark through the notebook),
`test/cook-favourites.test.ts` (filter, order, kept choices),
`test/store-favourites.test.ts` (the store kind and the migration of a database
from before it), `test/backup-favourites.test.ts` (export, import, older file,
a mark without its dish), `test/dishes-notebook-list.test.ts` (the rows under
Mine), `e2e/dish-favourite.mjs` (360 px, and 1280 px with My dishes beside a
favourite, English and German). Not verified: a screen reader on the star and
the status line, a real device.

## In season

Since 2026-11-30 (issue 41). The table and its rules:
[season table](season-table.md).

- **One quiet line on the dish page** of either origin, under the
  characters and above the portions: "In season now: Asparagus, Peas"
  ("Hat jetzt Saison: Spargel, Erbsen"), followed in muted text by "The
  app's judgement, for Germany." ("Einschätzung der App, für
  Deutschland."). `src/screens/season-line.ts`, `src/season/dish.ts`.
- **What is named**: the entries of the season table that the dish's
  ingredient lines stand for and that are harvested in the cook's
  calendar month, in the order of the lines, each once, by the entry's
  name ("Tomatoes" for two tomato lines; the cook's own green asparagus
  as "Asparagus"). An optional line is not counted.
- **Nothing is drawn** when nothing of the dish is harvested this month:
  there is no "out of season", and produce sold from store (potatoes in
  November) is not named.
- **The month** is that of `today()`, the device's calendar day on
  the app's clock; the line is drawn again with the page.
- The line is text, no control, and is the same at 360 px and at desktop
  width.
- **The native Linux app** shows the same line under the dish's name
  since 2026-12-04 (issue 92), by the same code: `seasonNames` with the
  table and the month of the session's `today` (the device's day;
  `CULINA_TODAY` fixes it for checks), as two labels, the muted one
  with the words of whose judgement it is. It has no characters row, so
  the line stands under the name. `session.inSeason`, `src/ui/dish-page.ts`
  of `packages/linux`.

Tests: `packages/engine/test/season-vectors.test.ts` (the rules, on
invented tables), `test/season-table.test.ts` (the shipped file against
the catalogue, asparagus in May and in November, what a page names),
`e2e/dish-season.mjs` (360 px, English and German, injected clock: an own
asparagus dish in May and November, the shipped gratin in August and
November); for the native app `packages/linux/test/session.test.ts` (what
`session.inSeason` names in three months, optional and repeated lines) and
`scripts/interact.mjs` (the dish page on a fixed day, no error in the app
log; the line itself is judged on the screenshots at 360 x 720). Not
verified: that a month of the table is right (a judgement, from no source),
a real device's clock, a screen reader.

## What it may still need

Since 2026-12-02 (issue 21). The table and its rules: [taste effects](taste-effects.md).

- **A section "What it may still need"** ("Was noch guttun kann") in the dish
  editor, under the slots and above "Goes with", for the ingredients the draft
  holds (a component's lines count). `src/screens/editor/taste-needs.ts`,
  `src/taste/view.ts`.
- **One line per taste nothing brings (changed 2026-12-20)**: of sour, salty,
  savoury, fresh, rich (fat), sweet, hot and crunchy, in that order, the first
  four only: "Flat or heavy? Add something sour: Lemon juice (goes with
  Carrots, Mushrooms, Onions), Vinegar or Tomatoes." ("Flach oder schwer?
  Probiere etwas Saures: …"). The offers come from a short curated list per
  taste (`data/taste-needs.json`, [kitchen affinities](kitchen-affinities.md#what-it-may-still-need)),
  at most three, each with up to three of the draft's ingredients cooks
  combine it with; **ranked** by (a) what is in the staples (salt in the
  cupboard first), (b) how many of the pan's ingredients cooks combine it with,
  (c) the order of the list. Flavour data plays no part. Where nothing
  qualifies: "Flat or heavy? Add something sour."
- **Presence only**: an ingredient brings an effect at the level `low` or `high`,
  and either covers it; the line under the hints says that the table knows what
  an ingredient brings, not how much of it is in the pan.
- **Nothing is wrong and nothing must be added**: the wording is a condition and
  a try. No hint adds a slot; text only.
- **All eight there**: "It has something sour, salty, savoury, fresh, rich, sweet,
  hot and crunchy." An empty draft: "Add an ingredient and it says here what its taste may still want." Until the catalogue is loaded: "Loading the flavour data…" (the flavour data itself is no longer read here).
- **An ingredient the table does not name** (an ingredient of one's own without a
  parent in the catalogue) is said, "Not in the table, so not counted: …", and is
  never taken for an ingredient that brings nothing.
- **"Without meat and fish"** (the one filter kept on the device) holds here: with
  it set, only ingredients known to be without meat and fish are suggested (anchovy and stock are left out of the salty line),
  judged as the filter judges a line of a dish; one the catalogue cannot place is
  left out, and a line says so.
- **Measured foods** (since 2026-12-08, issue 112): where a food of the pan or an
  offer had its basic tastes measured, a line names them: "Sweet, sour, bitter,
  savoury and salty of Carrots, Mushrooms …: measured by a trained taste panel
  (Wageningen University, Taste, Fat and Texture Database, CC BY-SA 4.0)." (German:
  "Süß, sauer, bitter, herzhaft und salzig bei …: von einem geschulten
  Geschmackspanel gemessen …"). [Measured values](taste-effects.md#measured-values).
- **Under the hints**, once: "A judgement of this app, written by an AI model: …
  Nobody has cooked it."; after the measured line "Everything else is a judgement
  of this app …"
- Not here: "Cooking now" (issue 19, not merged; it adds its own hints above "What
  fits" with `tasteView`), the dish page, the native Linux app (issue 25).

Tests: `test/taste-effects.test.ts` (the shipped file against its schema, the
catalogue and the coverage rule; the owner's pan, a control with all four
covered, the filter with its control, the words in both languages),
`test/taste-measured.test.ts` (the measured file, its licence, the five tastes
it decides, the measured line),
`packages/engine/test/taste-vectors.test.ts`, `e2e/editor-taste.mjs` (360 px,
English and German: empty dish, the owner's pan with sour, salty and fresh and no
umami, the wording, the measured line, the control, the filter). Screenshots:
`screenshots/editor-what-it-needs-*`. Not verified: that a hint is useful to a
cook, a screen reader, a real device, "Cooking now".

## When to add

Since 2026-12-02 (issue 20). The table and its rules: [add stages](add-stages.md).

- **A second line on each offer of the dish editor's "Goes with"**, in
  "proven together" and "from the flavour data" alike: the stage in words,
  "At the start, with the onions" ("Am Anfang, zu den Zwiebeln"), "At the
  end, off the heat" ("Zum Schluss, vom Herd"); where a stew differs,
  "; in a stew: …" ("; im Eintopf: …"); then the table's note in the same
  line after " · " ("Briefly, it turns bitter when it burns").
  `src/screens/editor/pairing-suggest.ts`, `src/stage/view.ts`.
- **Nothing for an offer the table has no stage for** (meat, flour, fruit,
  an ingredient it does not name): the offer is the same as before.
- **Once under the lists**, when at least one offer shows a stage, a muted
  line: "When to add: a judgement of this app, written by an AI model. Nobody
  has cooked it." ("Wann es dazukommt: eine Einschätzung dieser App, von einem
  KI-Modell geschrieben. Niemand hat es nachgekocht.").
- The offer is still one button that adds the ingredient; the stage is part
  of it, text only, and the offer stays above 44 px.
- Not here: the dish page's closed "Goes with" (it offers nothing to add),
  "Cooking now" (issue 19, not merged), the native Linux app (issue 25).

Tests: `test/add-stages.test.ts` (the shipped file against its schema, the
catalogue and the coverage rule; the words in both languages),
`packages/engine/test/add-stage-vectors.test.ts`, `e2e/editor-pairing.mjs`
(360 px, English: with tomatoes in the draft garlic says "At the start", basil
"At the end", olive oil "First"; the line about the judgement once).
Screenshots: `screenshots/editor-goes-with-*`. Not verified: the German line in
the browser (the German run of that check ends before the offers; the words
are tested as strings), a screen reader, a real device.

## Dishes like this

Since 2026-11-24, on the page of every dish (a shipped dish, a frame as
the cook chose its filling, an own dish of the notebook as shown with a
swap): a section **Dishes like this** ("Ähnliche Gerichte") under the
recipe (after the method, and for an own dish after "What goes in, all
the way down") and above the closed sections at the foot (Goes with,
Nutrition per portion, Source). Up to five other dishes, each a row
link to its page with its name and one quiet line of what it shares
("Shares: Cheesy, From the oven, Creamy"). **When no dish is alike
enough there is no section at all**: no heading, no sentence. Placed
there because at 360 px the ingredients and the method fill the first
screens and the list is a way on once the recipe is read; a link "Dishes
like this" at the top was the plan's idea and was not taken, because on
most dishes it would lead to nothing. Pure part `src/browse/alike.ts`
(`dishesLike`, exported nowhere else yet; the native app does not show
it), section `src/screens/dish-like.ts`, texts `strings.characters`.

**The measure, the project's judgement:**

- **What is compared**: the characters of the two dishes as the lists
  have them ([characters](#characters): computed, with the cook's
  correction on an own dish), without "with meat" and "with fish": they
  say what is in a dish, not what it is like, and two dishes that share
  only meat are not alike. The dish of the page is read as the entry of
  the dish as shown (a swap, a chosen filling), with the course only
  where the lists know it: an own dish whose course is a word of its own
  ("Hauptgang") has no course here, as in the lists.
- **Score**: the characters both have over the characters either has
  (Jaccard). **A match needs at least two shared characters and a score
  of at least one half.** One shared character is a weak match even when
  it is all either dish has (red berry pudding and every other dish that
  is only sweet); two of five is mostly unlike.
- **Seasoning alone is no likeness.** Tomatoey, garlicky, lemony and
  spicy say how a dish is seasoned (a tomato base, garlic, lemon,
  chilli); they count in the score, but a match needs one shared
  character outside them. Masoor dal and the tacos share tomatoey,
  garlicky and lemony and nothing else: not alike. The four were chosen
  from the table as the characters of a seasoning that runs through
  unlike dishes; sweet, cheesy, eggy and mushroomy say what the dish is
  made of and stay full characters. A judgement.
- **Course**: a dish of another course is never like it, where both
  state one (a dessert is not like a main; Napfkuchen is not like the
  baked flan); a dish without a course is compared with every course.
- **Ties**: more characters shared, then the same "without meat and
  fish", then the same cuisine, then the order of the lists (own dishes
  first).
- **The dishes it chooses from** are those of the lists (`dishEntries`):
  own (the head of each family) and shipped, never a sauce base that is
  no dish, never the dish itself; for an older version the head of its
  family counts as the dish itself. **The same dish under another key is
  never offered**: a shipped dish and its copy kept in the notebook (the
  record's `x-origin`, `copyOf` on the entry), two copies of one dish,
  and a frame and a recipe that is one of its parts, chosen or an
  alternative of a slot (`from.recipe` of its components, `parts` on the
  entry): chana masala is not "like" the chickpea curry plate built on
  it.
- **No claim of taste**: the heading and the line say what was
  compared, nothing more.

Counted on 2026-11-24 (after the review below): **21 of the 121 dishes
of Cook get a section** (20 of 120 since 2026-12-02, when the potatoes
with cheese left with the Milwaukee texts). What comes out: the cheese
gratins together (two since then),
the egg custards together, the two cakes, the two sweet baked desserts,
the egg and cheese mains, the raw salads (çoban salatası with kachumber
and horiatiki), ratatouille with pollo alla contadina (tomatoey, fried).

**Review of the first version (2026-11-24).** An independent review
computed all 29 pairs of the first version and found weak ones, some
ranked first: a frame with the recipe it is built on (chana masala and
its plate, souvlaki and its plate, pollo deshebrado and the tacos), and
matches of seasoning alone (dal and tacos at 1.00, souvlaki with dal and
tacos). Both are now excluded as above. "Uncooked", left out of the
first version because it was said of 20 cooked dishes, is fixed in its
rule ([dish characters](dish-characters.md#uncooked-reads-the-plain-actions-2026-11-24))
and counted again. The page compared an own dish's unknown course word
and found nothing; it now reads the course of the lists. Opening a dish
page made every entry anew (the catalogue map was a new object on each
`loadNames`); the map now keeps its identity
(`test/browse-entries.test.ts`, "the names loaded again ... keep the
entries", fails on the code before).

**Test:** `test/dish-like.test.ts`: on written entries one shared
character not enough, two of five not enough beside two of four
(control), meat and fish left out and uncooked counted, seasoning alone
not enough (control: with one other shared character), no characters no
like, course, the dish itself and a kept copy (control: an own dish not
kept from it), a frame and its part or a copy of its part (control: a
recipe that is no part), the like input, the order of the ties, at most
five; on the shipped dishes gratin dauphinois (the potato gratin, then
the cauliflower), crème caramel (latte brûlé, then the three creamy egg
custards), Napfkuchen (only the torta mantovana), the pairs that must
not match (chana masala and its plate, souvlaki and its plate, pollo
deshebrado with the tacos and the burrito; dal with the tacos, souvlaki
with dal and tacos, pollo deshebrado with dal) beside the controls
(gratin and potato gratin, œufs à la neige and huevos amerengados,
Napfkuchen and torta mantovana), the raw salads, tomato eggs not like
pizza, the controls pot-au-feu, cocido, Bratkartoffeln and rote Grütze
(none), and invariants over every dish (never itself, never across
courses, every match at or above both thresholds, never a frame with
its part, symmetric). `test/dish-shown.test.ts` (a course word the app
does not know: the like input has no course and finds a main; control:
with the word it finds nothing). `e2e/dish-like.mjs` (English and German
at 360 px: the heading, the two gratins in order with three shared
characters each, its place between the recipe and the closed sections,
a row opening the potato gratin whose page names the gratin back, the
layout; the controls pot-au-feu and the tacos with no section; the copy
kept in the notebook like the other gratins and the shipped gratin not
naming its copy, which failed with the copy rule taken out; after a
click the check reads a page only once its heading is there, since the
address changes before `hashchange` reaches the app and the page left
stands until then). Not
proved: what a cook thinks of the matches; a real notebook (own dishes
are compared by the same entries, tested only with written ones, one
kept copy and one own dish with an unknown course); desktop width; a
screen reader.

# One filter over every dish

Since 2026-11-21 the shipped classics and the dishes of the notebook are
one list with one filter, instead of two parts of the app each with its
own; the origin is only a choice of the filter.

- **One entry.** `src/browse/entry.ts` gives every dish the same entry,
  whatever its origin (`own` or `shipped`): name, link, course, cuisine,
  characters, whether it is without meat and fish, and whether every line
  has an amount. For a shipped dish "without meat and fish" is the value
  set by hand in its file; for a dish of the notebook it is derived from
  its ingredient lines (`src/characters/meat-free.ts`, the list
  `meatAndFish` in `data/dish-characters.json`, since 2026-11-21): not
  meat-free when a line is meat, poultry or fish by its USDA category, or
  one of the animal foods USDA files under Fats and Oils (lard, tallow,
  bacon grease, chicken, turkey and goose fat, the fish oils, shortenings
  made with lard or tallow; a line of plain "fat" is the animal-fat group);
  meat-free only when every line is known, and otherwise not known, which
  the filter leaves out. Not known: an ingredient the user made up, a line
  naming a group with an animal food below it ("shortening"), a slot whose
  component is gone or empty. A component nested in another counts with
  all its ingredients, with or without amounts. A group without a category
  of its own (butter, peas, beans) is known by its foods. **What it cannot
  know:** an ingredient the catalogue files as a plant or dairy food that
  holds meat or fish in fact (the catalogue has no stock, gelatine,
  anchovy or fish sauce today; a user's own "stock" is made up and so not
  known), and anything outside the lines (a dish cooked in a meat broth
  that is not a line).
- **One filter.** `src/browse/filter.ts`: origin, character, course,
  cuisine, "Without meat and fish", "Only with every amount given"; each
  choice only drops entries. It is kept in `localStorage`
  (`culina.dishes`), like the theme. Every screen reads and keeps it
  through `currentDishFilter` and `keepDishFilter`; where the browser keeps
  nothing (private mode), the choice holds for every screen until the page
  is closed. **A link inside the app never changes the filter**; only an
  old address from outside does (below).
- **Without shopping** ("Ohne Einkauf", since 2026-11-30, issue 69,
  [decision](decisions/without-shopping.md)): a tick of the one filter,
  the last, kept with it (`noShopping`) and named in the folded filter's
  summary. It keeps the dishes whose every required line the staples
  alone cover: the finder (`makeable`, as for "Only with what I have") is
  asked with a stock made in memory of the items marked as always there
  and nothing else (`withoutShoppingOf` in
  `src/dishes/without-shopping.ts`). Nothing is stored and nothing is
  written to the stock; what is ticked as there without "always there"
  does not count; water is the kitchen's. It is not a fact of an entry:
  `matchesFilter` is given the keys the finder found and keeps no entry
  without them. Cook's list and "Surprise me" ask, and the native app's
  Cook since 2026-12-06 ([native app](native-linux.md#the-filter-over-the-dishes));
  the finder from one ingredient does not offer it. **A frame** is asked as
  the cook chose it and, if that needs more, with every other filling of
  its slots (the fewest slots changed first); the filling the staples
  allow becomes the cook's choice while the app is open
  (`applyFillings`), so the row, the page, cooking and Keep show it.
  **No staples set up:** under the ticks one quiet line says that the
  choice needs them, with the button "Set up your staples" to
  `#/stock/staples`; the choice then finds nothing. **What the shipped
  data gives:** with salt, sunflower and olive oil, wheat flour, eggs,
  rice and ten spices as staples, 6 of the 120 dishes: chapati, the four
  plain rices (gohan, basmati chawal, khao suai, bai mi fan) and boiled
  eggs; with the whole preselection of 31, 15 (those and latte brûlé,
  buttermilk pancakes, crème caramel, crêpes, Eierstich, egg fried rice,
  Eierkuchen, pizza dough, scrambled eggs; the egg noodles were the 16th
  until the German classics moved to Davidis 1849 on 2026-12-02: they now
  want rusk crumbs); no shipped frame
  either way. **Test:** `test/without-shopping.test.ts` (the real files
  and catalogue: the six; controls with no staples, with the same foods
  only ticked, and without the keys; a frozen source, so a write to the
  stock would throw; the set meal found by its omelette when the staples
  are what that filling asks for, not found without the frames'
  alternatives, the filling chosen by `applyFillings`, and left alone
  with the salmon a staple too), `e2e/without-shopping.mjs` (360 px,
  English and German: the line and the empty list with no staples, the
  16 with the preselection saved, the choice kept over a reload, the same
  stock records before and after, 44 px targets, no horizontal scroll).
  Not proved: a frame getting another filling in a browser (no shipped
  frame is covered by the preselection), a stock read from a synced
  storage, a real phone.
- **One set of controls.** `src/screens/dish-filter.ts`: selects of 44 px,
  drawn only where there is something to offer, and four ticks.
  The origin
  select offers "All dishes", "Mine" and "Shipped" (German "Alle
  Gerichte", "Meine", "Mitgelieferte"), short enough that no option is cut
  off in half a phone's width, in either language. A stored
  choice no dish has any more stays offered under its name, so that it can
  be seen and dropped. The control that had focus keeps it when the
  controls are drawn again after a change.
- **One list** (`src/screens/dish-list.ts`, view logic in
  `src/browse/list-view.ts`), on **Cook** (`#/cook`, since 2026-11-22,
  [decision](decisions/cook-screen.md); before, the same list stood on
  Start and on the Notebook's Dishes). In this order: one row with the
  search by name and the button **Filter** (since issue 102; its name for
  assistive technology says how many choices are active, "Filter, 2
  chosen"); the active choices as chips, each named "Remove “…”" for
  assistive technology, a tap drops that choice and the focus goes to the
  chip now in its place, or to Filter when none is left; a count line ("4
  dishes"), the rows. **Filter** opens a sheet (a modal `<dialog>`: Escape,
  the cross and a tap beside it close it, the focus returns to the button)
  with the tick **Only with what I have**, the select **Order** (by name,
  **Use up first**, **Not cooked for long**, **Favourites first**; both
  below, under [Cook](#cook)) and the filter's selects (origin, character,
  course, cuisine in two columns from 360 px) and ticks; the list behind
  follows every change at once; at the foot **Show all** (while a choice or
  a search is active: lets go of the search, the filter and of "Only with
  what I have", as the list's own Show all does; the order stays) and
  **Show <n> dishes**, which closes the sheet. With "Only with what I have"
  on and nothing ticked, a quiet line under the switch says why the sheet
  shows no dish (the way to tick is in the note behind it). An order other
  than by name is a chip too; dropping it orders by name. Until issue 102
  the switch and the order stood above the list and the filter was folded
  behind one line (a `<details>`). Every dish whose entry passes the filter and the search, sorted by
  name in the content language, own and shipped mixed; by name in groups
  under a heading each ([below](#cook), since 2026-11-24). A row is the name and
  a quiet line: course (not in a course's group, whose heading says it), cuisine, and the origin ("My dish", "Shipped") while
  the rows shown hold both (with one origin left, by "From", a character
  or a search, no row repeats it). A row of a shipped
  dish opens `#/classic/<id>`, a row of an own dish `#/dishes/<id>`. Nothing
  found says "No dish fits these choices." and offers **Show all**, which
  empties the filter and the search, lets go of "Only with what I have" (the
  order stays) and puts the focus on the search field. The catalogue loads
  after the first draw (it gives the characters of the ingredients it places
  and whether a dish is without meat); the list and the controls are drawn
  again once it is there. Until then the list does not say that nothing
  fits: it shows the rows that pass already, or, with none, one quiet line
  "Reading the dishes …" and no Show all. The search text lives until the
  page is closed; the filter is the stored one, shared with the random pick,
  and survives a reload. Where the browser cannot store it, it holds until
  the page is closed.
- **My dishes are the user's own (since 2026-11-23,
  [decision](decisions/sauces-are-parts.md)), below the favourites (since 2026-12-23,
  [Mine](#mine-says-where-one-is-2026-12-23)).** `#/dishes` is a plain list
  (`src/screens/notebook-list.ts`, rows in `src/dishes/list.ts`, search in
  `src/shared/notebook-rows.ts`): the user's own dishes in their order; a
  row has the name and a quiet line (course, cuisine); the search by name,
  "Add a dish" and "Put a dish together at random". No shipped dish but the
  favourites and no
  choice of origin: the shipped dishes are on Dishes, and "Keep in my
  notebook" on one brings a copy here. No dish filter, no "Only with what I
  have", no "Use up first": those are on Dishes. A notebook without a dish of
  its own says so, names Dishes as the place to keep one from, and offers its
  example data. Until 2026-11-23 the shipped dishes stood here too, under
  "Shipped with the app", with a select "From". **Test:**
  `test/dishes-notebook-list.test.ts`, `e2e/dish-browse.mjs`,
  `e2e/kit-parts.mjs`.
- **A sauce that is a base is no dish (since 2026-11-23).** The
  shipped bases of the course sauce (27 of them) are on no dish list, in
  the finder or the random pick; they are in the Components list. Cook
  lists 107 of the 134 shipped files and the 13 frames, 120 rows (108, 135 and 121 before 2026-12-02). A slot of a frame that has alternatives offers a choice under the ingredients; the screen, the cook screen and Keep follow it. A choice starts cooking the dish again at its first step, since the method is another one (before 2026-11-24 the cook screen, reached by its address or the browser's way back rather than the Cook button, could resume at the same number of a different method); an id that is no recipe of the slot changes nothing, and the shipped filling clears the choice (`chooseFilling`, `test/frames.test.ts`: "a choice is kept against an id that is no recipe of the slot …"). **A frame is judged by the filling the cook chose, everywhere** (since 2026-11-24): Cook's list and everything computed for it read the frame as chosen on its page (`dishClassics` in `src/classics/content.ts` lists it through `asChosen`): its entry (the meat line of the native row, the characters, "complete"), the filter, "Only with what I have", "Use up first" and the random pick's pool; with no choice made nothing changes for any dish. Before, they judged a frame by its shipped filling: after choosing the omelette the set meal's page said "Without meat and fish" while "Without meat and fish" on Cook left it out and "Only with what I have" asked the stock for the salmon. A choice reaches the list on its next draw, coming back from the dish page: `dishClassics` compares each dish's choice (`choiceKey` in `src/classics/choices.ts`) and is a new array after a change, with every other dish the same object, and the cached entries (`src/browse/entries.ts`) keep the entry of every dish whose classic is the same object, so a choice makes one entry anew, not 120. Keep (`withChoices`, every alternative kept) and the Components list (`classics()`, every component of every shipped dish, alternatives too) are unchanged. The choice is not stored: after a reload the frame is shipped again, on its page and in the list alike. The web row names course and cuisine, not meat; the frame's name stays the shipped one ("… with rice, salmon and cucumber salad" with the omelette chosen; a name is data and was not changed here). **Test:** `test/frame-choice-list.test.ts` (on the real files and catalogue: the set meal with the omelette is without meat and fish, without "with fish", passes the filter and is in the random pick's pool; the shipped filling again brings it back; the stock with eggs and no salmon covers it as chosen and not as shipped; "Use up first" places it by the eggs as chosen and by the salmon as shipped; controls: the tacos' and the chickpea curry's entries are the same objects, one entry made anew; all four tests fail with the old `content.ts`), `linux/test/session.test.ts` "a choice of filling reaches Cook's list …", `e2e/frame-choice.mjs` (360 px, English: as shipped the filter leaves the set meal out; the omelette chosen on its page, back on Cook the filter lists it; controls: the tacos stay out, the rice bowl in, both rows' lines unchanged; on the code before, the check of the filter after the choice failed and the others passed). Not proved: a reload in a browser (the choice is in module memory only), the native list page on a screen. A frame is a dish of the app's own composition ([format](classic-format.md#a-frame)): its Source section says that the app put it together from its own recipes, names each part with where it comes from, and says that nobody read or cooked the combination; it can be kept in the notebook like a base (`test/frames.test.ts`, `e2e/kit-parts.mjs`). **Test:** `test/sauce-bases.test.ts`, `e2e/kit-parts.mjs`.
- **The way back from a dish.** A dish, shipped or own, has one link back,
  "Back to the list" (`src/screens/list-return.ts`). Opened from a row of
  Cook, it is the browser's back to Cook, so the list is as the user left it
  (also after the cook screen and back); opened any other way (a bookmark, a
  link from elsewhere) it leads to the list the dish belongs to: an own dish
  to `#/dishes`, a shipped one to `#/cook`. Opened from a row of
  My dishes (own or a shipped favourite), it is the browser's back to that list. A history
  entry marked by an older version (from Start or the old Dishes list) is
  still a way back. It never changes the filter. The own dish's link hides
  from 720 px, where the list stands beside it. Since 2026-11-24 the way
  back (the browser's back and "Back to the list", also after cooking step
  by step and coming back) shows the list **where it was**: the same
  scroll, the row that was opened between the header and the bottom bar,
  and the keyboard focus on that row's link, so that a keyboard or
  screen-reader user is at the dish they came from. Before, the shell
  scrolled every screen to the top and focused its heading, and the user
  scrolled 121 rows again. The rule is the shell's for every screen
  ([Navigation](#navigation), "The place on the way back"); Cook's list
  keeps the focused row when it draws its rows again (the catalogue read
  just after the screen is drawn), `drawRows` in
  `src/screens/dish-list.ts`. When the list changed meanwhile (the filter
  changed in another tab, the dish kept) and the row is gone, the link that
  now stands nearest to its place takes the focus. **Test:**
  `test/shell-place.test.ts`, `e2e/list-place.mjs` (360 x 720, English, the
  real content: the first dessert, about 10000 px down, put 40 px below the
  top of the band (not its middle, so that centring the link would show),
  opened and left by the browser's back, by "Back to the list", and by
  "Back to the list" after the cook screen and back; each time the scroll
  within 1 px, the row in the band, its link focused; back, forward and
  back again with the dish scrolled to 300: the dish at 300 and the list
  where it was with the row focused; left by the navigation and back: the
  scroll as it was and a link in the band focused, not the heading; the
  control, the dish reached forward at the top with its heading focused;
  another tab choosing "Main course" while the dessert is open: no error,
  a row in the band focused). The three checks of the way back failed on
  the code before the first change (scroll 0, the heading focused); the
  checks of forward and back again and of leaving by the navigation failed
  on the first version (the dish at 886 for 300, then the list at 300 with
  the heading focused), the controls passed there and after. Not proved:
  a screen reader announcing the row, a real phone, scrolling by touch
  (the check scrolls by script), the German texts (the mechanism has
  none).
- **The first screen at 360 x 720** (issue 102). On Today the one-time
  staples offer in one line, then the ideas; the entry "I have …" under the
  first idea is on the first screen too (issue 228). The first dish, an
  idea or else the first row, starts in the upper half of the screen, with
  the staples offer still showing (`e2e/dish-browse.mjs`: 354 of 720 with
  the two fictional dishes, in Chromium with the local font; not measured
  with DejaVu Sans). Before, the first row was at y ≈ 565 and the check
  allowed it to the bar once the offer was answered (owner's answer A on
  issue 19, 2026-12-04, which keeps "Cooking now" its own link under the
  title).
- **The old country lists.** `#/classics` and `#/classics/<country>` are no
  screens of their own any more: the router hands them to
  `classicsRedirect` (`src/screens/classics/classics-list.ts`), which stores
  the filter "Shipped dishes" (with the country as the cuisine; a country
  the app does not know gives none, and every other choice is dropped) and
  replaces the address with `#/cook` (until 2026-11-22 `#/dishes`) without a
  new history entry. So old bookmarks and links from outside open the one
  list with that choice; the navigation then marks Cook. No link inside the app leads to these
  addresses (the link back from a shipped dish led to `#/classics/<country>`
  and so replaced the user's filter until 2026-11-21; Cook's part
  "Classics" is being removed by its own change).

**Test:** `test/browse.test.ts` (the shipped classics and catalogue, a
notebook built in memory, a plain object as the store),
`test/browse-list.test.ts` (order, each choice, combined choices, the line
under a name, the filter of an old address, the summary's choices, the kept
filter with a store that throws; entries written by hand),
`test/router.test.ts` (the redirect without a history entry),
`e2e/dish-browse.mjs` (360 x 720, the two fictional shipped dishes and the
example data: both origins in one list on Cook, each choice narrows, choices
combine, Show all, the choice across a reload and on the old address
`#/start`, the first dish in the upper half of Cook's first screen with the
sheet closed and the staples offer showing, the Notebook's Dishes as the own dishes in a plain list without the
filter and without a choice of origin, a shipped row of Cook opens its
dish, the old addresses, the way back to Cook with the filter untouched, no option of a select cut off in English and German, no "nothing
fits" while the catalogue is held back, the focus after Show all, no
horizontal scroll, 44 px targets). The private-mode fallback is proved only
with a store that throws in the unit test, not in a private window. Not proved: the
list with the real 48 shipped dishes in a browser beyond a look at a
screenshot, desktop width beyond a look, German in a browser beyond
`e2e/german.mjs` walking the screens, a screen reader on the count line.

# Stock

What is in stock, with as little upkeep as possible
([decision](decisions/recipe-book.md), points 4 and 5; data:
[stock item](data-model.md#stock-item); rules:
[engine rules](engine-rules.md#stock)). Not an entry of its own: the stock
screens are reached from [Cook](#cook) ("Stock" beside its title;
"Back to Cook" on the stock list), and the navigation entry Cook stays
marked on them, so the stock is two taps from every screen. The list's heading is "Stock".
Texts: `src/strings-stock.ts`. Since 2026-11-20 the stock is the collection
`stock` of a space, shared with the other apps of the household
([decision](decisions/stock-in-spaces.md)).

- **Tick what you have** (`#/stock/add`). A list to tick from: the
  notebook's ingredients and components by name (the search finds an
  ingredient by its other names too, as in the
  [picker](#ingredient-picker)), then the catalogue by
  search (the picker's catalogue section; choosing copies the entry and
  its parents into the notebook and ticks it, with a toast and Undo; a thing
  another device has put in stock already is left as it is, and the toast
  says it is in stock without an Undo, issue 250, `e2e/stock-already.mjs`;
  a quick double tap on a catalogue entry is one pick).
  Many ticks in a row without leaving the screen; each is saved at once and
  stores nothing but `present: true` under the key of the thing. Ticking
  again unticks (`present: false`, the record stays), with the toast and
  Undo. "Always there" is a button on a ticked row (a check mark and a
  bar as well as colour); that item counts as present until unticked.
  "Always there" can be set on any item. A tick is a box with a check mark,
  not only a colour. **The catalogue search offers first** the entry whose
  name (in any language) is the search text itself, then names that start
  with it, then the rest (`rankFound`, `src/catalogue/tree.ts`): "Kartoffel"
  offers the potato before potato flour, "Tomaten" the tomatoes before the
  canned tomato products (a tester's finding of 2026-11-21: he took the first
  entry and had potato flour in stock). **Test:** `e2e/stock.mjs`,
  `e2e/everyday-stock.mjs`, `test/stock-staples-parts.test.ts`,
  `test/stock-notebook.test.ts`.
- **Staples** (issue 39, 2026-11-28; before: salt and pepper to tick on the
  list). Set up once on "Your staples" (`#/stock/staples`), reached from the
  stock list ("Change staples") and from a quiet one-time offer on Cook's
  first visit, one line since issue 102 ("Set up your staples" and a cross
  named "Not now"; either is remembered on
  the device under `culina.staples-offer`). The screen lists the app's
  preselection, 31 catalogue ingredients of a central European home kitchen
  (`src/stock/staples.ts`; the list is the app's judgement and says so on the
  screen), all ticked; the cook unticks what is not there and adds others
  by the search below it: first "Your notebook", the notebook's ingredients
  that are not in the list yet, by every name as in the
  [picker](#ingredient-picker) and only while there is a search text that
  finds one, then the catalogue, which leaves out what the notebook has
  (`src/screens/stock/staples-notebook.ts`; until 2026-12-24 only the
  catalogue was searched, so a food picked in an editor before could not be
  added, issue 307). A tap adds the food ticked. "Save staples" writes each ticked entry as a
  stock item that is there and always there (`present: true`, `always: true`,
  no amount, no date; the catalogue entry is copied into the notebook first,
  as the picker does) and takes away the ones unticked since (one with an
  amount, state or date keeps it and loses only "always there"); the toast
  has Undo for the whole save. Save is one change of the stock
  (`src/shared-stock/staples-edit.ts`, since 2026-12-23), whole or not at all,
  and it and its Undo go to the space used when Save was tapped. The list names only what the catalogue or the
  notebook can name: nothing while the catalogue loads, and an entry it
  cannot name is neither shown nor written. On a later visit the ticked ones are those set up,
  the rest of the list stays offered. Nothing is assumed silently: an
  ingredient that is not on the cook's staples is not there. Staples count
  as there wherever the stock is read (the finder, "Only with what I have",
  the hand-over offer on a dish page), as every `always` item does, until
  one is gone (next item). Water is no staple, the finder treats it as the
  kitchen's ([engine rules](engine-rules.md#what-the-stock-allows)). The
  stock screen leads with the staples by name (an item that is always there
  and has an amount, state or date stays among the other things, with its
  detail), then "Other things", the stock as before, shown only when it has
  rows. **Test:** `test/staples.test.ts` (ids exist, none twice, first visit
  and later visit, a staple counts as there in the finder and an unticked one
  does not), `test/staples-save.test.ts` (the save and its Undo, with two
  spaces), `e2e/staples.mjs` (360 px, English and German: the offer, set
  up, untick two, written fields, Undo, the hand-over offer asks for salt
  until it is a staple and not for the eggs the staple "Egg" covers; an
  amount kept on untick; no id while the catalogue loads; nothing written
  without the catalogue), `e2e/staples-notebook.mjs` (a food picked in an
  editor, the cook's own one, an amount in stock kept),
  `e2e/everyday-stock.mjs`. The native Linux app has
  [the same](native-linux.md#your-staples) since issue 143.
- **A staple that is gone** (issue 40, 2026-12-02). Each staple on the stock
  screen is a chip with the name, which opens the item, and a button "It's
  gone" ("Ist alle") at its end. One tap does two things and says it with one
  toast, "Salt is on the shopping list." and Undo for both: the staple goes
  on the shopping list of the space as one entry (its name in the cook's
  language, its ingredient, no amount, the origin "staple"; the category is
  the household's own word, its earlier choice or the usual item of the name, as for every
  entry), and the staple goes out of the stock and stays a staple. Where the
  list already has an open entry for that ingredient, nothing is written to
  the list (rule 5 would only raise it; it is left as it is). The list is
  written first, then the stock: a page that closes between the two leaves
  an entry on the list and a staple that is still there, never a staple that
  is out and on no list; a stock write that fails takes the entry off the list
  again. An out staple is not there anywhere (the finder, "Only with what I
  have", "Without shopping", the hand-over offer): it is not an item of the
  stock list, it is a record `present: false` with `always: true` kept and the
  time it went out, `goneAt`
  ([data model](data-model.md#a-staple-that-is-out)). On the staples list it
  stays as a chip that says "gone, on the list" ("alle, auf der Einkaufsliste")
  while the list holds an open entry for it, "gone" ("alle") when it does not
  (the entry was removed in the shopping list without buying), with the
  button "It's there again" ("Wieder da") that brings it back by hand (with
  Undo, which makes it gone again with its old time); the entry on the list
  is left where it is. Ticking it on Stock → Add brings it back the same way,
  still a staple. While every staple is out the staples still count as set
  up: Cook does not offer to set them up and "Without shopping" does not ask
  for them (it then finds what the staples that are there cover). **Back when bought:** whenever Culina reads (on start,
  after each sync cycle that changed something, after its own writes) it looks
  in the list of the used space for an entry of that ingredient that was
  bought (`bought.at`) strictly after the staple went out; the staple is then
  there again, `present: true` and `always: true` and nothing else
  (`src/stock/gone-staples.ts`, `returning`; the write is `returnEdit`, worked
  out from the record as stored then, so a staple that came back, went out
  again later or was unticked for good meanwhile is left as it is). An entry
  bought before it went out, or at that very time, does not count; a staple
  out with no valid `goneAt` is brought back by hand only. Entries are matched
  by ingredient id, as Culina's hand-over writes them. "Change staples" sees
  the out ones as ticked staples; unticking one there drops it from the
  staples for good (`always` and `goneAt` go, the record stays as `present:
false`). The list's rules and usual items are in the hand-over module
  (`hand-over.js`), which main.js loads when the first staple goes (the same
  note as on the dish page when it does not load); main.js carries neither.
  What the app does not know: whether the household really has none left
  (nothing is asked), a purchase that was not ticked in Emptio, which entry a
  hand-written entry without an ingredient stands for. **Test:**
  `test/staples-gone.test.ts` (the pure rule and its edges, the decisions on
  the record, the write with Undo, the unlucky orderings),
  `e2e/staples-gone.mjs` (360 px, English and German: gone, entry in the
  list, "gone, on the list", Undo, entry ticked as Emptio ticks it, back on the
  next start, by hand and Undo). Orderings:
  [stock orderings](stock-orderings.md#a-staple-that-is-gone-issue-40). The
  native Linux app has [the same](native-linux.md#your-staples) since issue
  143, without the list entry in a space on this device only.
- **The list** (`#/stock`). Sorted by use by where one is known (nearest
  first), then by name. A row shows the name and only what was entered
  (amount, state, "always there") and the remaining days in plain words:
  "2 days left", "1 day left", "use by today", "past use by". No alarm
  colour and no judgement: the words carry the information, and all three
  use the same text colour. The days come from the engine's `stockExpiry`
  with today from the injected clock; an item without a use-by date shows
  none, unless the ingredient's recorded shelf life gives exactly one date
  for the item's state and date prepared. Remove acts at once with the toast
  and Undo.
- **The space** (on the list). "Stock of Home" names the space whose stock
  is shown; with more than one space on the device a choice ("Stock of")
  that the device remembers (`culina.space`). Choosing another space takes a
  toast and its Undo away at once (issue 241, `e2e/stock-undo-space.mjs`): the
  Undo is about the space before. When another tab chose it, the toast stays
  and its Undo writes to the space the action wrote to (issue 242). Below it the sync status in
  a few words (on this device only, not synced yet, syncing, in step with
  the household, not in step and why), updated in place, and a link to the
  space in the Household app, where spaces are made, shared and given a
  storage. When the shared database cannot be opened (a private window)
  the list says so and offers no ticking. **Test:** `e2e/stock.mjs`
  (device only), `test/stock-notebook.test.ts` (which space is used).
- **Detail of one item** (`#/stock/<id>/edit`). Amount and unit, state,
  date prepared (a native date field with a "Today" button from the
  injected clock), use by (with "Clear"), always there, note: all optional,
  an empty field says nothing. Where the ingredient has a recorded shelf
  life with a source, the dates it allows are offered as buttons; nothing
  is applied unless chosen. "Use some" subtracts an amount (any unit that
  converts, else a quiet sentence) from the amount in stock at once; using
  all of it removes the item with the toast and Undo. Saving is worked out
  from the record as stored at that moment, so fields of another app
  (Mixtura's `moreBatches`, `x-...`) and batches added elsewhere stay.
  Nothing is focused on open.
- **Prepared components** are stock items with `ref.kind` `component`.
  Only an entered use by counts for them (components have no shelf life).
- **Layout.** At 360 x 720 and from 720 px; no horizontal scroll, targets at
  least 44 px. The navigation has four entries, each label on one line at 320 px
  also in a wide font ([design](design.md#layout-and-breakpoints)).
- **Offline.** The catalogue is precached; ticking, the list and the detail
  work offline. **Test:** `e2e/stock.mjs` (also 320 and 1000 px, remaining
  days at fixed dates, a field of another app surviving an edit).

# Handing what a dish lacks to the shopping list

Built on 2026-11-24 in two steps ([roadmap](roadmap.md), goal 11): the
engine's reading of a dish, the lines as the list will hold them and
the write into the list; then the offer on the page of a **shipped dish
or frame** in the web app; since 2026-12-23 (issue 226) also without a
stock and for own dishes. Culina keeps no shopping list of its own
(`AGENTS.md`). The native Linux app has no screen for it
([native app](native-linux.md)).

## The offer on a dish's page

- **Where and when.** Right under the ingredients of every dish, shipped
  (a frame with the filling the cook chose) or own, at the portions
  shown, one quiet line and a button: "The stock lacks 6 ingredients for
  this." / "Put on the shopping list" ("Laut Vorrat sind dafür noch 6
  Zutaten nötig." / "Auf die Einkaufsliste"; 1: "The stock lacks 1
  ingredient for this.", "Laut Vorrat ist dafür noch 1 Zutat nötig.").
  It counts the catalogue ingredients that lack (`lackingItems`, the same
  reading `lackingLines` writes from), and follows a change of portions or
  filling at once. **Nothing at all** when nothing lacks, when the
  shared database cannot be opened, and before the catalogue is loaded.
  The names the catalogue lacks (frikandelle's kidney suet) are not
  counted: no stock can hold them, so they would lack on every visit.
- **With nothing in stock** (issue 226; no item there and no staple that
  is out) the offer stands too, so that the way to the list asks for no
  setting up. The line says what the dish needs, not what a stock lacks:
  "This needs 16 ingredients." ("Dafür braucht es 16 Zutaten."). The
  confirmation has two groups: "Untick what you have." ("Nimm den Haken
  weg, wo du etwas schon hast.") over the lines, ticked, and "Usually in
  the kitchen: tick what you need" ("Meist schon in der Küche: hake an,
  was du brauchst") over what most kitchens have, unticked. That is the list
  "Your staples" starts from and the plain oils a dish may name instead
  (canola, vegetable: `USUAL_IN_KITCHEN`), read by the finder with those
  things as the only stock and without siblings or substitutes
  (`usualIds`): the staple "Flour" stands for a dish's plain flour, but
  butter does not stand for its lard. An optional line is not asked for,
  as with a stock. Nothing is written to the stock. One item in stock is
  a stock: the offer then says what lacks, as above.
- **What this page put on the list counts.** After a hand-over the line
  says "The stock lacks 6 ingredients for this; 4 of them on the
  shopping list as needed now." ("…, 4 davon wie jetzt gebraucht auf
  der Einkaufsliste."), and when all of them are there "The 6 ingredients the stock lacks for this are on
  the shopping list." ("Die 6 Zutaten, die laut Vorrat dafür nötig
  sind, stehen auf der Einkaufsliste.") **without a button**. Only what
  this page handed over (or found there, `already`) and what the list
  holds **with the amount needed now** counts (`src/shared-list/handed.ts`):
  at other portions or with another filling a line handed at another
  amount is not counted, the button stays and the confirmation ticks
  that line again, so the hand-over says what differs. Where it then
  says that the list kept another amount (issue 246), the line counts
  by the amount on the list, not by the one asked: it is not counted,
  the button stays, and the confirmation leaves it unticked for this
  amount, since it would only say "already" once more; the cook can
  still tick it (it was removed in Emptio since). Back at the portions
  the list was written for it counts again. The list holds a line at the
  amount needed when it holds **this dish's** amount
  (issue 295): of an entry other dishes or a person share ("200 g +
  300 g") the part this dish put there counts, which the list keeps in
  the dish's origin, as long as it still stands in the entry's amount;
  after an edit in Emptio the whole amount counts, and the same for a
  shared entry written before 2026-12-24, whose parts nobody can tell
  apart. The same amount in the other language ("3 Stück", "3 pcs"; "7,5
  g", "7.5 g") is the same (`src/shared-list/amount-text.ts`); nothing
  is converted. The message after the hand-over follows the same rule.
  After Undo, what it took off, put back as before this dish,
  found removed or found ticked as bought in the shopping list no longer
  counts; an entry edited there since is still on the list and counts; the list itself is not read on a draw (that would be one
  database read on every draw of every dish page, for a line that the
  hand-over's own `already` answers when it is made). On a later visit
  the page offers again, and a second hand-over says "already". An
  entry ticked or removed in Emptio while the page is open is not seen
  by the line.
- **Own dishes** (issue 226) are asked for at the portions shown and with
  the fillings swapped for now (`ownDishLines`,
  `src/shared-list/own-dish.ts`): the ingredients of every component the
  dish makes, by the runs its page shows (`dishRuns`), and its own
  ingredients. Grams are the page's; pieces stay pieces ("3 pcs" where
  the page says 150 g of egg), since a shop sells eggs; a line that
  cannot be weighed goes as written. A component of which a batch is in
  stock is not bought for, as the page does not cook it. The dish's key
  is `own:<family>`, so a later version is the same dish, with
  `#<slot>=<component>` for each filling swapped.
- **The confirmation** opens in place under the offer (an inline
  section, as Swap and the closed sections of the dish page open; the
  app has no dialog): "For the shopping list", one checkbox per line
  with the amount as it will be written, ticked unless the list has
  answered this page for it at this amount already; under "Not in the catalogue, no amount" the free
  names, unticked; "Goes on the shopping list of the space “Home”."
  ("Kommt auf die Einkaufsliste des Raums „Home“.") when the household
  has more than one space; "The shopping list could not be synced
  lately. What you put on it stays on this device until it can." when
  the list's last cycle failed (`listStatus()`, the smallest honest
  form: the cook is told before writing, the write itself is local and
  works); one button "Put 6 on the list" ("6 auf die Liste setzen",
  disabled with nothing ticked) and "Cancel". The focus goes to the
  first line; Escape and Cancel close it and give the focus back to the
  offer, whose button says `aria-expanded`. The cook's ticks are kept
  while the screen is shown; a line handed over is unticked again.
- **The message** after the write stands under the offer as the page's
  status line (`role="status"`, focused; after a tap without a ring, as
  the screen heading): "Put 6 on the shopping list."; with a line added
  to an entry that was already there (rule 5, another dish's or a typed
  one): "Put 6 on the shopping list, 1 of them added to an entry
  already there." ("6 auf die Einkaufsliste gesetzt, 1 davon zu einem
  schon vorhandenen Eintrag hinzugefügt."); "Put 1 on the shopping list.
  5 were on it already." ("… 5 standen schon darauf."); "All 6 were on
  the shopping list already." / "Salt: on the shopping list already."
  ("Salz: schon auf der Einkaufsliste.", no verb that has to agree with
  a plural name). Where lines on the list have another amount than the
  dish asks now (other portions, or the household's own edit), one
  sentence is added, "For 2 of them the list has a different amount
  from what the dish needs now; the list was not changed." ("Bei 2 davon hat die
  Liste eine andere Menge, als das Gericht jetzt braucht; die Liste
  blieb unverändert."), and the lines follow **outside the status line**
  in a plain list ("Breadcrumbs: on the list 28 g, needed now 85 g",
  "Semmelbrösel: auf der Liste 28 g, jetzt gebraucht 85 g"; for a shared
  entry with this dish's part: "Flour: on the list 200 g + 300 g, 300 g
  of it for this dish, needed now 450 g", "… davon 300 g für dieses
  Gericht, …"), so a screen
  reader announces one sentence, not sixteen. Beside it **Undo** (while
  something this page wrote can be taken back) and **Open the shopping
  list**, a link to `../emptio/` in a new tab, so the recipe and its
  Undo stay (the Household links open in the same tab: an owner
  question). It is not the app's toast: the toast goes after 8 seconds
  and on every screen change and has one action, while the cook may look
  at the list in Emptio first and then take the hand-over back. The
  message, its Undo and the ticks live for **one screen shown**: a
  redraw keeps them, another screen (a link, Back, another dish) and a
  **reload** lose them, as the toast's Undo is lost. A refused write
  says "The shopping list could not be written. Nothing was put on it."
  ("… Es wurde nichts auf die Liste gesetzt.") and nothing is on the
  list.
- **Several hand-overs on one page.** A hand-over that wrote nothing
  (all `already`) leaves the Undo of the ones before. Undo takes back
  every hand-over of the page that wrote, the last first (so an entry
  two of them wrote goes back step by step), and says it once, each
  entry as it ends (the outcome of the oldest hand-over that wrote it):
  the burrito's salt, made by the shipped sauce and joined by the
  guacamole's, is "taken off", not "back as before".
- **Undo** says what is true of the list afterwards: "Taken off the
  list: Beef; Butter." (entries it had added), "Back as before:
  Salt." (an entry it had added this dish's amount to, which
  stays), "Left on the list, ticked or changed since: Cream.", "No
  longer on the list: Eggs." (removed in the shopping list since);
  "Nothing was taken back." first when it took nothing. German: "Von
  der Liste genommen: …", "Wieder wie vorher: …",
  "Auf der Liste gelassen, seither abgehakt oder geändert: …", "Nicht
  mehr auf der Liste: …", "Es wurde nichts zurückgenommen.". A refused
  Undo says "The shopping list could not be written. Nothing was taken
  back." and keeps the button.
- **The link to Emptio** is relative: on the one address (`/culina/`
  next to `/emptio/`, [deployment](../../../docs/deployment.md)) it opens
  the shopping list. In a development build, where Culina is served
  alone at the root (`npm run e2e`, `serve.mjs`), `../emptio/` is
  `/emptio/`, which is not there (404); the site build
  (`npm run e2e:site`) is where it works. In the installed app the link
  is outside Culina's scope and opens in the browser (or in the
  installed Shopping List where the system hands such links to it; not
  seen on a device).
- **The code is loaded when it is used.** The confirmation, the write
  and the list package's rules and usual items are a module of their
  own, `hand-over.js` (`src/screens/hand-over/confirm.ts`, a second
  entry of `build.mjs`), loaded when the cook first opens the
  confirmation and precached with the rest. `main.js` carries neither
  (`test/build.test.ts` › 'the hand-over to the shopping list is its own
  module …', and 'the classics … main.js carries none' would find the
  usual item "Noodles" otherwise: it guards that `main.js` holds no data
  of its own files). The module shares no state with `main.js`: it
  imports only pure code and gets the running space, the words and the
  dish's report as arguments. esbuild's code splitting was tried and
  not used: it moved half of `main.js` into a shared chunk, so the
  check on `main.js` would no longer see everything loaded at start.
- **A module that does not load, or of another build.** If
  `hand-over.js` cannot be fetched (offline without the app's cache, a
  failed request), a status line under the offer says "The shopping
  This could not be opened. Try again." ("Das ließ sich nicht öffnen.
  Bitte noch einmal versuchen.") and the button stays; the
  next tap tries again. Both files carry the id of the build they come
  from (a hash of every source file either is made of, `build.mjs`):
  the service worker activates an update at once (`skipWaiting`,
  `clients.claim`) and deletes the old cache, so a page still open with
  the old `main.js` can get the new `hand-over.js`; `main.js` refuses a
  module of another build and says "Cook’s Workbench was updated. Reload
  it to use the shopping list." ("Cook’s Workbench wurde aktualisiert.
  Lade die App neu, um die Einkaufsliste zu nutzen.").

Tests: `test/hand-over-words.test.ts` (the offer for 0, 1 and n and
with some or all listed, the message with joined, already and
differing lines, Undo's four kinds, English and German; the `already`
filter of Undo's names), `test/hand-over.test.ts` › 'an entry removed
in Emptio in between …', `packages/engine/test/handover-lacking.test.ts`
› 'lackingItems …' (the count is the lines written),
`test/build.test.ts` (the module of its own; the same build id in both
files), `e2e/hand-over.mjs` (English at 360 px, German at 1280 px, the
real shipped files and four eggs in stock: the dish reached from the Cook list, by its address and by Back,
each opened with one click; the offer under the ingredients, portions
4 → 8 → 4 and the burrito's sauce, focus and Escape, one line unticked
and a free name ticked by hand, the message and its focus without a
ring, the list read from the database, the offer counting what was put
on, a hand-over that writes nothing keeping Undo, one Undo for two, a
refused write, other portions with the differing amount listed apart,
not counted and not ticked again;
in English the module that does not load and one of another build), and
the site e2e (`scripts/site-e2e.mjs`: Emptio shows the entries with
their amounts and the dish; Undo leaves the entry ticked there). Without
a stock and for an own dish: `e2e/hand-over-fresh.mjs` (360 x 720,
English and German: both groups, the list read from the database, Undo,
the stock still empty, an own dish's grams on its page, the burrito
handed over again at other portions after a reload,
and the burrito and the white sauce on one entry of salt, each again in
the other language), `test/hand-over-handed.test.ts` (which lines count
as needed now), `test/hand-over-amount-text.test.ts` (one amount in two
languages),
`test/hand-over-lines.test.ts` › 'usualIds …', `test/hand-over-own.test.ts`
(portions, a swap, a batch in stock, the grams of the page). Not
proved: a screen reader, a real phone, two spaces and a failed list
sync on the screen (both drawn from values the unit tests of the write
pin, not seen in a browser), the installed app's link, a refused write
by a full disk (the check makes IndexedDB's `put` throw), a real
service worker update while a page is open (the check serves the
module with its id changed).

## Below the screen

- **What lacks** (engine, `lackingLines`, from the finder's report of one
  dish: `classicReport` for a shipped dish, `dishReport` for an own one).
  A line lacks when it is `missing` or `short`. A line that is there by
  a substitute or a sibling, through a group or a whole, and an optional
  line do not; water is the kitchen's and always reports `have`. A frame
  is read with the filling the cook chose (the caller passes the dish as
  chosen, `asChosen`); the portions are a parameter. A component of an
  own dish that cannot be made gives the lines it lacks.
- **Each line** (`classicListLines`, `src/shared-list/lines.ts`, for a
  shipped dish) becomes an input of the shared list package: the name in
  the cook's language (the catalogue's kitchen name first, as on the
  dish's page), Culina's catalogue id, the amount as the dish's page
  writes it (`listAmountText`): grams as on the page ("150 g", "7,5 g"),
  a spoon or cup where the source wrote one, to the quarter ("2¾ tsp",
  "1¼ EL"), other millilitres as on the page ("20 ml"), and pieces
  rounded **up** to whole ones ("2.5" onions become "3 pcs"), never a
  base-unit figure. For `missing` the need, for `short` the need less
  what is there; none when the source gives none (frikandelle's beef).
  One ingredient in two lines in one unit is added up first ("Salt: 3
  tsp" for the burrito with guacamole), and what is there is taken off
  that sum once: butter 50 g and 80 g with 20 g in stock ask for 110 g
  (issue 331). A line the stock covers by itself counts in that sum once
  another line of the food is short of the same stock, also inside a
  component that is made: butter 10 g and 80 g with 20 g in stock ask for
  70 g (issue 334). A stock item that two foods of the dish could use is
  taken off one of them, first the food it is itself: butter 50 g and salted
  butter 80 g with 20 g of salted butter in stock ask for 50 g and 60 g
  (issue 336). Two lines that each fit but not together (50 g and
  80 g with 100 g in stock) are not asked for, and lines in different
  units are each asked less the whole stock
  ([rule](engine-rules.md#what-the-stock-allows)). The rows of "Cooking
  now" name the same need and stock ("20 g in stock, 90 g needed"); only a
  component that cannot be made is named there itself, without its lines.
  A spoon-sized amount
  of a staple (salt, flour for dusting) is handed like any other line
  when it lacks, in the recipe's spoon; the confirmation lets the cook
  untick it. The
  priority is `soon` (Emptio's default), the origin
  `{ kind: 'recipe', app: 'culina', title: <dish in the cook's language>, dish: <key> }`
  with the key `shipped:<id>` (and `#<filling>` where one was chosen),
  and the category is rule 4 of the list package with the usual item of
  the name as the catalogue's category; the household's own words, which
  it gives in Emptio, go before it (`withWords`, from the collection
  `list-categories`, which Culina keeps in step and only reads).
- **Free names**: lines the catalogue lacks (a classic's `wanted` names,
  frikandelle's "Nierenfett" and "Wacholderbeeren") come back apart and
  are not put on the list by themselves; `freeListLines` makes list input
  of those the cook ticks (no id, no amount, the dish's origin), which
  `handOver` takes like any other line.
- **The write** (`handOver`, `src/shared-list/hand-over.ts`): one atomic
  change of the collection `list` of the space Culina uses: all lines or
  none. **That is not always the space Emptio shows**: each app keeps its
  own choice of space (`culina.space`, `emptio.space`), and without a
  choice each picks by its own records; with two spaces the entries can
  land in a list Emptio is not showing. The result names the space
  written to (`space: { id, name }`) for the screen to say; Culina does
  not read Emptio's choice. Each line goes through the list package's
  `planAdds` (rule 5: an open entry of the same thing is raised, not
  doubled). Per line the result says `added`, `joined` (an entry that was
  there), `already` (an open entry of the same thing already names this
  dish, by its key, or by its title for an entry without a key; with the
  amount on the list, the amount asked now and the one this dish put
  there, so the screen can say when they differ) or `empty` (no name; nothing written). A failed write
  writes nothing and says `unavailable`.
- **Undo** (`undoHandOver`) works from the stored values: a record that
  is still what the hand-over wrote goes back (a new entry is removed
  with a removal marker, a joined one gets its value before); one that
  was ticked, edited or removed in Emptio since is left. It goes to the
  space of the hand-over. A tick on another device that has not arrived
  yet is not seen: the later stamp wins.
- **Sync**: Culina's loops keep `list` in step with `stock`, so the
  entries leave the device without Emptio open. The stock's status
  speaks of the collection `stock` alone (`status()`): a list never
  synced yet, or a list file that cannot be read, does not show on the
  stock screen; the list's own status is `listStatus()`, which the
  confirmation reads (a failed cycle is said there).

The orderings (a sync cycle, Emptio in another tab, Undo after a tick,
a failing store, twice, two tabs, two spaces) are in the list package's
[list orderings across apps](../../../packages/list/docs/orderings.md); the two open
weaknesses of rule 5 that a hand-over meets (an equal amount dropped on
join, a typed name without an id) in its [rules](../../../packages/list/docs/rules.md#open-weaknesses).
Tests: `packages/engine/test/handover-lacking.test.ts`,
`packages/app/test/hand-over.test.ts`,
`packages/app/test/hand-over-lines.test.ts` (the burrito with the
shipped and the chosen filling, frikandelle for 2, minestrone for 3,
the fine potato soup in German, exact strings in English and German).

**Routes that do not exist.** The native Linux apps keep their spaces
in a file store of their own, not in the browser's database `domus`.
Native Culina and web Emptio on one machine, or web Culina and native
Emptio, do not meet without a storage: the entries reach the other only
through a shared space's storage. Native Culina writes the list of its
own store the same way (it uses the same space code) but has no screen
for it either.

# Cook

"I stand in the kitchen and do not know what to cook"
([decision](decisions/recipe-book.md), issue 22; rules:
[engine rules](engine-rules.md#what-the-stock-allows)). Since 2026-11-22
Cook is **one screen** ([decision](decisions/cook-screen.md), issue 44):
the navigation entry "Cook" (German "Kochen", the first of three) leads to
`#/cook`, the [one list](#one-filter-over-every-dish) of every dish, own and
shipped, under the one filter, with:

- **Only with what I have** (German "Nur mit dem, was da ist"), a tick:
  only the dishes whose every required line the stock covers today, as the
  finder judges them, own dishes with `makeable` and shipped ones with
  `classicsMakeable`, both at threshold 0 (`readyNowKeys` in
  `src/dishes/ready-now.ts`, the same question the random pick asks). It only
  drops rows; the dish filter and the search apply as well. With nothing
  ticked, the list gives way to "Nothing is ticked yet …" and the link "Tick
  what is in stock".
- **Order: Use up first** (German "Zuerst verbrauchen"), the other choice
  of the select beside "By name": the dishes that use a stock item with a
  use-by date come first, in the engine's one ranking (`rankCandidates`: the
  nearest use-by first, then roles covered, name), the rest follow by name.
  The finder is asked at its wide threshold, so a dish that lacks something
  is placed too (`useUpMarks` in `src/cook/one-list.ts`, asked by
  `src/dishes/use-up-order.ts`). The row then also says which item sets its
  place, "uses the Leek with 1 day left" (or "past use by", "use by today"),
  and for a dish that lacks foods how many, "lacks 2" (German "noch 2
  nötig"), since such a dish can stand above complete ones. With no dated
  item a quiet line says so; when the finder cannot read the notebook (a
  broken ingredient tree) the order places nothing and no such line is
  shown, because nothing is known about the dates.
- **Groups** (since 2026-11-24; the pitfall "one long list without
  groups" in [design](design.md#pitfalls-of-an-interface-built-by-agents)).
  In the order by name the list stands in groups, each under a heading of
  level 2 (below the screen's h1) that names the group and how many dishes
  it holds, "Main course · 37 dishes" (German "Hauptgericht · 37
  Gerichte"): first **Put together** (German "Zusammengestellt"), the
  frames, the app's own compositions (tacos, ramen, pizza), whatever their
  course; then the other dishes by course in this order: main course, soup,
  starter, side dish, sauce, breakfast, snack, dessert, baking; then **No
  course given** (German "Ohne Gang") for own dishes that state none. The
  order of the courses is a judgement of the agent (what a cook looks for
  first is a main course, then what goes with it or before it, then the
  rest of the day and the sweet things), not tested with a cook. Own and
  shipped dishes share a group, by name within it; the origin stays on the
  row as before. A frame kept in the notebook stands under **Put
  together** beside the shipped one, as an own dish (since 2026-11-24;
  until then it stood in its course, a defect found by a review): the copy
  stores no mark, so its entry reads it from the shipped dish its
  `x-origin` names, with that frame's parts for "Dishes like this"; a
  frame kept before the change comes right without a migration. A copy
  whose shipped frame is not there (the content not loaded, or a frame no
  longer shipped) stands in its course. A kept dish that is no frame
  stands in its course. **Through an edit:** the dish and component
  editors keep the record's vendor fields (`x-…`), which they do not
  edit, so a version saved in the editor keeps `x-origin` (until
  2026-11-24 it was dropped, and an edited kept frame moved back to its
  course; found by a review). A family edited before keeps its origin in
  the version that was kept, and the lists read it from there
  (`withKeptOrigin`); nothing stored is rewritten. Every version of a kept
  frame stays a frame, whatever the cook changed in it: the mark says
  where the dish came from, not what is in it now. A variation (a new
  family, "Make a variation") copies the record with its origin and so
  stands among the frames too, under its new name; whether it should is
  a question for the owner. **A kept copy has its shipped dish's
  characters** (since 2026-11-24, [dish
  characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24)):
  under the filter "Cheesy" the kept pizza stands beside the shipped one;
  before, the filter kept one and dropped the other (`e2e/cook-groups.mjs`).
  An empty group is not shown. In a course's group the row's
  quiet line drops the course, which the heading says; in the frames group
  it keeps it. On the shipped content: 13 frames (12 main courses and a
  soup), 38 main courses, 13 soups, 2 starters, 41 side dishes, 1
  breakfast, 9 desserts, 3 baking, 120 rows (42 and 121 before 2026-12-02). **What was decided and why:** the filter, the search and "Only with
  what I have" only drop rows, and the groups are drawn from what is left;
  when one group is left (a course chosen that no frame has, such as dessert)
  the list is one list without a heading, since the heading would only
  repeat the filter and the count line; choosing "Main course" leaves two
  groups, the frames and the main courses, both with their heading. The
  order **Use up first** is one flat list in its own order: there the
  order is the answer (the nearest use-by first), and groups by course
  would break it apart. Each group is its own list, labelled by its
  heading; the flat list keeps the label "Dishes that fit". The way back
  from a dish leads to Cook in the same groups under the same filter, at
  the place in the list where the dish was opened (since 2026-11-24; see
  "The way back from a dish" and [Navigation](#navigation)). Pure part: `groupRows` in
  `src/browse/groups.ts`; the headings in `src/screens/dish-list.ts`.
  **Test:** `test/browse-groups.test.ts` (entries written by hand: the
  order of the groups, a frame in the frames group, own and shipped in one
  group, the order by name within a group, one group left gives no groups,
  the course filter leaving two groups (and, the control, one), the quiet
  line in a group, every course of the engine placed once; and the shipped
  content: 120 entries, 13 frames first, the main courses next, the
  courses in order), `e2e/cook-groups.mjs` (the real content and an empty
  notebook at 360 x 720, English and German: the headings in order with
  their counts and as headings of level 2, each list labelled by its
  heading, 120 rows; "Main course" leaves two headings with 12 and 38 and
  the count line 50; "Soup" leaves two headings, the soup frame among the
  frames ("1 dish") and 13 soups; "Dessert" leaves 9 rows and no heading
  (the control; it was "Soup" until the soup frame came on 2026-11-24);
  "Use up first" is one flat list of 120; the way back; no horizontal
  scroll, 44 px targets; a kept frame: the tacos kept in the notebook
  stand under "Put together · 14 dishes" beside the shipped tacos after a
  reload, and, the control, a kept gratin in "Side dish"; the kept tacos
  opened, edited and saved unchanged, still under "Put together"),
  `test/kept-frame.test.ts` (the real files and catalogue, a fake
  IndexedDB: the kept tacos' entry is a frame with the shipped tacos'
  parts and stands among the frames; the control, a kept gratin in its
  course; a copy read before the content loaded is a frame once it has;
  an edit in the dish editor keeps the origin and the frame; a version
  saved without it, as the editor did before, is still a frame by its
  family; the component editor keeps a component's origin),
  `e2e/dish-browse.mjs` (the fixture: two groups,
  the pan dish's quiet line without its course). Not proved: a screen
  reader reading the headings, a real phone, an own dish without a course
  in a browser (only in the unit test), that the order of the courses is
  the one a cook wants. The native Linux app's Cook list has the same
  groups since 2026-11-24, from the same `groupRows`, one preferences
  group each ([native app](native-linux.md#cooks-list)).
- **Order: Not cooked for long** (German "Lange nicht gekocht", since
  2026-11-24), the third choice of the select: the own dishes with a kept
  [day of cooking](#the-date-a-dish-was-cooked) come first, the earliest day
  first, the same day by name; the rest follow by name. One flat list like
  "Use up first", since the order is the answer; the filter, the search and
  "Only with what I have" only drop rows, so "From: mine" leaves the own
  dishes alone in that order. **Where never-cooked dishes stand: after the
  dated ones, by name, with the shipped dishes.** Why: no day says nothing
  about how long ago a dish was cooked (every dish has none on the day this
  ships, and a shipped dish has none at all); placing them first would bury
  the dishes the cook did cook under every dish never cooked. Why an order
  and no filter chip: Cook already has the order select and a flat order
  for "Use up first"; an order hides nothing and needs no new control. No
  count, no mark and no nudge: the row says "cooked 3 Nov 2026" in every
  order, and nothing says how long ago. **With no dish marked as cooked**
  (the state on the day this ships) the order is the list by name, flat,
  and one quiet line above it says so: "None of your dishes is marked as
  cooked yet, so the list is by name." (German "Noch keines deiner Gerichte
  ist als gekocht vermerkt, die Liste steht nach Name."); it goes with the
  first day kept. Pure part: `byNotCookedForLong`
  (engine, `src/cooked/cooked.ts`), `dishListView` with `cooked` and
  `notCookedFirst` (`src/browse/list-view.ts`), the keys from
  `cookedDaysByKey` (`src/dishes/cooked-days.ts`). **Test:**
  `packages/engine/vectors/cooked/order-not-cooked-for-long.json`,
  `test/cook-not-cooked.test.ts` (the order, by name as the control,
  "From: mine", no day at all, the row's day, the kept choice),
  `e2e/dish-cooked.mjs` (two kept dishes, the earlier first, one flat list,
  the shipped dishes after, kept after a reload, by name in groups as the
  control). Not proved: a notebook with many dated dishes in a browser. The
  native Linux app has no own dishes and does not offer the order; a kept
  `not-cooked` is read there as by name ([native app](native-linux.md)).
- Both are kept on the device under `culina.cookList` (`{ have, order }`,
  `src/prefs.ts`; anything unreadable falls back field by field; an older
  build reads the order `not-cooked` as by name).
- **The stock** is one tap away: "Stock" (German "Vorrat") beside
  the title opens `#/stock`, its own screen under Cook, with "Back to Cook".
- **Start from one ingredient**, a closed section here until 2026-12-23, went
  into [What I have](#what-i-have) (issue 228), which leads on to "What uses
  <ingredient>" (`#/cook/<id>/with`, below).
- **The old addresses** keep working, without a new history entry:
  `#/start` is no route any more and opens the default route, Cook;
  `#/cook/use-up` keeps the order "Use up first" and is replaced by `#/cook`
  (`cookRedirect`, `src/screens/cook/redirect.ts`); `#/classics[/<country>]`
  lands on Cook with its filter ([above](#one-filter-over-every-dish)).

Every address of Cook marks Cook in the navigation: `#/cook`,
`#/cook/<id>/with`, `#/stock`, `#/stock/add`, `#/stock/<id>/edit`. A dish
opens the dish screen, which belongs to the Notebook (own or shipped). Texts:
`src/strings-cook.ts`. **Test:** `test/cook-list.test.ts` (the redirects,
the kept choices, the switch and the order on invented entries and on the
fixture notebook), `e2e/cook.mjs`, `e2e/classics-finder.mjs` (the switch
and the order with own and shipped dishes against the engine),
`e2e/navigation.mjs`, `test/cook-finder.test.ts`, `test/router-cook.test.ts`.
What they do not prove: a real device's clock and storage, the switch and
the order with the real 48 shipped dishes compared with the engine (only
seen in a screenshot).

**What went** (the owner's decision): the start screen with its list of
tools, the finder's screen "What can I cook" with its three views, and the
view "Use up first" as a list of stock items. What is said below of the
finder's list, its two choices and its empty states now holds for "What
uses <ingredient>" only.

- **One adapter.** `src/cook/input.ts` builds the engine's input from the
  notebook cache: the ingredient tree (a `parentId` that names no
  ingredient is left out), every version of components and dishes, the seed
  templates, the stock as stored, the facts for conversion, the parts of
  whole foods and today. No
  arithmetic in the app: every number and status comes from `makeable`.
  Today is the shell's injected clock (`?e2e-now=` in tests), read in
  `src/cook/source.ts` only, and shown on the screen as "As of 18 Nov 2026".
- **The finder's list** (until 2026-11-22 "What can I cook", now the list
  of "What uses <ingredient>"). Own dishes and the shipped dishes are
  one list, whatever their origin (owner's goal of 2026-11-21). The engine
  judges both: own components, dishes and ratio templates with `makeable`,
  each shipped dish derived (`deriveClassic`, 2 portions) with
  `classicsMakeable` ([engine rules](engine-rules.md#the-shipped-classics-in-the-finder)).
  **The order is a rule:** both finders rank by the same contract (urgency,
  then roles covered, then name, id and kind as plain string comparison), a
  total order, so the app merges them by ranking the union again with the
  engine's `rankCandidates` ([ranking contract](engine-rules.md#what-the-stock-allows));
  the filters only drop entries (`src/cook/one-list.ts`). **Two groups:**
  "Dishes" (own and shipped) first, then "Components and ratios" (own
  components and ratio cards, in the same ranking), because a component or a
  ratio card is not a dish: it has no course, cuisine or character, so the
  second group is shown only while the dish filter chooses nothing or only
  "My dishes"; otherwise a quiet line says it is left out. Each entry is one
  link (an own dish, a component, a ratio card, or `#/classic/<id>` for a
  shipped dish) and shows: a quiet line with the origin word ("mine",
  "shipped"; only where both origins are in the group) and the country of a
  shipped dish, or the kind ("component", "ratio") in the second group;
  "complete" or "lacks N" as text ("Complete only" is not a rule); the reason
  line, "uses the Leek with 1 day left; covers aromatic, sauce" (the engine's
  urgency item and days, or "nothing it uses has a use-by date", then the
  roles covered, or "no roles recorded"); "Lacks: Thyme, Cream (100 g there,
  200 g needed)" for both origins, a food once however many lines use it, as "lacks N" counts it; the substitutes, "with Salted butter in
  place of Unsalted butter" (a sibling, or a shipped substitute effect, for
  own and shipped dishes alike), and where a group or a whole in stock covers a
  line by the engine's group or part rule, "Egg in stock counts for Egg,
  whole" or "Egg, yolk from the Egg, whole in stock", so a broad tick is named
  and not hidden; items that are there with no known amount,
  "Cream is in stock; how much is not known."; for an own dish the open roles
  the stock can fill, "You could add a crunch: Walnut", only where the stock
  has an ingredient or component with that role (the same offer is shown on
  the dish screen beside "Open: add a crunch"); for a shipped dish a line the
  catalogue has no ingredient for yet is not counted and is named apart,
  "Not in the catalogue yet, so not counted: Bouquet garni" (a `wanted` line,
  such as "Cheese (cacio)", is not matched to any stock, even to cheese in
  stock: the catalogue has no food for it). Water is never asked for: a shipped
  dish names it as `wanted` and is not asked, a ratio card's role water and an
  own line whose ingredient has the role water are the kitchen's (engine
  rule). For both origins the ingredient tree is the notebook's completed by
  the shipped catalogue (the notebook wins on an id; since 2026-11-21 also for
  the own candidates, so that a group ticked in the stock has its members and
  the engine's group rule can see them), loaded on the first draw and drawn
  again when it is there; the names of shipped dishes are in the content
  language. The parts of whole foods come from `data/ingredient-parts.json`
  (one entry: a whole egg has a yolk and a white; each entry a judgement with
  its `basis`), read in `src/cook/parts.ts`. A ratio card is named as on the
  Ratios screen ("Nudelteig", not "Pasta dough"); a role word in a sentence is
  lower case in English and keeps its capital in German ("deckt Fett, Mehl
  ab", `roleInSentence`); the heading of "What uses" names the ingredient in
  the app's language ("Was Hühnerei verwendet"). Wording is neutral: "lacks",
  "could add", never an alarm word or colour. **Test:**
  `test/cook-one-list.test.ts`, `test/cook-finder.test.ts`,
  `test/cook-rows-words.test.ts`, `test/finder-everyday-stock.test.ts` (the
  real catalogue and the 48 real classics), `e2e/cook.mjs`,
  `e2e/classics-finder.mjs`, `e2e/everyday-stock.mjs` (German, the real
  content, the stock route).
- **The one filter on top** (until 2026-11-22; "What uses <ingredient>"
  shows only the finder's own two choices), the same as on the Dishes list
  ([one filter over every dish](#one-filter-over-every-dish)): "From" (mine,
  shipped), "What it is like" (character), course, cuisine, "Without meat and
  fish", "Only with every amount given", read on the `DishEntry` of each
  dish (`entryOfDish`, `entryOfClassic`) and kept under `culina.dishes`: a
  choice made on the finder is the Dishes list's and the other way round. A
  select offers only values some dish has. When the controls are drawn again
  after a change, the control that had focus keeps it. Below it the finder's
  own two choices, kept in `culina.cook` (no storage means the defaults):
  "Show" is the engine's threshold, complete only or lacking at most 1, 2 or
  3 (default 1); "Covers the role" keeps entries whose covered roles include
  the chosen one. Both apply to own and shipped entries alike.
- **The old country and meat choices.** An older version kept "Country"
  and "Meat and fish" for the classics in `culina.cook`. They are ignored,
  as the native Linux app ignores them: they are not carried into the dish
  filter, because they only ever narrowed the classics section and carried
  over they would hide own dishes on the Dishes list and in the random pick
  too, behind the user's back. Role and threshold in the same entry are still
  read; the two old fields fall away the next time the finder writes its
  choices. An unreadable entry is the default, never an error. **Test:**
  `test/cook-old-entry.test.ts`, `e2e/cook.mjs`.
- **What uses one ingredient** (`#/cook/<ingredientId>/with`, heading
  "What uses Leek"): reached from [What I have](#what-i-have) with that one
  ingredient of the notebook ticked ("What of mine uses Leek"), and back
  there by the arrow. The list keeps the engine's order and
  only own components and dishes that use the ingredient or one it can
  stand in for (`usesIngredient`); "Show everything" leaves it. No shipped
  dish is listed here: the engine has no "uses" question for them yet. The
  dish filter does not narrow this view and its controls are not shown here:
  the user came from one ingredient and asked what uses it, so a course or a
  character chosen on another screen must not hide the answer (the finder's
  own "Show" and "Covers the role" still apply and are shown). **Test:**
  `e2e/cook.mjs` (a course kept elsewhere, "What uses Leek" unchanged).
- **Use up first, the view** (until 2026-11-22; now the order of Cook's
  list, above). The stock items that have a use-by date, nearest first
  (the engine's `useUpFirst`), each with days left in words and links to
  what uses it among the entries of What can I cook under the same choices:
  the same "lacking at most" and role, and the same dish filter, so own and
  shipped dishes count, and components and ratio cards while no dish filter
  is chosen (in the one ranking, by the engine's `usedItems`). A line says
  when a filter applies; an item nothing in the list uses says so. Tapping the item opens it
  in the stock screen (`#/stock/<id>/edit`).
- **Empty states**, each with the way forward: nothing ticked yet (link
  "Tick what you have"); nothing in the notebook yet, when the notebook has
  no component or dish and the engine finds nothing of one's own (links to
  add a component and to import; said below the list when shipped dishes
  are listed, in place of it when none is); nothing matches, with the three
  nearest under the same choices, own or shipped, and what each lacks (both
  engines at a wide threshold, fewest lacking first, the one ranking within
  the same number); with nothing near at all, only "Nothing matches these
  choices.". (Until 2026-11-22 the empty state also named the dish filter's
  choices and offered "Show all"; the dish filter does not narrow "What uses
  <ingredient>".) **Test:** `e2e/cook.mjs`.
- **Catalogue ingredients only.** The generated catalogue carries no roles;
  the [role table](data-model.md#roles) adds a few when the catalogue is
  read, so a ratio card is makeable from stock of catalogue foods. With no
  recipe of one's own and no ratio card that fits the screen shows "Your
  notebook has no components or dishes yet." with its links (shipped dishes
  that fit are listed regardless).
- **Layout.** At 360 x 720 and from 720 px; no horizontal scroll, targets at
  least 44 px, nothing focused on open. **Offline:** the finder reads the
  local notebook. No "add to list": shopping lists are the planned sister
  app's.

## Choosing: the walk, the main idea, the cravings (2026-12-20)

Package 3 of [useful first](decisions/useful-first.md); it replaces the
three-row draw described under "Today's ideas" below (its reasons stay).

- **What can be an idea** (`src/dishes/idea-dishes.ts`, since 2026-12-23, issue
  229): a main course, a soup that is a meal, and an own dish that states no
  course. Side dishes, sauces, starters, breakfast, snacks, desserts and
  baking are none, a favourite neither, unless a chip or the filter of Dishes
  asks for the course: **Soup** brings the light soups (miso soup, milk soups)
  after the others, **Sweet** desserts and baking. A single part with a course
  of its own (burger patties, broth, pizza dough) is never one. Which soups are
  light, which recipes are single parts and which dishes are well known are
  three short lists by id, a judgement of the project; a kept copy counts as
  its dish, a [variation](#my-variation) as a dish of its own. **A filter no
  meal passes** (a cuisine or a character only side dishes have) gives the
  dishes it keeps, so that the section and its chips never go because of it.
- **One walk over these dishes** (`src/dishes/walk.ts`, pure; `walkIdeas`). Every
  one is in one order. The reasons take turns: proven, new but close, in
  season, well known, quick; then never-cooked dishes ("Not cooked yet"), then
  dishes cooked before ("Cooked last week") and light soups. **Without history** the first
  three are so one in season, one well-known dish and one under 30 minutes.
  Inside a reason the order is seeded by the day and a cycle counter, and
  spread over the cuisines (round robin). "Not for me" dishes are never in it;
  the filter ("Without meat and fish", others from Dishes) narrows it; a
  shipped dish and its copy are one. The walk wraps into the next cycle (new
  seed) only after every dish was shown; a page that crosses the wrap skips a
  dish it already shows, so two or three dishes never stand twice on one screen.
- **The first idea of the day is a main course** where one is left that was not
  cooked lately (a soup in season comes second), unless a chip or the filter
  asks for a course.
- **From Monday to Friday the long dishes** (over 60 minutes) come after all
  others, so "Something else" does not bring one until every shorter dish was
  shown; at the weekend they stand among the others. The weekday is that of
  the app's clock (`isWeekday` of `today()`). An own dish has no time and is
  never held back; a copy kept from a shipped dish has that dish's time.
- **The three on the screen differ** (`src/dishes/spread.ts`): any three in a row
  share no food in season and are not twice the same course of the same
  cuisine, as long as another dish is left; a dish cooked before does not come
  forward for it (across the wrap this is not looked at).
- **Today** shows the chips, the **main idea** (large card: name, course,
  cuisine and time, one reason line, "Cook this" opening the dish, "Something
  else" stepping one place on at once) and the next two as rows; "Other ideas"
  steps three. With one idea alone neither button is there. The time is in minutes ("over 60 min"), the reason stands once:
  the word above the name ("In season", "Proven") is gone since 2026-12-23. The
  place is kept until the page closes, reset on a chip change.
- **Craving chips** (`src/dishes/cravings.ts`, a judgement of the project over
  the time band, the dish characters and courses): Quick (time band quick,
  [time of a dish](dish-times.md)), Cosy (creamy, rich, braised), Fresh
  (light, lemony, uncooked), Crisp (crisp, fried), Spicy, From the oven,
  Soup (course), Sweet (dessert, baking, sweet). A chip is offered only when
  some dish that can be an idea fits it. The chips are one row that scrolls sideways inside
  itself (the page does not; a focused chip scrolls into view), so the main
  idea stays whole above the bottom bar at 360 x 720. **No "Pasta & rice"**: the data has no pasta or rice
  character. Dish rows and the dish page say the time band, idea cards its minutes; the
  Dishes filter has "Quick". "Without meat" is the one kept
  filter setting, shown as a chip; a change redraws the ideas at once (and a
  change in another tab, `storage` event). Several chips combine (all must
  fit); when none does, one line says so and the nearest dishes (fit one,
  the most first) are the ideas, never an empty screen.
- **"I have … what can it become?"** stands right under the main idea (issue
  228; before, under all three ideas) and opens [What I have](#what-i-have). It
  is the one entry of its kind on Today: "Start from one ingredient" went into
  it, and "All dishes" and "Stock" follow the ideas as two quiet buttons.
  There, **"What it can become"** is the first block of the
  result ([below](#what-i-have), issue 38); until 2026-12-22 it was "This
  can become", a share of each dish's lines without the finder, replaced by it.
- **After "Good"**: the dish page shows "Last time: <note>" above the
  ingredients and one line "Next time, change one thing": for a frame, change
  a filling; for a dish with a swappable slot, swap one ingredient; else the
  closest dish by "Dishes like this" as a link; otherwise nothing
  (`src/dishes/next-time.ts`, `src/screens/dish-learn.ts`).
- Pinned by `test/cook-ideas.test.ts`, `test/idea-dishes.test.ts` (the shipped
  dishes without history, every fifth day of a year; Quick, Soup and Sweet),
  `test/next-time.test.ts`, `e2e/cook-ideas.mjs`, `e2e/cook-today.mjs`. Not
  proved: that every dish is reached on the real content (unit test only), a
  real clock, whether a cook would sort the three lists the same way, the verdict line refreshing without a redraw of
  the dish page.

## Today's ideas

The rules for the kinds of idea; which dishes can be one, their order and
the card are in [the walk](#choosing-the-walk-the-main-idea-the-cravings-2026-12-20)
above, which wins where the two differ.

Since 2026-12-02 (issue 23; [daily flow](decisions/daily-flow.md)). At the top
of Cook, under the title, the staples offer and above the search, a section
**"Ideas for today"** (German "Ideen für heute") shows up to three dishes,
own or shipped, frames included, with no input and no stock. Each has the
dish as a link to its page and one line of why. `src/screens/cook/ideas.ts` draws it; the rules are pure in
`src/dishes/ideas.ts` (`todaysIdeas`).

- **Proven**: a favourite, or a dish whose verdict is "Good" (the day it was
  cooked is kept: [verdict](#verdict-after-cooking)), last cooked at least
  28 days ago (`LONG_AGO_DAYS`); one of them by the seed. With none, an own
  dish last cooked at least 28 days ago. A dish with no kept day is never
  proven: nothing says how long ago it was cooked. Reason: "A favourite, last
  cooked 6 weeks ago", "It went well, last cooked 6 weeks ago", "One of your
  dishes, last cooked 3 months ago".
- **New, but close**: a dish with **no kept day** (a shipped dish counts as
  never cooked until it has one; a shipped dish and its copy in the notebook
  are one dish: either's day counts for both) that is like a dish the cook
  cooked or marked as a favourite, by the measure of
  [Dishes like this](#dishes-like-this) (`likeness`); the model with the best
  share names the reason: "New, like your Risotto: Creamy, Starchy". The measure
  is conservative: on the shipped content 29 of 121 dishes are like another
  at all. **Second source** (since 2026-12-22, issue 70): a frame with a
  [variation](#my-variation) whose verdict is "Good" is offered with one
  option of that variation changed for one not cooked yet: "“Sunday salad”
  went well. This time with: Fresh mint". The tap opens the frame with that
  filling chosen. Cooked are the options of the variations with a day or a
  verdict and, when the frame itself was cooked, the shipped ones (its
  filling is not kept per cooking). The option must fit the filter and the
  cravings as the frame does; with "Without shopping" on there is none. A
  slot the cook edited so that its option is not known offers nothing. This
  source holds also when the frame itself was cooked lately.
- **In season** (replacing "something different" now that
  [the season table](#in-season) exists): a dish with produce harvested in
  the cook's calendar month, by the table, as the dish page asks it
  (`src/season/produce.ts`: the lines of the dish and of its components, an
  optional line not counted). Reason: "In season: Asparagus" and, on its own
  line, "The app's judgement, for Germany." Left out in a month when no dish
  has any. It does not need a day: a dish cooked yesterday may be in season.
- **Well known** and **quick** (since 2026-12-23): a never-cooked dish of the
  start set (`WELL_KNOWN`: Thai red curry, burgers, tacos, pizza …), "A
  well-known classic", and one under 30 minutes, "For when time is short".
  With the chip or the filter Quick on, no reason says "quick": all are.
- **A "Not for me" verdict** ([verdict](#verdict-after-cooking)) keeps a dish
  out of all ideas and out of the models of "like"; on a shipped dish or on
  its copy in the notebook it wins over another verdict on the other. No idea
  draws on the dated stock or "Use up first".
- **The one dish filter applies** to what is offered (origin, course,
  "Without meat and fish", "Without shopping" and the rest), not to what the
  cook knows: a favourite outside the filter still is a model for "like". A
  quiet line says it when a filter narrows: "Only dishes that fit what you
  feel like: Without meat and fish". The section follows a change of the
  filter at once.
- **Stable for the day**: the choice is seeded by the calendar day
  (`today()`, the app's clock; the engine has none), the round and the
  kind of idea (FNV-1a, `unit` in `ideas.ts`), so a reload, a visit to a dish
  and the way back show the same ideas. **"Other ideas"** (German "Andere
  Ideen") is the next round: it avoids the dishes of the round before where
  there are others, and the round is kept until the page closes (a new day
  starts again at the first). Nothing is stored.
- **An idea with nothing to draw from is left out**; with none the section
  is not shown. It is drawn once the catalogue is there (the characters of
  the shipped dishes and the parents of the season table come from it), so
  that the ideas do not change before the eyes; where the catalogue is there
  already (the way back from a dish) it is drawn at once, so that the list
  below keeps the place the list-place scroll restores.
- **Layout**: a card and two rows of the list style, the reason under the
  name; at 360 px every target is at least 44 px and nothing scrolls
  sideways.

Tests: `test/cook-ideas.test.ts` (each rule with a control, the filter, the
seed, the rounds), `test/season-produce.test.ts` (the lines the table is
asked, against the dish page's answer), `e2e/cook-ideas.mjs` (360 px,
English and German, injected clock: the three rows over the shipped content,
a tap and the way back, a reload, "Other ideas", a "Not for me" verdict, the
filter line). Screenshots: `docs/screenshots/cook-ideas-*`. Not verified: a
real device's clock, a screen reader, whether 28 days is the right "long",
whether the cook finds the reasons enough (a judgement of the agent, for
the owner's review).

# What I have

`#/cook/have` (German "Was ich habe"; issue 228, 2026-12-23), opened by
"I have … what can it become?" on Today: the cook ticks what is at hand and
sees which dishes it can become and what fits with it. The ticked foods are
the same set as the pan of [Cooking now](#cooking-now), which "Cook with
these" opens; one screen module draws both (`cookingNowScreen(phase)`,
`src/screens/cook/cooking-now.ts`), and the words that differ stand under
`have` in `src/strings-cooking.ts` (`phaseWords`, `src/cooking/words.ts`).
Everything under [Cooking now](#cooking-now) holds here too, but for this:

- **No pan yet.** The heading is "Ticked", the chips stand in the order
  ticked, no row says when to add, and "What it may still need" and "Save as
  dish" are not here: they come with "Cooking now".
- **Before anything is ticked** there is no list of the catalogue (it began
  with Abiyuch and Acerola) but sixteen common foods as buttons under "Common foods" (`src/cooking/starters.ts`: chicken, ground beef, fish, eggs,
  potatoes, carrots, tomatoes, bell peppers, zucchini, broccoli, cauliflower,
  mushrooms, spinach, leeks, cabbage, cheese). The choice is the project's
  own, not from a source; staples (rice, pasta, onions) are taken to be there
  and are found by the search. After a tap on one the others stay, to pick
  from; they go once something is ticked another way. "Without meat and fish"
  takes out the chicken, the beef and the fish. The same in Cooking now with
  an empty pan. A button has the name the chip has after the tap.
- **Another word for a food** finds it and is named on the row: "minced beef"
  gives "Ground beef, also called Minced beef"
  ([English aliases](ingredient-catalogue.md#english-aliases)).
- **The search** ("Search an ingredient") lists the food itself first
  (`nameRank`, `src/shared/name-rank.ts`): the exact name, singular and plural
  alike ("potato", "Potatoes"); a name that begins with the word ("Egg
  whites"); one that begins with the letters ("Eggplant"); one with the words
  in it in any order ("coconut oil", "Oil, coconut"); the letters anywhere.
  Within a rank a hit in the shown name comes before one in another name, and
  short names before long ones. Letters found only in a name of the other
  language come after all of these ("ham" is not the parsnip, German alias
  Hammelmöhre); of two foods whose other name is the word, the one with kinds
  comes first ("Paprika": the vegetable, then the powder). Of a group and its kinds under the very same
  shown name ("Tomatoes" twice, ten times "Milch") only the group is listed,
  as nothing on the row tells them apart and the finder counts the group for
  each kind. While a word is typed the results stand alone right under the
  field.
- **A tap on a result** ticks it, empties the field and leaves the focus
  there, so the next word can be typed at once; a screen reader is told
  "Chicken is ticked." A tap on a common food or on a fit does not open the
  keyboard.
- **A tap counts also when an answer comes in under the finger** (issue 255,
  here and in Cooking now). The pairings and "What it can become" arrive
  later and redraw the list; while a finger or the mouse button is down on the
  screen they wait until the click is through, the finger scrolls away, or
  0.3 s after a release without a click (`pressHold` of
  the [frame](../../../packages/host/docs/frame.md)). Before, the pressed row was replaced: the tap
  did nothing or, with a touch, ticked the food that had moved under the
  finger.
- **One ticked food** already shows what it can become (from two on until
  2026-12-23). With one ingredient of the notebook ticked, "What of mine uses
  Leek" opens the own components and dishes with it
  ([What uses one ingredient](#cook)).

**Test:** `test/have-search.test.ts` (search order and common foods on the
shipped catalogue), `test/pan-dishes.test.ts` (the ranking for the three
foods of the issue), `e2e/what-i-have.mjs` (the walkthrough at 360 x 720 in
English and German and at 1000 x 700), `e2e/tap-during-answer.mjs` and the
host package's `test/press-hold.test.ts` (an answer during a press, held back by the test),
`e2e/cook.mjs` (on to "What uses
Leek"). Not proved: a real phone's keyboard and touch, a screen reader, whether these
sixteen foods are the ones a cook has. Screenshots:
[nothing ticked](screenshots/what-i-have-empty-360x720-light.png),
[three foods](screenshots/what-i-have-360x720-light.png),
[dark](screenshots/what-i-have-360x720-dark.png),
[German](screenshots/what-i-have-de-360x720-light.png),
[desktop](screenshots/what-i-have-1000x700-light.png).

# Cooking now

`#/cook/now` (German "Ich koche gerade"; issue 19, phase 2 of the
[daily flow](decisions/daily-flow.md)): the same ticked ingredients once they
are in the pan: the order they go in, when to add another, what the pan may
still need, and every ingredient ranked by how well it fits. Reached from
[What I have](#what-i-have) by "Cook with these" (until 2026-12-23 from Today
directly). The route is an action of Cook (the
navigation shows Today), its own entry in the one back stack; the frame's
header has the title and the arrow "Back to What I have". The native Linux app
has both since 2026-12-23 ([native app](native-linux.md#screens)),
without "Save as dish".

- **The pan.** Chips at the top under "In the pan", each a button that takes
  the ingredient out (its name says "Remove Carrots from the pan"), with a
  toast and Undo, no confirm; Undo puts it back in its place. The chips
  stand in the order a cook adds them (`inStageOrder`,
  [add stages](add-stages.md): fat first, then onions, carrots, mushrooms;
  what the table has no stage for last, in the order ticked), and from two
  on a line says so: "In the order they go into the pan, as far as the app
  knows." Nothing in the
  pan: "Nothing in the pan yet. Tap an ingredient below or search for one."
  and no buttons. No text field is focused when the screen opens, and a tap
  on a fit does not open the keyboard (the focus moves to the
  heading "In the pan"); after a tap on a search result it stays in the field.
- **What fits (rewritten 2026-12-20, [kitchen affinities](kitchen-affinities.md)).**
  Under the search field, after "What it can become", every ingredient of the
  catalogue and of the notebook that is not in the pan, ranked by `fitView`
  ([engine rules](engine-rules.md#pairing-fit-in-bands)) and shown by role
  (next point) or in one list in sections by fit, each with its heading and
  at most eight rows and a "Show N more" (40 at a time): **Strong fit** (what cooks combine with several of the
  pan's ingredients, or with the one, for a pan of one), **Good fit** (with
  one), **Might work** (only shared flavour compounds, FlavorDB, from the
  `FIT_SOME` score) and **Everything else** (little fit and no data, in the
  order given). The project's own table decides first, the flavour data only
  breaks a tie and gives the weaker last band: never "Strong fit" on
  FlavorDB alone. German "Passt sehr gut", "Passt gut", "Könnte passen",
  "Alles andere". A row says "goes with Carrots, Onions" (the pan's
  ingredients the table pairs it with; for "Might work" "shares flavour with
  …") and when it goes into the pan, as in the dish editor's "Goes with"
  ([add stages](add-stages.md#what-the-app-shows): "At the start, with the
  onions"; nothing where the table has no stage). The score is never shown.
  Of a group the table names ("Peppers, hot chili") only the group is listed,
  not its red, green and sun-dried kinds (`onePerFamily`; a search finds
  each). The list is drawn again on every change of the pan, and ranks by the
  table at once, before the flavour data has come in (and without it when it
  did not load). An ingredient that stands for an ingredient in the pan, or
  for a group of one, is left out (`outsidePan`).
  The screen reads, top to bottom: the pan, the search, "What it can become",
  "What fits", then the folded "What it may still need" (below).
- **By role (issue 210, 2026-12-23).** What fits stands in the groups of
  [the dish editor's "Goes with"](#dishes): "Another vegetable", "A protein",
  "A spice or aromatic", "Something for the sauce", "To finish", "Something
  else" (`offerRoleOf`, `src/pairing/roles.ts`), in What I have too. Each is a
  fold with the number of its ingredients, open at first with four rows
  (`ROLE_ROWS`) and "Show N more"; inside, the strong fits come first and each
  row says its fit in words before the reason ("Strong fit · goes with
  Carrots"), as no heading does. A role nothing fits is not drawn. What
  fits little or has no data is one last group, "Little fit or no data",
  closed at first: divided by role it would put foods that do not fit under
  "What fits" ("Everything else" would read like "Something else"). A folded
  group stays so while the screen is open. The tick **All in one list, by
  fit** above the groups gives the sections by fit instead, as the list was
  until then; it is kept on the device under `culina.cookingList`
  (`{ oneList }`, `src/prefs.ts`; anything unreadable is by role) and holds
  for both screens. The search still finds across the groups and shows one
  list. Under the list a line says that the grouping is the app's judgement.
  Both shells call `src/cooking/role-groups.ts` (`partsOf`, `partHeading`,
  `fitWord`). Decided by the agent: the rows at first, what is closed, and
  that "one list" keeps its headings by fit. Screenshots:
  [by role](screenshots/cooking-now-list-360x720-light.png),
  [one list](screenshots/cooking-now-one-list-360x720-light.png),
  [German, dark](screenshots/cooking-now-list-de-360x720-dark.png),
  [desktop](screenshots/cooking-now-list-1000x700-light.png).
- **The keyboard focus stays (issue 283, 2026-12-24, here and in What I
  have).** The screen draws its chips, common foods and list anew on a change of the pan and
  again when the pairings or "What it can become" come in. The control that
  had the focus (a chip, a common food, a dish, the switch, the heading of a
  group, a row, "Show N more", "What it may still need") has it afterwards,
  and the page does not scroll to it (`drawKeepingFocus` and `keepFocusAs`,
  `src/screens/editor/form-bits.ts`). A control the new list no longer
  holds, such as a dish the changed pan does not offer, cannot keep it.
- **"Show N more" hands the focus on (issue 288, 2026-12-25, here and in
  What I have).** Every press with the focus on it gives the focus to the
  first row it added, which stands where the button was; the button itself is
  then far below, and Tab goes on through the added rows. Where that row, taller than
  the button, would be cut off or lie behind the bottom navigation, the page
  moves just enough to show it. Enter held down does not tick the row
  (decided by the agent). Code: `moreButton`, `src/screens/cook/cooking-rows.ts`.
- **What it can become (issue 38, 2026-12-22).** From one ingredient in the
  pan (two until 2026-12-23), under the search: up to five dishes, own and shipped, that the finder
  ([what the stock allows](engine-rules.md#what-the-stock-allows)) allows
  with a stock made in memory of the pan and the staples, and nothing else
  (`src/dishes/pan-dishes.ts`). Each pan ingredient is an item with no
  amount, each staple an item marked always there; a staple in the pan
  counts once, as the pan's. The staples are the ones set up on "Your
  staples"; before any is set up (none there, none gone) the preselection
  of that screen, so a pan is not judged against an empty kitchen (decided
  by the agent, as the old block did). Nothing is written to the stock or
  anywhere else, and the notebook's own stock is not read (no inventory).
  - **Which dishes**: those that use at least one pan ingredient (a line of
    the dish takes its item: its own, a group or a part, a sibling or a
    declared substitute, as the finder says) and lack at most three
    foods (`MAX_LACKING`; a food in two lines of the recipe counts once, issue 302). Only when no such dish puts the foods together (uses
    two of them, or the one that is ticked) may one that does lack up to five
    (`MAX_LACKING_TOGETHER`, issue 228): chicken, cauliflower and rice have no
    dish of two within three foods, and the rice plate with chicken lacks
    five. A dish of two foods that lacks six or more is still not offered.
    Ranked by how many pan ingredients a dish uses, then a dish that is
    nothing but the food itself with water and salt last (plain steamed rice,
    a boiled egg), then by fewest lacking foods, then own before shipped in the finder's
    order. A shipped dish and the own copy of it are one dish.
  - **Frames** are asked again with every other filling of their slots
    (`src/dishes/fillings.ts`, as "Without shopping" does): the filling that
    uses the most of the pan, then lacks least, then changes fewest slots, is
    the one offered. A tap on such a row chooses that filling first, as the
    frame's page would (kept while the app is open, never stored), and opens
    the dish. A slot takes one option, so for cucumber, tomato and pearl
    barley the grain salad comes with barley and cucumber (as shipped), and
    for tomato and barley with the tomato chosen.
  - **A row**: the dish's name, "uses: Onions, Carrots" (the pan's names, in
    the order of its chips, the order they go in), and, when it lacks something, "lacks: Green peas" (one
    or two foods named, each once, in the finder's words) or "lacks 3 more". No score.
    German "Was daraus werden kann", "nutzt: …", "braucht noch: …", "noch 3 nötig".
  - **Nothing found**: one quiet line, "Nothing in the app uses these yet.",
    and no heading. With one ingredient no row says what it uses.
  - **Filters**: a dish marked "Not for me" is left out; with "Without meat
    and fish" on, a dish not known to be without, and a frame whose filling
    has meat or fish (the flag of that filling, which
    `test/frame-options.test.ts` pins to the filter).
  - **What the shipped data gives** (2026-12-22, preselected staples): for
    the owner's pan of carrots, mushrooms, onions and coconut oil with rice:
    egg fried rice (lacks nothing), green pea soup (lacks the peas), Mexican
    red rice (lacks tomatoes), the rice plate with a stir-fry (lacks tomatoes
    and cucumber) and vegetable broth (lacks 3). Not the rice bowl: each of
    its 48 fillings lacks at least four lines (salmon or tofu, edamame,
    cucumber, sake). No shipped dish with mushrooms comes within three
    lacking lines, so the mushrooms are used by none. Carrots and onions
    alone offer Sauerbraten, lacking the beef: the old block's rule that the
    pan cover half a dish kept it out; the issue's rule shows what it lacks
    instead.
  - **Cost**: the finder over the shipped dishes and the other fillings takes
    about 50 ms in Chromium on a desktop and about a quarter of a second with
    the CPU slowed four times (as a slow phone), measured 2026-12-25; before the
    ingredient tree was read once for all of them (issue 298) about 400 ms and
    1.3 to 1.9 s. It is asked only when the pan
    changes, not on a key in the search. It runs after the tap is drawn, in
    steps of eight dishes (`panDishesSteps`, `STEP`) and slices of at most
    30 ms (`src/dishes/in-slices.ts`), so the chip, "What fits" and the keys never wait for it; the
    finder's ranking is a total order, so the steps give the list of one
    pass. Until the answer is in, the rows of the pan before stay and the
    results say they are busy (`aria-busy`); a newer pan drops the work for
    an older one; a step that fails ends the busy state with no section.
    Found in review on 2026-12-22: as one pass, the tapped chip appeared
    about 2.1 s after the tap at 4x slowdown.
  - Screenshots: [light](screenshots/cooking-become-360x720-light.png),
    [dark](screenshots/cooking-become-360x720-dark.png),
    [German](screenshots/cooking-become-de-360x720-light.png).
- **One row per flavour entity.** The catalogue has 780 entries and the data
  one entity for, say, twenty kinds of milk; ranked one by one they would
  fill the first pages with one fit. The list shows the entry that names its
  entity best, a group before a single food, then the shortest id (as "Goes
  with" names an entity), at its place in the ranking, and says so under the
  list ("Foods the flavour data does not tell apart, such as the kinds of
  milk, are listed once. A search finds each of them."). A search shows every
  entry that matches, so "buttermilk" finds all its kinds. Entries without an
  entity and the cook's own ingredients (not in the catalogue) are all shown.
  The ranking itself (`fitView`) is over every entry. Decided by the agent,
  not by the owner: the issue says "every catalogue ingredient ranked".
- **Without a ranking.** While the pan is empty nothing can be ranked: the
  common foods stand there instead of a list ([above](#what-i-have)). With a
  pan nothing in the data knows, a quiet line says so and there is no list
  either; the search finds everything (by name until 2026-12-23). While the flavour data loads, or when it did not,
  a quiet line says so; the table's rows are there already.
- **Search in the list.** One search field ("Search an ingredient") filters
  the list by every name, English and German and the aliases
  (`nameRank`, [the order](#what-i-have); "kase" finds "Käse"), "Show 40
  more" at a time. What it finds is one list without the groups; each row
  keeps its reason, so "ginger" shows at once what it goes with; when it was found through a name other than the shown one, the
  row says "also called …". A tap on a row adds the ingredient to the pan.
  Nothing found: "No ingredient has that name."
- **Kept across a reload.** The pan is a draft in the drafts store
  ([data model](data-model.md#drafts)), key `cooking-now`, `{ format, ids }`:
  not a dish, not stock, not exported, not synced. **Start over** clears it,
  with a toast and Undo; Undo brings the pan back and keeps what was ticked
  since. Nothing ticked here is ever written to the stock
  (no inventory); the staples are not part of the pan, not ranked against
  and not counted by "What it may still need" (salt in the cupboard is not
  salt in the pan; decided by the agent): they count as there where the pan
  is judged against what is at hand (issue 38).
- **Save as dish** copies the pan's catalogue ingredients into the notebook
  (as every pick from the catalogue does) and opens the new dish editor
  with one slot per ingredient and no amounts, each slot the first of the
  dish's roles no slot has yet and "garnish" when they are all taken
  (`src/cooking/slots.ts`); name and amounts are still to be given. A second
  tap while the first still copies does nothing. The pan
  stays until "Start over". The date a dish was cooked is set as it is
  today in the editor and on the dish page, no more: no food diary.
- **"Without meat and fish".** While the one dish filter's choice
  ([above](#one-filter-over-every-dish)) is set, the screen never offers
  meat or fish: each ingredient is judged as the filter judges a dish line
  (`meatFreeOf`, `src/characters/meat-free.ts`): meat, fish and other foods
  of an animal's body are left out, and so is what the catalogue cannot tell
  (today five entries such as "Soup" and "Shortening", and any ingredient
  the cook made up), as the filter leaves out a dish it cannot tell. One
  quiet line says so: "Without meat and fish is on: meat and fish are not
  offered. 5 ingredients the catalogue cannot tell are left out too. You
  can change it in the filter of the dishes." What the catalogue cannot know (a plant food that
  holds meat in fact, stock, fish sauce) is as above: not judged. The pan
  itself is not edited by the filter.
- **What it may still need.** Under the pan's buttons, while the pan holds
  something, the dish editor's section ([taste effects](taste-effects.md),
  issue 21) for the pan, folded behind one line that names what nothing in
  the pan brings yet ("What it may still need · sour, salty, fresh"; "sour, salty, savoury and fresh are in" when nothing is left), closed on opening and opened with a
  tap, so the search field stays on the first screen at 360 x 720 (owner's
  answer b on pull request 138). Opened: for sour, salty, savoury and fresh that nothing in
  the pan brings, up to three ingredients that bring it and fit, with what
  they go with; text only (a tap on the list adds). "Without meat and fish"
  holds there as in the list. For the owner's pan: nothing sour, nothing
  salty, savoury is there (the mushrooms).
- **Under the list:** that the fit is computed from the flavour compounds two
  ingredients share, that it is a hint and not a rule, that the data has
  no amounts and says nothing about sweet, sour, salty or bitter, the source
  (FlavorDB, CC BY-NC-SA 3.0) and that which ingredient stands for which
  there is this app's judgement: the same words as "Goes with"; and that
  when to add is a judgement of this app, written by an AI model.
- **Layout.** 360 x 720 and from 720 px; no horizontal scroll, targets at
  least 44 px, nothing focused on open, the list under the keyboard's
  search field readable (a row is one button). `styles/cook.css`.

What the ranking does not prove: that a pairing tastes right (it is shared
flavour compounds, [pairing fit](engine-rules.md#pairing-fit-in-bands)), and
the first rows are what the data gives, not a recommendation (for the
owner's pan of carrots, mushrooms, onions and coconut oil they are butter, milk,
cheddar, pork, beef and chicken). A real phone's keyboard was not tried.

**Test of "What it can become":** `test/pan-dishes.test.ts` (the stock
made in memory, the notebook's stock not read and nothing written to it, the
owner's pan on the shipped data, the ranking, the grain salad with each
filling and the tap that chooses it, the filter with its control, "Not for
me", an own dish, the section from two ingredients, the lacking words),
the steps giving the list of one pass,
`e2e/cooking-become.mjs` (360 px, English and German: no section for one
ingredient, rows with what they use and lack, layout, the quiet line, the
grain salad opened with the tomatoes chosen, nothing in the stock, the tapped
chip drawn while the section is still worked out, no task of a tick of 250 ms
or more in at least one of up to three readings, "uses" in the order of the
chips). Not proved: a real phone, the time on one (the bound on a task is
measured on the machine that runs the check), a tick that is slow only now and
then.

**Test:** `test/cooking-now.test.ts` (the pan draft, the slots, what is
offered with the filter on and the control without it, the ranking on the
shipped files with the owner's pan, what is left out while the data did not
load, Undo of Start over, one row per entity, the search by every name),
`test/router-cook.test.ts`, `test/cooking-role-groups.test.ts` (the groups on
the shipped files, nothing lost or twice, band order, one list as the
control, the kept choice), `e2e/cooking-now.mjs` (360 px, English and
German: the way in, nothing focused, the owner's pan ticked by the search,
the groups by role, folding, "Show more" of one group, the switch by
keyboard and after a reload, the one list with its bands, paging, ginger's band by search and a tap that
adds it, a reload that keeps the pan, Undo, Start over, no data under its
heading, Save as dish with one slot per ingredient and no amount, nothing in
the stock, the filter with its control, the list by name again after Start
over, the chips in stage order, ginger
"At the start, with the onions", "What it may still need" as one closed
line naming sour and not savoury with the search field on the first screen,
and opened by a tap with the hint for nothing sour; the switch keeps the
focus when the dishes come in after the press), `e2e/cooking-now-focus.mjs`
(each control named above with the focus while the dishes or the pairings,
held back by the test, come in; "Show more" by keyboard at the lower edge of
the window, at 360 and 1000 px: the first added row has the focus and is in view, Enter held
down ticks nothing, Tab goes to the next row). Not proved for the
focus: a screen reader, a browser other than Chromium.

# Classics

The first stage of the [helper](helper-plan.md#stages-of-the-app): pick a
shipped classic and cook it step by step. The app proposes and never decides;
one thing is on the screen at a time. Texts: `src/strings-classics.ts`; the
view logic is in `src/classics/` (no DOM), the screens in
`src/screens/classics/`. **Test:** `test/classics-view.test.ts`,
`test/classics-notebook.test.ts`, `e2e/classics.mjs`.

- **Start and the list.** The shipped dishes are listed with the
  dishes of the notebook in the [one list](#one-filter-over-every-dish), on
  Cook; "Shipped dishes" and a cuisine are choices of its
  filter. The country lists (`#/classics`, `#/classics/<country>`) became
  that list with the filter set; their addresses keep working. A
  collection without a dish leaves the list with the notebook's dishes, and
  the app works with no dish at all. A dish id that is not known gives one
  quiet sentence.
- **Dish** (`#/classic/<id>`, drawn by the one dish screen of both
  origins since 2026-11-21, [dishes](#dishes)). In this order, so that the
  ingredients are on the first screen at 360 x 720: the name, the original
  name, the quiet line (course, cuisine, meat flag, "Shipped with the
  app"); what the star is for ("The star marks a favourite.") and the
  copy button, **Copy to my notebook to change it**, which keeps the dish as
  version 1 of an own dish (the end of cooking still says "Keep in my
  notebook"); the characters; a portions stepper, default 2; the ingredient lines per component and
  for the dish ([no part twice](#no-part-twice)); [today's learning point](#todays-learning-point) where the dish has one; "Cook step by step"; the whole method; [Dishes like this](#dishes-like-this) where there are any; then, each closed behind
  a tap (`<details>`), **Goes with** (below), **Nutrition per portion** (below) and **Source**. **The
  app does no arithmetic**: amounts come from `deriveClassic` and are only
  rounded for display with the shared helpers (`formatMass` for grams,
  `formatNumber` otherwise), and by the engine's display rules for pieces (to a
  quarter or half, no exact count) and for a spoon or cup the source wrote (that
  measure to a quarter, "½ tbsp"; [amounts as a cook writes them](#components)).
  A range is shown as "100 ml to 150 ml" (the
  source's range, not the middle the engine uses for copies); a settled amount
  carries a quiet star (a screen reader hears "amount set by us, see About
  this recipe"), and "About this recipe" says what the star means. The words
  are no longer in the row (useful first); the native app still shows them.
- <a id="no-part-twice"></a>**No part twice** (issue 142, 2026-12-23; shipped and own dishes, on the
  dish page, in "Get ready" and "Whole recipe", and in the native app). A slot filled by a component whose
  lines stand above under its name gets no line under "For the dish" unless the
  line says more than the name: an amount, "to taste", a note or the
  settled mark. An own dish whose slot has an amount therefore keeps the
  line with its total; a kept frame, whose slots have none, does not. "For the
  dish" is left out when nothing remains (the burrito, the grain salad,
  every recipe of one component) and holds the plain ingredients where
  there are some (the pizza's mozzarella). **"optional" is not lost with the line:** it
  stands beside the component's heading ("Fresh tomato salsa optional"), or on the
  line of a part listed without a heading, unless another slot or component
  needs that component. A component that has no lines or is not in the
  notebook keeps its line, since nothing above names it. One rule for all:
  `withoutRepeats` (`src/classics/dish-slots.ts`). **Test:**
  `test/dish-slots.test.ts` (every shipped recipe and frame, own dishes),
  `e2e/dish-parts.mjs`. Screenshots `screenshots/dish-parts-*`.
- **What a line shows and what is behind the Source tap.** Running text is
  what helps the cook: the name, the amount, the line's cooking `note`
  ("Boiled potatoes, cut into slices."), "optional" and the settled mark. **A
  line without an amount shows its name alone**: "to taste" or "as needed"
  stands in the amount place only where the data says so (`amountWord`, set
  only where the source's own words say it), never as a stand-in for missing
  data. Everything that is about the source and not about cooking is **only**
  inside **Source** at the foot of the dish, never in a line, never when
  cooking: one line in the user's language (author, title, year), the place,
  the licence where there is one, a link, the persons the source states or,
  where it names none, the number we took ("The source names no number; we took
  6 persons."), one sentence on how it was checked (page image, second edition
  or second reader), and "Remarks on the source": the transcriber's note on the
  dish, each line's `sourceNote` and the source's own wording of an amount
  (`amount.original`, in the source's language and in quotation marks), and
  each step's `sourceNote`. The maintainer texts `settled[].reason` and
  `check.note` are English, name files and say who read what; they stay in the
  data and in the [classic format](classic-format.md) but **are not shown in
  the app**, and no disclosure holds only them. The source section is drawn
  again when the catalogue's names arrive and keeps being open.
- **Goes with** (closed `<details>` on the dish of either origin, first of the
  closed sections; `src/screens/classics/pairing-block.ts`, view logic
  `src/pairing/view.ts`, the files `src/pairing/load.ts`, texts
  `src/strings-classics.ts`; [decision](decisions/flavordb.md)). Up to eight
  ingredients of the catalogue that the dish does not have and that share more
  flavour molecules with the dish's ingredients than they usually do, each with
  up to three of the dish's lines it goes with ("with Butter, Parmesan,
  Potato"); then the hint that this is computed and says nothing of amounts or
  of sweet, sour, salty and bitter, and the source with its licence (FlavorDB,
  CC BY-NC-SA 3.0). The two data files (`pairings.json`, `pairing-links.json`)
  are fetched when the section is first opened, not before, and once per
  session; they are precached, so it works offline. While they load the section
  says so; if they cannot be read it says that. A line stands for the entity
  its catalogue ingredient is linked to, else for that of its nearest ancestor,
  so the user's own ingredient under "Tomatoes" counts as tomato; a dish none
  of whose lines is known says so, and one for which nothing stands out says
  that. The section never judges: no pairing is called right or missing. Not
  in the native app. **Test:** `test/pairing-view.test.ts`,
  `test/flavordb-data.test.ts`, `e2e/dish-pairing.mjs` (English and German, at
  360 px; what a cook thinks of the pairings is tested nowhere).
- **Nutrition per portion** (closed `<details>` on the dish, second of the closed
  sections; `src/screens/classics/nutrition-block.ts`, view logic
  `src/classics/nutrition-view.ts`, texts `src/strings-nutrition.ts`). Shows the
  figures of one portion for the chosen portions, drawn again when they change:
  energy (kcal and kJ), protein, fat, carbohydrate and, when every counted
  ingredient has the figure, fibre and salt, **rounded by the engine**
  (`roundNutrition`); the app does no arithmetic. Then the coverage in words
  ("Counted 2 of 3 ingredients."), the data source (USDA FoodData Central, SR
  Legacy) and that it is not a food label. **A second tap** ("What was left
  out, and how it is counted", `.nutrition-more`) holds the list of what was
  not counted ("Not counted: name (no amount)."), the share of the weight the
  figures rest on where it can be stated, that amounts are raw and as the recipe
  gives them, and the rounding rule. An ingredient is found in the notebook
  first, then in the catalogue; its density, unit weight and figures come from
  the engine's `lineFigures` (its own, else a parent's, else, for a group
  whose rows do not agree, its **usual member**; [engine
  rules](engine-rules.md#nutrition)). A line counted with a usual member is
  named under the figures ("Where the recipe names no kind, the usual one is
  counted: Egg, whole as Egg, whole, fresh."), and one line says what the
  figures are not ("Raw figures for a cooked dish: no frying fat taken up, no
  losses; old sources give rough amounts."). **When the figures would
  mislead** (the engine's `shown`, since 2026-11-21): nothing is counted, or an
  ingredient is left out that is no seasoning (USDA's "Spices and Herbs"), not
  water and has more than 50 kcal per 100 g or no known figures. Then there are
  no figures and no energy at all, only one line that names what keeps them
  back ("No figures are shown: Butter, Sugars cannot be counted, and a total
  without them would mislead.", or "Nutrition cannot be worked out: ..." when
  nothing is counted), the coverage, and everything else behind the second
  tap. Before, figures were shown from two counted ingredients and a quarter of
  all (`MIN_COUNTED`, `MIN_SHARE`, removed), which let the herb omelette show 5
  kcal from its salt and pepper. On the 134 shipped dishes 80 show figures (79 of 135 before the German classics of 1849, 73 of 129 before the bowl and the soup frame, 17 of 68 before the own recipes of 2026-11-24, 9 of 48 before the recipes of 2026-11-23)
  ([evaluation](nutrition-evaluation.md#figures-only-where-they-mean-something-2026-11-21)). **It never judges**: no
  "healthy", "high" or "low", no colour, no traffic light, no comparison with a
  daily value, no portion reference (none was found in a source that could be
  read, [evaluation](nutrition-evaluation.md#what-was-built)); the wording test
  scans `strings-nutrition.ts` and a test lists the words it must not contain.
  **Tests:** `test/nutrition-view.test.ts`, `test/nutrition-shipped.test.ts`
  (all 48 shipped dishes: figures shown or not, energy, coverage; the omelette
  and Artusi's crema worked out by hand from the USDA figures),
  `e2e/classics-nutrition.mjs` (also a variant whose butter names the group
  and one whose oil is not in the catalogue, at 360 and 1000 px).
- **Cooking** (`#/classic/<id>/cook`, portions as chosen on the dish; the
  one cook screen of every origin since 2026-11-21). One
  step: "Step 3 of 8" as a heading, the component it belongs to (left out
  where the part has the dish's own name), the text,
  the lines it uses with their amounts, time and temperature as the source
  gives them, a progress bar. "Back" and "Next" are 56 px high ("Finish" on the
  last step) and **stay on the screen**: they are a bar that sticks above the
  bottom navigation (`position: sticky`, `bottom: var(--nav-real-h)`), so they
  are reachable without scrolling at 360 x 720 however long the step is; the
  step and the whole recipe scroll under it. Only the cooking `note` of a line
  is shown here, never a remark about the source or the source's wording (those
  are in the Source section of the dish). On a step change focus moves to the
  step heading. **Test:** `e2e/classics.mjs`, `e2e/german.mjs`. "Whole
  recipe" opens the whole recipe in place. The screen is kept awake with the
  Wake Lock API where the browser has it (`src/shell/wake-lock.ts`); where it
  has not, or refuses, nothing happens and nothing is shown.
- **Technique note.** The engine's `techniqueNotes` says where a note shows
  (first step that uses a technique not marked as learned). The note shows
  `watch` in one or two sentences; behind a tap `why`, the level (studied,
  textbook, kitchen test, authority, tradition, in words) and the sources with a link. "I know this"
  stores a skill record (`skills` kind, `skill-<technique>`) and the note is
  not shown again on any dish. Nothing is marked automatically. The write does not redraw the
  other screens, so the cook keeps the place and focus (focus goes to the
  status line "Marked as learned: ...").
- **Handling rule beside a step.** The engine's `handlingRules` (ingredient or
  group above it, the dish's techniques as `used`, learned skills left out)
  says which rules apply; `src/classics/handling-view.ts` places them. A rule
  shows once per dish, under the lines of the first step that uses its
  ingredient: "Handling: <ingredient>", the rule in one or two sentences, and
  behind a tap why, level and sources (the same card as the technique note).
  At most two notes of any kind on a step, the technique note first; a rule
  that does not fit waits for the next step that uses the same ingredient. It
  fades with its skill: "I know this" on a rule stores the same skill record
  as on the technique note, so both are gone on every dish, and "Teach again"
  in Settings brings both back. Texts follow the content language.
- **Substitutes ("Instead").** An ingredient line whose ingredient (or a group
  above it) has substitutes (`substituteEffects`) gets a quiet "Instead"
  button (44 px, `aria-expanded`). It opens, under the line, each replacement
  with the factor in words when the source gives one ("Amount: about half",
  from the data, no arithmetic in the app), what changes, and behind a tap the
  level and sources. Offered on the dish screen, on the lines of a step and in
  the whole recipe; reference knowledge, so it never fades and has no "I know
  this".
- **End of cooking.** "Done cooking" offers "Keep in my notebook": `copyClassic`
  makes the records (version 1 of a new dish and its components, with the
  source in `x-origin` and in the version's `change`), the app writes them
  (the catalogue ingredients first, as the picker does) and opens the new
  dish. A classic with a `wanted` ingredient is refused by the engine; the
  offer is then replaced by one neutral sentence naming the ingredient. A
  classic itself is never written to the store.
- **Settings.** "Language" (see [Language](#language)). "Skills you marked as learned"
  lists each with "Teach again", which stores the mark taken back (the record
  stays) so the note shows again.
- **Shipped content is its own file.** The build writes the dishes of
  `data/classics/` and the technique notes of `packages/engine/data/techniques/`
  to `dist/classics.json` (`format: culina-classics`); `src/main.ts` fetches it
  at start together with the notebook (`loadContent` in
  `src/classics/content.ts`), the service worker precaches it, so it works
  offline, and `main.js` carries neither dishes nor notes. If the file is
  missing or unreadable the lists are empty and the app works with zero dishes.
  `test/build.test.ts` checks that no dish or technique id is in `main.js`.
- **Test content.** `?e2e-content` lets the browser test hand the app fictional
  example dishes and an example technique
  (`test/fixtures/classics-example.json`) on `globalThis.__culinaContent`
  before it loads (`src/classics/content.ts`); without that query nothing is
  read from there.

## Frameworks: a slot of ingredients

Since 2026-12-06 (issue 68, [frameworks](decisions/frameworks.md), point 1;
[format](classic-format.md#a-slot-of-ingredients)). A frame slot may be a
role with a share by weight and a choice of catalogue ingredients; the
first shipped one is the grain salad (grain, vegetables, herbs, salt and
the mustard vinaigrette).

- **The dish screen** lists the ingredient of each such slot as a line
  with its grams and without a heading, first; a recipe in the frame (the
  vinaigrette) keeps its heading. For 2 portions the grain salad shows
  120 g pearl barley, 280 g cucumber, 20 g parsley and 2 g salt.
- **"Choose what goes in"** offers each slot with more than one option as
  it offers a recipe's alternatives; the line and its grams follow the
  choice, and the portions scale it. A slot with one option (the salt)
  offers nothing. The choice lasts while the app is open, as every frame
  choice. The select is a full-width field 44 px high (it was a bare
  select of 19 px inside a bordered label, for every frame; the layout
  check of `e2e/grain-salad.mjs` found it).
- **The source section** says that the shares by weight, the amounts and
  the options are the app's own, written by an AI model, read a second
  time by another AI session, and that nobody cooked it; it lists the
  recipes the frame takes (the vinaigrette) with their sources.
- **"Without meat and fish"** judges each option as the filter judges an
  ingredient (`meatFreeWithOptions`, `src/characters/frame-options.ts`):
  the frame's flag for its recipe parts, and for its ingredients the
  catalogue (`meatFreeOf`). Everything else that reads the frame's flag
  (the Linux dish page, "What it can become") gets the recipe parts only;
  `test/frame-options.test.ts` pins that the two agree for every shipped
  frame and filling, so a frame with an option of meat or fish fails it.
- **Tests**: `test/frame-options.test.ts` (the derived amounts for 4 and 2
  persons, the build's refusals, the thirteen older frames byte for byte,
  the filter), `e2e/grain-salad.mjs` (English and German at 360 px).
  Not proved: that the salad tastes right (nobody cooked it), a real
  phone.

## What a frame says

Since 2026-12-07 (issue 71, [frameworks](decisions/frameworks.md), point
2; [format](classic-format.md#what-a-frame-says)). Every frame's dish
screen says, besides its parts:

- **Combinations that work**, at the top of "Choose what goes in" (a frame
  with a choice only): two or three named buttons. A tap fills every slot
  with a choice as the combination says (its first filling where it names
  none), the selects, the lines, the cook screen and Keep follow, as after
  a choice by hand; the focus stays on the button. The button of the
  combination the dish shows now is pressed (`aria-pressed`, a check mark
  and a bar), also when the selects were set to it by hand; as shipped,
  none of the grain salad's is. The choice lasts while the app is open.
- **What each part brings**, under the choice: per slot its role, one
  sentence and, where the slot names one, "Technique:" with a link to the
  technique's page.
- **"Taste and adjust"** is the last step of the method, on the dish
  screen and when cooking step by step, after every part's steps
  (`tasteStep`, `src/classics/framework-view.ts`): the frame's text, and as
  its lines the lines of the dish that bring one of its levers by the
  [taste-effect table](taste-effects.md) (the salad's salt, the
  vinaigrette's vinegar and oil). An ingredient the table does not name is
  not listed, never guessed.
- **Questions**, under the method: each question opens with a tap and
  shows its answer and, under it, "A judgement of this app, written by an
  AI model. Nobody has cooked it." (or "Source: …" for a sourced one).

The native Linux app shows the same since 2026-12-23
([native](native-linux.md#what-a-frame-says)). Which combination the dish
shows and filling the slots from one are `src/classics/combinations.ts`,
for both apps. Tests: `test/frame-texts.test.ts` (the build's refusals, every shipped
frame has the texts, the wording rule in both languages, the step and the
combinations), `e2e/frame-texts.mjs` (the grain salad in English and
German at 360 px, the cook screen, the burger plate as a frame without
a choice). Not proved: that the texts are good cooking (nobody cooked any
frame), a real phone, a screen reader.

## My variation

Since 2026-12-22 (issue 70, [frameworks](decisions/frameworks.md), point
3). The page of every shipped dish, frame or not, has **"Save as my
variation"** ("Als meine Variante speichern") under "Choose what goes in",
or under the ingredients where nothing can be chosen.

- **Saving.** The button opens a name field in place, offered as the dish's
  name with the options chosen in place of the shipped ones ("Grain salad
  (Bulgur)"; without a choice the name alone). A name not touched follows a
  later choice, a typed one stays. Save copies the dish as Keep does (the
  chosen fillings in it, the alternatives for Swap beside it, the portions
  shown), with that name and the link `basedOn`
  ([data model](data-model.md#dish)), and opens the own dish. An empty name
  says so and saves nothing. A dish with an ingredient the catalogue lacks
  has no button, as it has no Keep.
- **The link, both ways.** The own dish says "Based on: Grain salad" under
  its version, with the way back. The shipped page lists **"My
  variations"**, each with its [verdict](#verdict-after-cooking) where it has
  one; without a variation there is no list. Deleting the dish takes its row
  away, Undo brings it back. "Copy to my notebook to change it" and "Keep in
  my notebook" stay as they were and set no link.
- **A variation is a dish of its own** for the day, the verdict and the
  ideas: "Not for me" on it leaves the frame on offer, which a plain copy's
  does not (`dishOf`, `src/dishes/ideas.ts`).
- **"New, but close"** has it as a second source
  ([today's ideas](#todays-ideas)).
- **Files**: `src/classics/variation.ts` (name, list),
  `src/screens/classics/variation.ts`, `src/dishes/variation-option.ts`. The
  native Linux app has no notebook and shows none of it.
- **Tests**: `test/my-variation.test.ts` (saving with controls, edit, restore
  and "Make a variation" keep the link, delete and Undo, export and import,
  a version 6 file, the ideas), `e2e/my-variation.mjs` (English and German at
  360 px). Screenshots `screenshots/my-variation-*`. Not proved: a real
  phone, a screen reader, two tabs.

# Language

One setting decides the language of the whole app: "Language" in Settings, with Follow device
(German when the device's first language is German, otherwise English), English and Deutsch,
kept in `localStorage` (`culina.lang`) like the theme. English is canonical, German is supported.

- **Own texts.** `src/strings.ts` picks `stringsEn` or `stringsDe` once, when the app starts, so
  screens keep importing `strings` as before and module-level constants stay valid. Changing the
  setting stores the choice and reloads the app (`location.reload()`; the hash stays, so the same
  screen opens in the new language); a choice that cannot be stored is not applied and says so.
  `<html lang>` is set at start from the same setting; the manifest and the `<noscript>` text in
  `index.html` stay English because they are read before any script runs.
- **Same keys.** The German set is `src/de/strings-app.ts`, `strings-stock.ts`, `strings-cook.ts`,
  `strings-classics.ts`, `strings-nutrition.ts`, each typed as the English object (`typeof`), so a
  missing key or a different function signature does not compile. **Test:**
  `test/strings-de.test.ts` (equal keys, equal kind of value, equal number of arguments, every
  argument used in both, no judging word in German), `test/strings.test.ts` (trimmed, short,
  navigation equals titles, in both sets).
- **Ingredient names.** `displayName` in `shared/names.ts`: the German name when the language is
  German and the record has one, else the canonical English name. Used for the notebook's
  ingredient names, the stock lists, the finder, the pickers of the editors (also the catalogue
  section, where the German name leads and the English one stands beside it) and the classics.
  Where the catalogue has no German name the English name is shown as it is; names are never
  invented. Search still finds a record by any of its names. **Test:** `test/locale.test.ts`.
- **Numbers.** Input accepts `2.5` and `2,5` in both languages (`shared/parse.ts`). Output has a
  decimal comma in German (`formatNumber`, `formatMass`, prefilled input fields, the time and the
  temperature of a step: "1,5 bis 2,5 Std."; `withDecimalMark` in `shared/locale.ts`); the engine never
  formats and knows no language. The strings that build a time or a temperature take the number as
  text already formatted, so a new text cannot print a decimal point by itself. **Test:**
  `test/locale.test.ts`, `e2e/german.mjs`.
- **Dates.** A stored date is shown through `formatDate` in `shared/locale.ts`: `18.11.2026` in
  German, `18 Nov 2026` in English, written by hand so that every browser shows the same (version
  line, tasting notes in the history, last export, the import's export date and tasting labels).
  The field where a tasting date is typed still takes `2026-11-18`. **Test:** `test/cite.test.ts`,
  `e2e/german.mjs` (the version line), `e2e/export-import.mjs` (the last export).
- **Cuisines and sources.** A cuisine is named by its adjective (`strings.browse.cuisines`: "Italian",
  "Italienische Küche"), read by `cuisineLabel` and the history; the country's name stays for the
  lists by country. A source's title and place are shown through `citeText`
  (`screens/classics/cite.ts`): the transcriber's line numbers and file names never, and in German
  Kap., Abschn., Aufl., S., Nr.; a technique note lists each source once. The year after a title is
  left out when the title already ends with it. The German wording was reviewed on 2026-11-21
  ([german review](german-review.md)). **Test:** `test/cite.test.ts`, `e2e/german.mjs`.
- **Ratios.** The names and notes of the shipped ratios are in `strings.ratios.seed` and the role words
  ("flour", "water", ...) in `strings.roles`, English and German with the same keys
  (`test/ratios-view.test.ts` checks that every shipped ratio and role has both); the table columns, the
  calculator's choices and the comparison use them. Nothing of a ratio card is English in German mode.
- **Example data.** "Add example data" stores the texts of the examples in the language the app speaks
  (`demo/german.ts`: names, notes, the source of a made-up figure, the example method); the example
  ingredients carry their German names as `names.de` with the source "Example data, not a source".
- **Layout.** German labels are longer (Verhältnisse, Notizbuch), and with three entries
  every label is one line at 320 and 360 px, also with a wide system font such as DejaVu Sans; no
  soft hyphens, no smaller type, no second line (`e2e/navigation.mjs`).
- **Test:** `e2e/german.mjs` chooses German through the setting, walks the main screens and the
  classics flow at 360 x 720 (no horizontal scroll, targets at least 44 x 44, navigation labels
  inside their entries, no console error), chooses English again, and repeats the walk with the
  browser locale `de` and the setting on Follow device.

# Today, Dishes, Mine (2026-12-20)

[Decision](decisions/useful-first.md). This section replaces the three
destinations Cook, Notebook, Ratios described below and in
[Cook](#cook); the rest of those sections still holds for what the
screens do.

- **Three destinations** (`NAV_ENTRIES`: `today`, `dishes`, `mine`; German
  Heute, Gerichte, Meins). **Today** is `#/cook`: the staples offer, the
  ideas with "I have … what can it become?" right under the first, and the
  links "All dishes" and "Stock". **Dishes** is the new route `#/browse`: the one
  list with search and filter (`src/screens/cook/browse-screen.ts`, the
  list that was the lower half of Cook). **Mine** opens on
  My dishes (until 2026-12-23 on Components); its tabs are My dishes, Components and Variety, and under
  them three quiet links: Techniques, Stock, Tools (the ratios).
- **Old addresses keep working.** `#/start` and an unknown hash open
  Today; `#/classics[/<country>]` and `#/cook/use-up` are replaced by
  `#/browse` with the stored filter or order set (no new history entry);
  `#/ratios`, `#/techniques`, `#/stock` stay routes, shown under Mine.
  A dish screen keeps the destination it was opened from; opened by
  address a shipped dish is under Dishes, an own dish under Mine; history
  entries of an older version (Cook, Notebook, Ratios) map to Dishes and
  Mine.
- **Provenance one tap down.** Idea cards and dish rows say what a cook
  chooses by (course, cuisine, the reason, own dishes marked "My dish");
  not "Shipped" and not "The app's judgement". A dish page ends with one
  closed disclosure "About this recipe": where the dish comes from, whose
  judgement the season line is, what the star is for, and the source with
  licence, checks and remarks. The original name is shown only where it
  differs from the title; the header title takes two lines at most.
  **Tests:** `test/router-cook.test.ts`, `e2e/navigation.mjs`,
  `e2e/classics.mjs`, `e2e/cook-ideas.mjs`, `e2e/dish-page.mjs`,
  `e2e/dish-season.mjs`. **Not proven:** the time band on a card (the
  dishes carry no time yet); a real phone; the ideas on Today do not
  react to a filter set on Dishes until Today is opened again.

# Mine says where one is (2026-12-23)

[Issue 257](https://github.com/nexumia-de/domus/issues/257).

- **The header says "Mine"** ("Meins") on My dishes, Components and Variety;
  the tab says which of them it is. The document's title names both ("My
  dishes - Mine - Cook's Workbench"), so that browser tabs and the history can
  be told apart. An entry opened from a list has its own name in the header, as
  before. Skills, Tools and Stock keep their own titles and the arrow back.
- **My dishes is the first tab and the one that opens** (`NAV_ROUTE`); "Back to
  Mine" leads there too.
- **Favourites** stand at the top of My dishes, above "In my notebook":
  shipped and own, by name, with course, cuisine and the day last cooked. While
  both kinds are listed an own one says "My dish", because a copy kept from a
  shipped dish has its name. An own favourite stands in both lists. The search
  narrows both. Without a favourite there is no such list and no heading.
- **A favourite opened there** stays under Mine, "Back to the list" leads back
  to My dishes, and from 720 px My dishes stands beside it, not the one list
  of Dishes; the list follows the star and the day it was cooked.
- **Components** lists the own ones, then the shipped ones, as before.
- **The tabs** never break inside a word: each is at least as wide as its
  longest word, and "My dishes" takes two lines where the column is narrow.
- **Test:** `test/router-cook.test.ts`, `test/strings.test.ts` (no part has the
  name of a destination), `test/dishes-notebook-list.test.ts`,
  `e2e/navigation.mjs` (header, first tab, document title; the tabs at 320, 360,
  720, 1000 and 1280 px in both languages, also with the wide font),
  `e2e/dish-favourite.mjs`, `e2e/components-shipped.mjs` (the order of the two
  groups). **Not proven:** a screen reader, which hears "Mine" on each of the
  three tabs; a real device.

# Navigation

- **One back stack: the browser history.** Every destination is a hash
  route (`src/router.ts`, no framework); a tap on the navigation adds an
  entry, the browser's back button and the system back gesture go back.
  There is no second stack and no in-app back button at this level.
  **Test:** `test/router.test.ts`, `e2e/smoke.mjs` (back returns to
  Ratios).
- **Three destinations** since 2026-11-22
  ([decision](decisions/cook-screen.md), issue 44; four with Start
  before): **Cook** (German Kochen), **Notebook** (Notizbuch) and
  **Ratios** (Verhältnisse), in that order (`NAV_ENTRIES` in
  `src/router.ts`). A route belongs to one of them (`navEntryFor`): Cook
  holds the one list of dishes, the finder from one ingredient and the stock
  (`#/cook…`, `#/stock…`), with no parts and no views at the top; the
  Notebook holds Components and Dishes (own and shipped components, the own
  dishes, for editing and building on), two parts shown as a row of two equal
  links at the top of their lists (`src/screens/section-tabs.ts`). A dish
  screen with its cooking mode, own (`#/dishes/<id>`) or shipped
  (`#/classic/<id>`, `#/classic/<id>/cook`), stands under the destination it
  was opened from (issue 54): from Cook's list Cook stays marked, from the
  Notebook's Dishes the Notebook, so the bar does not jump under the thumb. The
  shell notes it in the history entry's state (`navFrom`), so a reload and
  the browser's back keep it, and a link from one dish screen to another
  passes it on. Opened by address as the first screen of the page, with no
  note, a shipped dish stands under Cook and an own dish under the Notebook,
  where its "Back to the list" leads; that default is noted too, so back to
  it from another destination does not take that one.
  The empty address and any
  unknown one open Cook (`DEFAULT_ROUTE`). The old routes keep working,
  links, bookmarks and tests included, each replaced without a new history
  entry: `#/start` opens Cook, `#/cook/use-up` opens Cook in the order "Use
  up first", `#/classics` and `#/classics/<country>` open Cook with the
  shipped dishes chosen; `#/components`, `#/dishes`, `#/stock`, `#/stock/add`,
  `#/stock/<id>/edit`, `#/cook/<id>/with` and `#/settings` are as before. The
  Notebook entry opened on Components (Mine opens on My dishes since 2026-12-23).
- **The header is the frame's** (`@nexumia-de/hospes/frame`, [frame](../../../packages/host/docs/frame.md);
  issue 49, step 3 of the [shared shell](../../../docs/decisions/shared-shell.md)): on every page it
  shows the page's title (the one `<h1>` of the page; the app's name is not in it, only in the document
  title), a small line under it where a page has one (a dish's name in its own language), the way back
  as an arrow on the left on every subpage, and on the right the actions of the page (the favourite
  star of a dish), the sync icon and the gear. The body has no heading of its own and no "Back to
  …" link. A screen draws only its content and says its head to the shell through `pageHead`
  (`src/shell/page-head.ts`: title, subtitle, back, actions); the shell puts it into the header
  (`src/shell/frame.ts`) and into the document title. A screen whose title changes after the first
  draw (a dish's name once the catalogue is read) keeps the function `pageHead` gives back; a call
  from a screen that has been left is ignored. The header is drawn again with every redraw of the
  screen (the notebook or the stock changed); the title, arrow or action that had the focus keeps it,
  by its place in the header (`e2e/stock.mjs`). The back arrow is a link with the name it had as a
  link in the body ("Back to the list", "All components", "Back to the recipe"); a page opened from a
  list goes back in the history instead of following the link (`history` in the head, so the list
  keeps its filter and its place), and the arrow of a page that has the list beside it from 720 px
  is not shown there. **Test:** `e2e/navigation.mjs`, `e2e/dish-browse.mjs`, `e2e/list-place.mjs`.
- **The sync icon** in the header says how the stock of the used space is kept in step (hospes
  `createSyncIndicator`, the words are `strings.stock.status`, English and German): on Cook, the stock
  screens, a dish's page (shipped or own: what is ready in stock is not cooked again), cooking a dish
  or component and the dish by chance, not on the others; a failure adds the slim banner with Retry,
  which runs a cycle. A tap says the details in a toast; on this device only the toast offers
  **Set up sync**, which opens Household's Connect a storage for the used space (issue 97). The
  Stock screen has no status line of its own any more; it still names the space and leads to the
  Household app. **Test:** `e2e/stock.mjs` (the icon says "On this device only", its toast offers
  only "Set up sync" and opens `#/spaces/<id>/connect`, it is on an own dish and not on Ratios); not proved: a failing storage in a browser check (`test/stock-sync.test.ts` runs the cycle).
- **Settings is the gear** at the right end of the header, a 44 px target
  named for assistive technology ("Settings", "Einstellungen") and marked
  `aria-current` on the Settings screen; it is the last stop of the header, the first on a page
  with no back arrow and no sync icon (after the skip link).
  It is there on every screen at every width (until issue 50 Settings was the last entry of the
  rail from 720 px).
- **Every former destination is at most two taps from Cook**: Ratios,
  Components, the stock and Settings one, Dishes two; "Use up first" is a
  choice of Cook's order. The stock is two taps from every screen (Cook,
  then "Stock"). **Test:** `e2e/navigation.mjs`.
- **Phone first.** Below 720 px width a bottom navigation bar with icon
  and label; from 720 px a side navigation with the same three destinations and
  Settings at its bottom ([design](design.md#layout-and-breakpoints)).
  Both are the same `<nav aria-label="Main">`. Each label is one word on one
  line at 320 and 360 px, in the default and in a wide font. **Test:**
  `e2e/smoke.mjs` at 320, 360 and 1000 px, `e2e/navigation.mjs`.
- **Landmarks:** one `<header>`, one `<nav>` with a label, one `<main>`;
  the current destination has `aria-current="page"`. A skip link ("Skip
  to content") is the first focusable element. The document title is
  "<screen> - Cook's Workbench". **Test:** `e2e/smoke.mjs`.
- **Focus on navigation.** When the user navigates forward, focus moves to the
  title in the header (the page's `<h1>`, `tabindex="-1"`), so a screen reader announces
  the new screen; on the way back see the next point. When the page first loads or reloads, nothing is
  focused: no text field is focused when a screen opens. **Test:**
  `e2e/smoke.mjs`.
- **The place on the way back** (since 2026-11-24). A screen reached
  forward (a link, the navigation, an address) starts at its top with its
  heading focused, as above. A screen reached again through the history
  (the browser's back or forward, "Back to the list", which is the
  browser's back) stands where it was left, with the same scroll. The
  focus:
  - **left by a link of the screen** (a row of a list, "Cook step by
    step"): that link, scrolled into the middle of the band between the
    header and the bottom bar when the old scroll would hide it; when it
    is gone, the link that now stands nearest to where it stood. Only a
    link that navigates within the app counts: the main button, no
    modifier key, no `target` (a source opened in a new tab is not the way
    out), and only when the navigation that follows goes to its address
    (a button pressed after it is not);
  - **left another way** (the navigation, a button, the browser's back or
    forward): the page is not moved from the old scroll, and the focus
    goes to the heading when it is in view, else to the link the screen
    was left by earlier when that is in view (back, forward and back again
    leave the row focused), else to the first link in view (a button or a
    summary where no link is, such as the portions of a dish scrolled to
    its ingredients; never a form field), so that the next Tab goes on
    from where the user looks and not from the top of the page; the
    heading when nothing is in view.

  A screen that draws parts of itself again just after it is shown (the
  catalogue read: the dish screen, Cook's list) keeps the focus given
  (for a second or until the next key or tap). The shell sets
  `history.scrollRestoration` to `manual`: Chromium otherwise applies its
  own scroll of the entry being entered before `hashchange`, while the old
  screen is still up, and the place of the screen left was noted wrong.
  The header (with the sync banner) stays above main at every width; from 720 px the rail
  stands beside it and covers none of main, so the band ends at the bottom of the window there.
  The place lives in memory for
  the page, keyed by an id the shell writes into the history entry's state
  (`culinaScreen`, beside the mark of `list-return.ts`); nothing is
  written to the notebook or to localStorage, and after a reload the way
  back starts at the top again. This covers Cook's list, the Notebook's
  Components and Dishes and every other screen alike (`src/shell/place.ts`,
  the pure part; `show` in `src/shell/shell.ts`). The shell is Culina's
  own; the sister apps are not touched. **Test:** `test/shell-place.test.ts`
  (the link followed is focused again, also when it moved; the nearest
  link when it is gone; none when nothing was followed (the control); the
  scroll kept while the link is in view (the control), else the link in
  the middle; the band at 360 and at 1000 px; left another way, the link
  of earlier in view, else the first link in view, the heading at the top
  (the control); the id kept beside the state), `e2e/list-place.mjs` (Cook,
  see [Cook](#cook); back, forward and back again; back after the
  navigation; "Cook step by step" opened in a new tab; a component far
  down the Notebook's Components and the browser's back; the controls:
  the Notebook and Cook from the navigation start at the top with the
  heading focused). The side layout at 1000 px was looked at by a reviewer
  (list to dish and back; one dish to another through the side list, then
  back) and works; no browser check pins it. Not proved: the Notebook's
  Dishes in a browser check (an empty notebook has no rows there; it is
  the same list code as Components), a screen reader, a real phone,
  scrolling by touch, Safari and Firefox (which do not focus a link on a
  click; the shell notes the click itself).

- **Sub-paths.** All URLs are relative, so the app works under a
  sub-path; `e2e/smoke.mjs` runs the offline check under `/apps/cook/`.

# Interaction rules

- **Touch targets at least 44 x 44 px** for everything tappable
  (navigation links, ratio rows, fields, selects, summaries, radio rows).
  **Test:** `e2e/smoke.mjs`, `e2e/ratios.mjs`.
- **No hover-only affordance.** Nothing appears or changes meaning on
  hover. **Test:** `test/tokens-only.test.ts` (no `:hover` in any stylesheet).
- **Keyboard.** Everything works with the keyboard: Tab order follows the
  reading order (skip link, navigation, content), Enter follows a link,
  Space and Enter work on the theme and language buttons, the focus ring is
  always visible ([design](design.md#layout-and-breakpoints)); focus order
  and visible focus are WCAG 2.4.3 and 2.4.7[^wcag].
  **Test:** `e2e/smoke.mjs` (Tab to the skip link, ring on the
  first stop, which is the gear on a phone, Enter navigates and focuses the heading).
  After a change of screen the title in the header takes focus for screen readers. A heading is not
  a control: the frame's title shows no ring (`.fr-title:focus`), after a tap and after a key alike
  (until 2026-12-06 the page's heading showed one after a key). The shell still keeps the last kind
  of input (key or pointer), for the hand-over's sentence (`focus-quiet`, `hand-over/session.ts`).
  **Test:** `e2e/german.mjs` (no ring after a tap, none after Enter).
- **Names.** Every link, button, input and summary has an accessible
  name; icons are decorative. **Test:** `e2e/smoke.mjs`.
- **Texts for the experienced cook.** Short, no tutorials; guidance only
  in a collapsible `<details>`, closed by default. **Test:**
  `test/strings.test.ts`.
- **Theme.** Chosen on Settings, applied at once, kept on the device,
  applied before the first paint on the next visit
  ([design](design.md#themes)). **Test:** `e2e/smoke.mjs`,
  `test/prefs.test.ts`.

## Toast and Undo

One quiet message at a time, the frame's toast (hospes `createToaster`, reached from any screen
through `src/shell/toast.ts`), above the bottom navigation on a phone and over the page beside
the rail from 720 px, with an optional action such as "Undo". **It goes by itself after 5 seconds,
8 seconds with Undo** (the same in every app; until 2026-12-06 Culina's own took 10 seconds), it
stays while focus is in it, **and it goes when the user goes to another screen** (the shell dismisses it on every navigation; a navigation within half a second of
the toast belongs to the action that showed it, such as Save followed by the opened record, and
keeps it). It also goes, however new, when another space is chosen on the Stock screen. Undo after that is gone, as the [import](#the-import-screen) text says for a
reload. While a toast shows, the page has room under its last row (`--toast-space` on the
root, the bottom padding of the main area), so the toast never covers the last row of a list.
**Test:** `e2e/stock.mjs`.

# States

| State   | Behaviour                                                                                                                                                                                                                                                                                      |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Empty   | Components, Dishes and Ratios: an empty search is one quiet line; a list without a detail (desktop) says to choose one. An empty notebook invites ("Add a component", "Add example data"). An open dish slot is an invitation, never an error.                                                 |
| Error   | The shell has no network and no data to fail on. One error exists: the theme cannot be stored (private mode, blocked storage, full). The choice then applies until the page closes and Settings says so in a `role="status"` line. **Test:** `test/prefs.test.ts` (the write reports `false`). |
| Offline | The whole app is precached: every screen, the stylesheet, the icons and the manifest work without a connection and there is no offline banner, since nothing needs the network. **Test:** `e2e/smoke.mjs` (offline reload renders and navigates).                                              |

# Export and import

Issue #18. Engine rules: [exchange](exchange.md). Code: `src/exchange/` (logic, no DOM),
`src/screens/settings-data.ts`, `src/screens/import/`, `src/shell/backup-banner.ts`,
`src/store/bulk.ts`. **Test:** `e2e/export-import.mjs`, `e2e/erase-device.mjs`, `e2e/cooklang-flow.mjs`,
`test/backup-round-trip.test.ts`, `test/backup-erase.test.ts`, `test/reminder.test.ts`, `test/cook-model.test.ts`, `test/store-bulk.test.ts`,
`test/router-import.test.ts`. Screenshots: `docs/screenshots/import-*`, `settings-*`,
`backup-banner-360x720-light.png`.

## Settings, Your data

Export everything, Import from a file (`#/settings/import`), what the file does not hold, the date
of the last export, the reminder period, and "Erase everything on this device". **Export** hands
the browser one file, `cooks-notebook-YYYY-MM-DD.json` (no name, no time of day), format 4, built
by the engine from the store's live records: every version, tasting note and ingredient, the
skill state (techniques marked as learned, and marks taken back) and the day each own dish was
last cooked (since format 4, [the date a dish was cooked](#the-date-a-dish-was-cooked)); not drafts, not tombstones. It
makes no request. Nothing to export gives a quiet sentence. Two quiet lines under the hint say what
is not in the file: "Not in the file: the stock of “Home”, kept with the household's other apps."
(the used space's name; without a space "kept in a space") and "Nor are unsaved drafts and the
settings of this device." Why the stock is not in it: [exchange](exchange.md#versions).

**What holds user data, and what the file does with it** (checked 2026-11-21):

| Where                                                                                                                                                  | In the file         | Import                                                 | Erase on this device                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------- | ------------------------------------------------------ | ------------------------------------------ |
| IndexedDB `culina`: `ingredients`, `templates`, `components`, `dishes`, `affinities`, `tastings`                                                       | yes                 | merge or replace                                       | yes                                        |
| IndexedDB `culina`: `skills`                                                                                                                           | yes, since format 3 | merge or replace; a format 1 or 2 file leaves it as is | yes                                        |
| IndexedDB `culina`: `cooked`                                                                                                                           | yes, since format 4 | merge or replace; a format 1 to 3 file leaves it as is | yes                                        |
| IndexedDB `culina`: `drafts`                                                                                                                           | no                  | no                                                     | yes                                        |
| IndexedDB `culina`: `stock` (old items waiting for their move into a space), `backup` (migration data)                                                 | no                  | no                                                     | yes                                        |
| IndexedDB `domus`: collections `stock` and `list` of each space, the spaces themselves (shared with Mixtura, Emptio and the Household app)             | no                  | no (a format 1 file's stock is left out and counted)   | no: removed in the Household app           |
| localStorage `culina.theme`, `culina.lang`, `culina.dishes`, `culina.cook`, `culina.space`, `culina.lastExport`, `culina.reminderDays`, `culina.debug` | no                  | no                                                     | yes (every key that starts with `culina.`) |

**Test:** `test/backup-round-trip.test.ts` (export, a fresh database, "Merge now", every record
and the skill state compared; replace with format 3 and format 2; a differing mark is a
conflict), `e2e/export-import.mjs` (the same in a browser, the tester's steps, and a format 2
file). Not proved: fake-indexeddb in the unit test; the browser check clears IndexedDB through the
developer protocol on one device in Chromium.

## Erase everything on this device

A button under "Your data". It asks first with an inline row (never a dialog) that names what goes,
with counts: "Erase from this device: 24 ingredients, 8 component versions, 5 dish versions, 3
tasting notes, 1 skill marks, 2 unsaved drafts, this app's settings (theme, language, filters,
reminder)?" (only what is there; nothing there gives one quiet sentence). When a space is used, two
quiet lines say "The stock of “Home” stays: it is shared with the household's other apps." and
"To remove it from this device, remove the space in the Household app.", with a link to the space
there (`../#/spaces/<id>`). Then "Export first" (the export as above; the question stays open),
"Erase everything" and "Cancel". There is no Undo, hence the export offered first. The button and
"Erase everything" are the only ones drawn in `--danger` (outlined, then filled; issue 56,
[design](design.md#danger-erasing-only)).

The erase empties every object store of Culina's database `culina` except `meta` in one
transaction (every record and version, the skill state, drafts, old stock items, the migration
backup; no tombstones: nothing of the notebook is synced today), removes every localStorage key
that starts with `culina.`, and starts the app again at `#/cook` (a reload; `#/start` before 2026-11-22), so the app is as on
a first start: empty notebook, default theme and language, no filter, no export date.

**The stock is left out on purpose.** It is the collection `stock` of a space in the database
`domus` that Mixtura, Emptio and the Household app share on this origin. Removing Culina's view of
it would remove Mixtura's on this device too; writing removal markers would remove it for the
whole household at the next cycle; deleting rows without markers would bring them back from the
storage at the next cycle, and the host's `removeSpace` is not safe while a loop runs
([sync orderings](../../../packages/host/docs/sync-orderings.md), "A space is removed while its loop
is still running": not handled). Removing a space from this device is the Household app's.

Not handled: a second open tab of Culina keeps its notebook in memory until it is reloaded, and a
save there writes that record again. When the notebook is synced one day (the library of the
[sync decision](decisions/sync.md)), the erase must be decided again: rows deleted without
markers would come back from the storage, which may be what "this device only" wants.

**Code:** `src/exchange/erase.ts`, `Store.eraseAll` (`src/store/repository.ts`),
`src/screens/settings-data.ts`. **Test:** `test/backup-erase.test.ts` (counts; every row of the
own database, drafts and `culina.` keys gone, other apps' keys and the stock of the space and the
space itself kept; the next start is empty), `e2e/erase-device.mjs` (run from
`e2e/export-import.mjs`: the button's computed colour is `--danger` and Export's is not, question
with counts, Export first, Cancel, erase, reload at `#/cook`, default theme, stock untouched),
`test/danger-only-erase.test.ts` (no other class or rule uses `--danger`). Not proved: fake-indexeddb and a memory store for `domus` in the
unit test; one tab; Chromium only; the German texts were not seen in a browser.

## Backup reminder

The date of the last export is kept in `localStorage` (`culina.lastExport`) with the period the
user chose (`culina.reminderDays`: Never, 7, 14, **30 (default)**, 90 days). A quiet line above the
screen (never a dialog) shows only when the notebook has changes that no export holds (some
row's `updatedAt`, tombstones included, is later than the last export) **and** the period has
passed since the last export, or, with no export yet, since the oldest change (the skill state
counts since format 3, the cooking dates since format 4). Text: "Your notebook
has changes that are in no export yet." / "... The last export was N days ago." with "Export now"
(links to Settings) and "Not now" (hides it until the app is reopened). Exporting hides it.
**Test:** `test/reminder.test.ts`; `e2e/export-import.mjs` injects the clock with
`?e2e-now=<instant>` (`src/store/e2e-clock.ts`, inert without the query) instead of waiting.

## The import screen

`#/settings/import`: choose a file; `.cook` files go to the Cooklang step, everything else is read
as an export file. A file that cannot be used (not JSON, not an export, a record that does not fit
its schema, a repeated id, a newer version) ends in one quiet sentence plus "Nothing was changed."
and **never touches stored data** (the engine returns no records and nothing is written before
the user confirms). Older versions are migrated by the export migration chain
([versions](exchange.md#versions)): a format 1 file's stock is left out and counted; a format 1 or 2
file holds no skill state, and the summary says "The file is from an older version and holds no
skill marks; the skills marked as learned here stay." ("replace everything" then leaves the skill
state as it is). In the same way a file older than format 4 holds no cooking dates:
"The file is from an older version and holds no cooking dates; the dates kept here stay."
(German "Die Datei ist älter und enthält keine Kochdaten; die hier vermerkten bleiben."), and
"replace everything" leaves the days of the dishes it keeps; the summary counts them as "cooking dates" and
labels one with its day and the dish's name where the notebook has the dish (`test/backup-cooked.test.ts`). The summary counts skill records as "skill marks"; a skill conflict is labelled
with the technique's name.

**JSON files.** The summary lists counts per entity. Then:

- **Merge** (default). By id: records the notebook does not have are added, identical ones are
  left, records with the same id and other content are listed as conflicts, and the user picks
  "Keep mine" or "Take the file's" per conflict or "for all". **Newer wins is never assumed.**
  A component or dish version record is immutable ([data model](data-model.md#version)): such a
  conflict offers no choice, the notebook's record stays, and tasting notes of the file that
  belong to that version are left out and counted. A record removed here earlier is added again.
- **Ingredients that may be here already.** A file ingredient whose id the notebook does not know but
  whose name it does (`matchIngredients`: same name ignoring case, spacing and plural, or sharing
  all words with one) is listed with the exact match preselected (never a close one) and
  "Add as a new ingredient"; a chosen match makes the file's lines, slots, stock, parent links and
  pairings point at the notebook's ingredient and no duplicate is created. The candidate list
  comes from one function, `candidateIngredients()` in `src/exchange/candidates.ts` (the
  notebook's ingredients; the Cooklang step adds the catalogue's, see below).
- **Replace everything.** Asks first with an inline row ("Replace the N records here with the M
  records of the file?"), then writes the file's records and gives the others a tombstone.
- Both act at once with an **Undo** toast (8 s): the previous version of every touched record is
  put back, a record that was new is removed, other records are left alone. Deviation: the
  store's `backup` object store is cleared at every open and only holds migration data, so Undo
  keeps what it needs in memory; after the toast or a reload it is gone (hence the question before
  "replace").

**Recipe from an AI** ([decision](decisions/ai-prompt-import.md), issue 40, built 2026-11-22
and 2026-11-23). Below the file button: **Copy AI prompt** copies a prompt in the app's language,
generated from the import format's schema ([exchange](exchange.md#the-recipe-import-format)): the
fields, the roles, the units Culina reads, "mark every amount you guessed" and "copy no text
beyond what the recipe states", and an example. It is also shown read-only, so it can be selected
when the clipboard is refused ("The prompt could not be copied; select it below and copy it.").
The user pastes the answer into **Answer of the AI** and presses **Read the answer**; a saved
answer can also be chosen as a `.json` file with the file button (a JSON file in the format
`culina-recipes` goes to this step, any other JSON file is read as an export). An empty field says
"Paste the answer first."; a text that does not start with `{` (after a Markdown code fence,
which is taken off) goes through the Cooklang step below like a `.cook` file named "Pasted recipe",
as the first prompt asked; a line under the field says so ("A Cooklang text can be pasted here
too, and a .cook file chosen with the file button above."). No model runs in the app and nothing
is sent anywhere. An answer longer than 1,000,000 characters is refused with one sentence before
it is read.

- **Refused answers.** JSON that cannot be read, another format, an answer the schema refuses, or
  names that point nowhere: under "What the answer cannot say this way" one sentence per error,
  naming its place ("Recipe 1 (Pancakes), component 1 (Batter), line 1: "ingredient" is needed.",
  "Recipe 1 (Pancakes), slot 2: the alternative "Jam" is not a component of the recipe."), the hint
  to ask the AI for a correction, and "Nothing was changed." Nothing is stored. A title or name
  from the answer is cut to 40 characters with "…" in these sentences.
- **The step** (`src/screens/import/ai-import.ts`, model `src/exchange/ai-model.ts`) reports what
  was read ("2 recipes with 7 ingredient lines read. Nothing is saved until you save.") and how
  many amounts the AI marked as guessed. Then **which ingredient each name means**, once for the
  whole answer (a name in two recipes is asked once and created once), exactly as for a Cooklang
  file (exact match preselected, close matches from the notebook and the catalogue, create new,
  file under a class, "Create a new ingredient for every name left open"). Then per recipe: what it
  becomes ("Becomes a dish with 3 components." or "Becomes a component."), its source or "The
  answer names no source.", its name, portions (a dish, prefilled from `persons`) or output weight
  in grams (a component, prefilled from a mass `yield`; another yield is named and left out of the
  field, a dish's yield goes into its note, both said in the step), and per component its name (a
  dish), its role in the dish and its lines with the per-line decisions of the Cooklang step
  (amount as written, by the ingredient's facts, weighed, or open; role). An alternative says "Alternative
  for Apple sauce: not in the dish; Swap offers it." A slot filled by an ingredient has its line
  under "Slot Garnish, filled by an ingredient".
- **Guessed amounts** carry a tag "guessed" beside the amount on their line, are counted at the
  top, keep "guessed" at the end of the stored line's note and are listed again after the save
  under "Amounts the AI guessed". A word without a readable size ("2 EL", "1 Prise") offers
  only "I weighed it" and "Leave open, keep as text" and starts open.
- **Save all recipes** is possible once every name is decided, every recipe and every component
  of a dish has a name, and the numbers are usable; it writes every recipe, the new ingredients and
  the catalogue entries chosen in **one transaction**, then an **Undo** toast ("Imported 2
  recipes.") that takes all of it back. The result lists links to the saved recipes, the guessed
  amounts and the lines left open.
- **Known loss: the source.** No component or dish record has a source field, so the recipe's
  source (`title`, `author`, `url`, `where`) is kept only as free text in the `change` of
  version 1, of the dish and of each of its components ("Imported from an AI answer; source:
  Family card, Anna, back side"); a later version has the change its author gives it. It is not
  a link and not searchable.

**Open (found on 2026-11-24, by reading the code, not run):** the prompt asks for an ingredient
slot's amount "as written, per dish" (`src/screens/import/ai-prompt.ts`) and the import stores it as
it is (`engine/src/recipes/import.ts`), but a dish reads a slot's amount per portion, so an imported
dish with stored portions counts such a slot `portions` times (200 g of rice for 4 shows 800 g), the
same defect a kept copy had ([dish characters](dish-characters.md#a-kept-copy-is-judged-like-its-shipped-dish-2026-11-24)).
Since its component slots are now added up, its nutrition shows figures from it. To fix next.

**Test:** `test/ai-import.test.ts` (fence, refusals one sentence each, names once over the answer,
guessed, roles, yields, one transaction, Undo), `test/ai-prompt.test.ts` (the prompt and the schema
agree), in the engine `test/recipes.test.ts`; browser check `e2e/ai-import-flow.mjs` (a broken
answer, two recipes with a guessed amount and an alternative, Save, Undo, layout at 360 px). Not
proved: what a real model writes for the prompt; the screen reader's reading of the step.

**Cooklang files.** Nothing is saved until the step is complete and the user presses Save.
The step shows what was read (ingredient lines, steps; cookware, timers and notes stay as words in the
steps; `=` locks are not kept) and asks, in this order:

1. Name, output weight in grams (prefilled from a mass `yield`), percent base (among the roles
   given below), and, when a component of that name exists, "A new component" or "A variation of
   ...".
2. **Which ingredient each name means**, once per name (the same name on other lines follows the
   choice). Offered: the exact match (preselected, only this), close matches (the notebook's
   ingredients first, then the shipped catalogue's, marked "From the catalogue"; the catalogue is
   loaded when the step opens, and if it cannot be loaded a quiet line says so and the notebook's
   ingredients are still offered), a component for a
   recipe reference `@./path`, "Create a new ingredient" and, when the tree knows classes of the
   matches, "File it under (optional)": a new ingredient may be filed under a close match or
   its parent class (the ingredient tree, materia's `buildTree`, parent links), so a match can be
   an ingredient or its class. Nothing is created that the user did not see; "Create a new
   ingredient for every name left open" is one button. Save waits until every name is decided.
3. **Amounts and roles per line**: as written (mass, or a volume or count Culina knows), from the
   ingredient's density or unit weight (only when it has one), "I weighed it" (grams) or "Leave open,
   keep as text". A line left open keeps the written quantity as its note and is **reported as
   unmeasured** after saving; nothing is guessed. A role is optional (lower case id).

Save writes the new ingredients and the component in one transaction as **version 1 of a new
family** (date from the clock, change "Imported from <file>", `parent` only for a variation); the
same file imported again is a new family or a variation, never an overwrite. A catalogue entry
chosen for a name (or as the class to file a new ingredient under) is copied into the notebook
with its parent chain in that save, and the lines point at the copy; Undo takes
the copies back too. Nothing is copied for a name left unconfirmed or when the step is left.
**The copies are written in the same transaction as the import** (since 2026-11-23): a save the
store refuses leaves none of them behind. Before, they were saved one by one ahead of the import,
so a refused save left them in the notebook (pinned by "a save the store refuses leaves no
catalogue entry behind" in `test/import-catalogue.test.ts`, which fails on the earlier code with 3
entries left).
A toast offers Undo.
**Test:** `test/import-catalogue.test.ts`, `e2e/import-catalogue.mjs` (empty notebook, offline).

**A file with sections** (`= Teig`, `== Soße ==`; issue 41,
[decision](decisions/ai-prompt-import.md), point 6) **becomes a dish** of one component per
section with ingredient lines ([exchange](exchange.md#cooklang) has the rule for every part and
why). The step says so under what was read ("The file has sections: it becomes a dish of 2
components.") and changes as follows:

1. Name of the dish (prefilled from `title`, else the file name), **Portions (optional)**
   (prefilled from the leading whole number of `servings`; a whole number above 0 or empty), and,
   when a dish of that name exists, "A new dish" or "A variation of ...". No output weight and no
   percent base for the dish.
2. Which ingredient each name means: unchanged, once per name for the whole file.
3. **Components of the dish**, one block per part in file order, headed by where it comes from
   ("From the section Teig", "Before the first section", "From a section without a name"). A part
   with lines has the component's **name** (prefilled with the section's name; text before the
   first section with the file's title), its **Role in the dish** (the dish roles, prefilled
   "Main element", so nothing is left unset; the cook changes it), its own **percent base** among
   the roles of its lines, and then its lines with the same amount and role decisions as above.
   Two parts that would get the same name ("= Teig" twice, or a section named like the file) are
   named apart, "Teig (2)", since two components of one dish with one name cannot be told apart
   and their Cooklang export would write one file stem for both; the fields stay editable, and a
   name the cook types is not checked again.
   A part without lines says what it becomes: "No ingredients: becomes the note of the dish."
   (before the first section), followed by the note's text in quotes on one line (cut at a word
   after 160 characters with "…"), or "No ingredients: its 2 steps and 1 note become part of the
   assembly of the dish." (steps and notes counted apart; each becomes one assembly step).

Save waits for every name, a name for every component, usable grams, roles and portions. It
writes the new ingredients, each component (version 1 of its own family) and the dish (version 1,
or a variation) in one transaction; the change of each is "Imported from <file>". The lines left
open are reported as for one component; "Open the dish" leads to it. **Undo** in the toast takes
back the dish, its components, the new ingredients and the adopted catalogue entries. A file
without sections is one component, as above.
**Test:** `e2e/cooklang-flow.mjs` (two sections become a dish of two components after Save, nothing
before, a component without a name blocks Save, Undo removes them, export), `test/cook-model.test.ts`,
engine vectors `parts-*` and `import-dish-*`. Screenshots: `docs/screenshots/import-cooklang-sections-360x720-light.png`, `...-1000x700-light.png`.

## Cooklang export

A component's detail has "Export as Cooklang": one `.cook` file for the shown version, with its
method and its steps; one quiet
sentence says what it cannot carry ([decision](decisions/cooklang.md#what-is-lost): ratios and
percentages, roles, states, version history, other tasting notes, step characters that would read
as markup).

An own dish's detail has "Export as Cooklang" too (`dishDetail`; a shipped dish is drawn by
`classicScreen` and has no such button, a kept copy is an own dish and has it): **one file for the dish**, one section per
slot (a component's lines and steps; its current version, as the dish shows it), the dish's note
before the first section and its assembly under "Assembly" ("Zusammenbau"). The sentence adds
what a dish loses: how much of each component the dish takes and optional roles, the output
weights of the components, course, cuisine and the correction of the characters
([exchange](exchange.md#cooklang)). Read back, the file gives a dish with the same components,
lines, note and assembly steps, minus what is listed as lost.

**Text:** `strings.importing`, `strings.backup`, `strings.settings`, `strings.cooklang`.

# Local store

The app keeps what the user enters in IndexedDB ([data model](data-model.md#storage-and-migrations));
the editors write ([editor](#editor)). Its own database is `culina`; the stock lives in the
database `domus` that the household's apps share ([stock](#stock)). Which of them the export file
holds and what "Erase everything on this device" removes: [Settings, Your data](#settings-your-data). Settings shows one quiet line about it, read with
`navigator.storage.persisted()` (the request is made when the user first
saves something):

| State       | Settings line                                         |
| ----------- | ----------------------------------------------------- |
| persistent  | Storage: kept by the browser                          |
| best-effort | Storage: the browser may clear it when space runs low |
| unsupported | Storage: not reported by this browser                 |

**Test:** `e2e/store.mjs`, `test/store-persistence.test.ts`.

Texts for the store's errors (`strings.store`, shown by the editing
screens; none says a recipe is wrong):

| Code               | Text                                                                              |
| ------------------ | --------------------------------------------------------------------------------- |
| `unavailable`      | This browser cannot keep data here. Private browsing can cause this.              |
| `quota-exceeded`   | There is no space left on this device. Free some space and try again.             |
| `newer-schema`     | Your data was saved by a newer version of this app. Update the app to open it.    |
| `migration-failed` | Your data could not be brought up to date. It is untouched and can still be read. |
| `invalid-record`   | This entry has a value that is not allowed, so it was not saved.                  |
| `not-found`        | That entry no longer exists.                                                      |

The store makes no network request. **Test:** `e2e/store.mjs` (no request
leaves the origin while records are written, read, reloaded and read after
a service worker update).

# No data leaves the device

No server, no account, no telemetry, no analytics, no web font, no CDN.
The page has a Content Security Policy (`default-src 'self'`, no inline
script or style) and the app makes no request to another origin.
**Test:** `test/manifest.test.ts` (policy, no inline code),
`e2e/smoke.mjs` (no console error, no CSP violation, no request to
another origin, on every run of the shell and the offline checks).

# Service worker

Built by `packages/app/build.mjs`: it hashes all built files into a cache
name `culina-<16 hex>` and gives `sw.js` the exact file list (every built
file except `sw.js`; `catalogue.json`, `classics.json`, `pairings.json` and `pairing-links.json` among them). On `install` it precaches the list and takes over
at once (`skipWaiting`); on `activate` it deletes every cache that starts
with `culina-` and has another version, then claims the open pages. A
`GET` request of its own origin is answered from the cache, a navigation
that is not cached gets `index.html`. A stored response that a host answered
through a redirect (some hosts send `index.html` to its folder) is given out
as a new response with the same content, because a browser refuses a
redirected response for a navigation ([deployment](deployment.md#the-redirect-of-indexhtml);
**Test:** `e2e/host-redirect.mjs`). Registration (`src/sw-register.ts`)
only happens over `http:` or `https:` and not when the page URL has
`?no-sw` (the e2e tests use it where they do not test the worker).
**Test:** `test/build.test.ts` runs the built `sw.js` against fake caches
(precache list equals the files in `dist`, old versions deleted, other
names kept), `test/sw-register.test.ts`, `e2e/smoke.mjs`.

# Installability check

`e2e/install.mjs` runs in `npm run e2e` against the built app served on
`localhost` (a secure context) and prints this table; every row must
pass. Result of the run on 2026-11-18:

| Check                              | Result                     |
| ---------------------------------- | -------------------------- |
| name and short_name                | Cook's Notebook / Notebook |
| start_url and scope                | `./` and `./`              |
| display standalone                 | standalone                 |
| theme_color and background_color   | `#faf9f6` both             |
| icon 192x192 loads                 | 200, decodes as 192x192    |
| icon 512x512 loads                 | 200, decodes as 512x512    |
| maskable icon loads                | 200, decodes as 512x512    |
| every icon answers 200 and decodes | 4 icons (3 PNG, 1 SVG)     |
| secure context (localhost)         | yes                        |
| service worker controls the page   | yes                        |
| precache holds every built file    | 9 files                    |

The unit counterpart is `test/manifest.test.ts` (required fields,
relative URLs, icons exist and have the stated PNG sizes, colours equal
the `--bg` tokens). Not checked: the install prompt itself, which
browsers show by their own rules, and the maskable icon in a real
launcher.

[^wcag]: W3C, WCAG 2.2, <https://www.w3.org/TR/WCAG22/>, read 2026-11-18.

[^mixtura]: Mixtura, `docs/behaviour.md`, [apps/mixtura](../../mixtura), read 2026-11-18; no source code was read or copied.
