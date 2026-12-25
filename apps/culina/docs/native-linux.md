---
type: Specification
title: Native Linux app
description: Cook's Workbench as a GTK 4 and libadwaita app on GJS for Phosh and the desktop (packages/linux, app id de.nexumia.Culina) - what it shares with the web app, which screens it has (Cook, the one list with the switch and the order, since 2026-11-23, in groups, a frame's choice of filling, since 2026-11-24, what a frame says, since 2026-12-23, and "Goes with" and "Cooking now", since 2026-12-22, "What I have" and "Your staples", since 2026-12-23, "What it can become", since 2026-12-24) and what version 0.1 leaves out, the ingredient list's alignment, the stock of the shown space, joining a space by invitation link, how it is built, run, released and packaged, what the checks prove and what nobody verified.
tags: [linux, gtk, libadwaita, gjs, phosh, flatpak, native]
generated: { by: claude-code, at: 2026-11-23 }
sources:
  - id: decision
    title: 'Decision: native Linux apps in GJS'
    url: ../../../docs/decisions/native-linux-gjs.md
  - id: gtk-rules
    title: 'phosh-toolkit: agent rules for Phosh GTK apps'
    url: https://github.com/nexumia-de/phosh-toolkit/blob/main/agents/gtk-app.md
  - id: mixtura
    title: 'Mixtura: native Linux app (the model this one follows)'
    url: ../../mixtura/docs/native-linux.md
  - id: platform
    title: 'gjs: platform pieces (shared with Emptio and Mixtura)'
    url: ../../../packages/gjs/docs/platform.md
---

# Native Linux app

The third native app of the repository[^decision], after Emptio's and
Mixtura's[^mixtura]: real libadwaita screens in GJS, built on 2026-11-21.
`packages/linux` (`@culina/linux`) is that app, visible name **Cook's
Notebook**, release 0.1.0. The GTK rules of the toolkit[^gtk-rules] apply
to it and to nothing else in Culina.

# What is shared

Everything but the screens. The native app bundles the engine
(`@culina/engine`), the web app's screen-free core (`@culina/app/core`),
the host package and the web app's shipped content:

| From                     | What the native app uses                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@culina/engine`         | `deriveClassic` (every amount for the portions), `classicsMakeable` (what the stock allows), `techniqueNotes`, the units and rounding                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `@culina/app/core`       | The dish view (`dishView`), the steps (`cookView`), both with a frame's last step as the pages take them (`shownOfClassic`), what a frame says (`combinationChoices`, `whyViews`, `questionViews`), the one filter over the dishes (`entryOfClassic`, `matchesFilter`, `offeredBy`, `parseDishFilter`, the character table, "Without shopping": `withoutShoppingOf`, `applyFillings`, `framesNow`, `hasStaples`, `outStapleOf`), Cook's one list (`dishListView`, `readyKeysOf`, `useUpFrom`, `useUpNote`, `useUpWords`, `parseCookList`) and its groups (`groupRows`), a frame's choice of filling (`asChosen`, `fillingChoices`, `chooseFilling`, `roleLabel`), "Goes with" and "Cooking now" (`goesWith`, `pairingLinesOf`, `rankPan`, `offeredIngredients`, `listedRows`, `partsOf`, the pan's draft edits, `stageText`, `tasteView`, `needText`, `needsSummary`, `stapleIds`, the readers of the pairing data), "What it can become" (`panDishesSteps`, `inSlices`, `lacksLine`, `assumedStaples`), the readers of `classics.json` and the catalogue, the stock space (`createStockSpace`, the edits that tick and untick), the web app's texts (`strings`) |
| `make-classics.mjs`      | The shipped content (the 48 dishes, the techniques, handling rules and substitutes): the web app's own `classics.json`, compiled into the bundle at build time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| the ingredient catalogue | `ingredient-catalogue.json` (USDA FoodData Central, German names), compiled in                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| the pairing data         | `flavour-pairings.json` (FlavorDB, CC BY-NC-SA 3.0) and `flavour-links.json` (its links to the catalogue), the web app's files, compiled in as text and read with the web app's readers on first use (since 2026-12-22)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `@nexumia-de/hospes`     | Spaces, the file store, the collection loop                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `@nexumia-de/gjs`        | What GJS lacks, joining by link, the preferences file, the build and the checks; new for this app: `language` (the device's language, see below) and `texts` (the texts the three native apps have in common)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

`@culina/app/core` (`packages/app/src/core.ts`) is new: the files it
exports were in the web app already and have no DOM. For issue 25 two
pieces of the web screens moved where both shells read them: which rows
"Cooking now" lists and its sections (`src/cooking/sections.ts`, since issue
210 with the groups by role in `src/cooking/role-groups.ts`; out of
`screens/cook/cooking-now.ts` and `cooking-rows.ts`) and the words of
"What it may still need" (`src/taste/words.ts`, out of
`screens/editor/taste-needs.ts`); the web screens call them and behave
as before. The one change in
the web code is `shared-stock/items.ts` (`itemsFromRecords`), taken out of
`notebook/stock.ts`, which now calls it with its own resolver, so the web
screens behave as before. `src/session.ts` of the native package joins
these pieces (the shown space, the stock, what it allows, ticking, the
filters) and imports no `gi://`, so Node tests run it; that the tests
import the core in plain Node also shows that it needs no DOM.

**The language.** The web code chooses its texts and the decimal mark once,
when its modules load, from `navigator.languages`. GJS has no `navigator`,
so `@nexumia-de/gjs/language` defines one from the device's locale and is
imported first in `main.ts` (a bundle evaluates its modules in import
order). The app's own texts follow the same rule, English or German; the
web app's choice "English, German or follow the device" is not offered
here, the device decides.

# Screens

One `AdwNavigationView` in one window; every page opened from another is
pushed, so swiping back works. Texts are English and German. The names of
dishes, ingredients and notes come in both languages from the data.

- **Cook** (German "Kochen"; since 2026-11-23, issue 44, as the web app's
  Cook screen, [decision](decisions/cook-screen.md)): the first page,
  titled **Dishes** (German "Gerichte") since 2026-12-23, issue 259: the
  web app's title of the page with this list (`strings.cook.listTitle`).
  **Today** stays the web app's name of the page with today's ideas, which
  are not here.
  Every dish in one list (the number of dishes is the title above it), by
  name in the web app's groups (since 2026-11-24, see
  [Cook's list](#cooks-list)), each with its course, its cuisine and
  whether it has meat or fish, under one boxed list of three rows: the filter **What you feel
  like** (see [the filter](#the-filter-over-the-dishes)), a switch row
  **Only with what I have** and a combo row **Order** (**By name**, **Use
  up first**); see [Cook's list](#cooks-list). The bottom bar has
  **What I have** (since 2026-12-23, issue 228; Cooking now before), the
  filled button since issue 259, and **Stock**, the inventory the daily
  way to a dish does without, a plain one; only while the list is empty
  because nothing is ticked in the stock is Stock the filled one. The header's subtitle is the shown space and its
  sync status. Start and **What can I cook** are gone; the cuisine is the
  way to one country.
- **Dish**: the name, the original name, a portions stepper (minus and
  plus, 44 px, 1 to 99, default 2), the ingredients per component and, where
  something is left for it, for the dish
  ([no part twice](behaviour.md#no-part-twice); an optional part says so in its
  heading, "Fresh tomato salsa · optional"; a dish of a single list has no
  heading) with the amounts for those portions (the engine's numbers,
  rounded once for display), for a frame **Choose what goes in** (see
  [a choice of filling](#a-choice-of-filling)) and
  [what it says](#what-a-frame-says), the method, and **Source** (author, title,
  year, place, licence where there is one, the link, the persons the
  source states or the number we took, how it was checked, and the remarks
  on the source). **Cook step by step** is in the bottom bar. The header
  keeps the subtitle (course, with or without meat) and shows the name
  only once the page's own title has scrolled out of view: before, it
  repeated the name cut off at 360 px right above it in full (issue 103). Under the name,
  since 2026-12-04, the quiet line **In season now: Asparagus, Peas**
  with "The app's judgement, for Germany." under it
  ([the web app's rules](behaviour.md#in-season): the season table, the
  month of the app's clock, an optional line not counted, nothing when
  nothing is harvested); `CULINA_TODAY=YYYY-MM-DD` fixes the day for checks
  and screenshots (a day that cannot be, such as month 13, is ignored).
- **Goes with** on the dish page (since 2026-12-22, issue 25), above
  **Source**, as the web app's "Goes with"
  ([behaviour](behaviour.md)): two closed expander rows, **Proven
  together** (the project's kitchen table; that it is the app's
  judgement, written by a model, is said inside the opened row, never on
  the closed one) and **From the flavour data** (FlavorDB), each listing the ingredients
  the dish does not have with what of the dish they go with; under the
  second the hint, the limits and the source with its licence. The
  ranking is the web app's `goesWith`; the pairing data is read the first
  time a row is opened (a "Loading" row until then), not at start.
- **What I have** (since 2026-12-23, issue 228), pushed from Cook's bottom
  bar, so swiping back returns: the web app's
  [What I have](behaviour.md#what-i-have) with the same words, common foods
  and search order, and with [What it can become](#what-it-can-become)
  since 2026-12-24. The common foods are buttons in a `GtkFlowBox`; a tap on a search
  result ticks it, empties the field and keeps the focus there. What is
  ticked is a boxed list with a minus each; under it **Cook with these**
  pushes Cooking now with the same foods.
- **Cooking now** (since 2026-12-22, issue 25), pushed from What I have: the web app's
  [Cooking now](behaviour.md#cooking-now) without
  "Save as dish" (see below). **In the pan**: a row per ingredient in the
  order it goes in (`inStageOrder`), each with a minus that takes it out
  with a toast and Undo, and **Start over** with Undo. Under it
  [What it can become](#what-it-can-become) (since 2026-12-24) and the closed
  **What it may still need** (the taste-effect table, the hints and their
  sources). Then **What fits**: every catalogue ingredient not in the pan,
  ranked as on the web and, since 2026-12-23 (issue 210), grouped by role as
  there ([by role](behaviour.md#cooking-now), `src/cooking/role-groups.ts`):
  an expander row per role with its number of ingredients, four rows each and
  "Show N more", and **Little fit or no data** closed at the end. The switch
  row **All in one list, by fit** gives the sections **Strong fit**, **Good
  fit**, **Might work** and **Everything else** instead, eight rows each; it
  is kept in the preferences file under the web app's key
  `culina.cookingList`. Each row says its fit (by role), what in the pan it
  goes with and when it goes into the pan. With an
  empty pan the common foods stand there instead of a list. The search
  (every name, both languages, the aliases) is in the bottom bar, as on
  the stock page; what it finds is one list, alone on the page, and a tap
  on a row adds it to the pan and clears the search. "Without meat and fish" of Cook's filter holds here too. The
  pan is kept in the preferences file under `culina.cookingNow`, in the
  web app's draft format (`{ format, ids }`); nothing is written to the
  stock. The kitchen table ranks at once; the flavour data is read once
  the pan holds something and the list is drawn again (also when a kept
  pan shows only after the catalogue is read at start).
- **Cooking**: the dish as the dish page shows it, with its choice of
  filling; one step at a time with "Step 3 of 8", where it comes from,
  the text, the lines it uses with their amounts, time and temperature as
  the source gives them, a progress bar, and the note of a technique the
  first time it comes (what to watch, behind a tap why and the sources).
  Back and Next are 56 px high in a 1:2 grid in the bottom bar, "Finish"
  on the last step. The screen is kept on while the page is shown
  (`Gtk.Application.inhibit`; nobody saw it work, see below).
- **Stock** (pushed from Cook, so swiping back returns): the stock of the shown space: on top the way to
  [Your staples](#your-staples), then what else is in stock ("Other things" once there are staples) with a
  switch each, and a search over the ingredient catalogue (all names and
  aliases, in both languages, folded as in the web app; since 2026-12-24, issue 269, the food
  itself first by the web app's `searchRows`, and a row found through another name says which:
  `src/find-foods.ts`, shared with the set-up of the staples). Of a group and its kinds of the very same
  name only the group is listed, as in the web app's finder, but a kind that is in stock is
  listed under it: its switch would seem off otherwise. A switch writes
  the shared collection `stock` at once with the web app's own edits
  (`tickEdit`, `untickEdit`: fields other apps wrote survive); an untick
  offers Undo; choosing another space in the preferences takes the toast
  away.
- **Preferences**: style (Follow System, Light, Dark), the spaces with their status, which one is shown, **Leave** per space
  (asks first; [what it does](../../../packages/gjs/docs/platform.md#spaces-in-the-preferences))
  and **Create a Space** (a GitHub repository with a token, or a WebDAV
  folder; the host package's `createSpace`, as in the Household app),
  and **Join a Space** by an invitation link (made in the Household app in a browser; a token is
  asked for only when the invitation carries none).
- **About** with the support link and a legal section for the data.

The accent colour is Beet (`#a02b45`, white on it) set in the app's one
stylesheet with the shared `accentCss` ([design](design.md),
[platform](../../../packages/gjs/docs/platform.md)); every control a finger taps is at least
44 px.

## Your staples

Since 2026-12-23 (issue 143; the owner chose a page like the web app's), as
the web app's [staples](behaviour.md#stock), with its words, preselection
and edits (`src/staples.ts` joins them and is tested in Node). Two pages,
because one writes at once and the other is a draft:

- **Set up your staples** / **Change staples** (`ui/staples-setup-page.ts`),
  from the row under "Without shopping" while no staple is set up, from
  Stock, and from the page below: a check row for each of the 31 of the
  preselection, all ticked on a first visit, later the ones set up. The
  search in the bottom bar finds other foods of the catalogue, the food
  itself first (`searchRows`); a tap ticks one, puts it at the top of the list
  and empties the field. **Save** writes the whole in one change
  (`staplesEdit`), only what the cook changed since the page opened, goes back and offers one Undo. Leaving without Save
  changes nothing. Choosing another space starts the draft again.
- **Your staples** (`ui/staples-page.ts`), from Stock once there are some:
  each by name with **It's gone** or, when it is out, **It's there again**,
  each with Undo. A row keeps its place. A staple with an amount or a date is
  here too (the web app has it among the other things): the native app shows no
  details.

"It's gone" follows the web app (`markGoneIn`: on the shopping list, then
out, still a staple; back when bought there) in a shared space. **In a space
on this device only it writes no list entry** (decided by the agent): every
native app has files of its own, so no app would show that list and
"is on the shopping list" would be untrue. The page says so. The web app
writes the list there too, as Emptio on the same address reads it.

The quiet offer on the web app's Today is not here: the filter's row and Stock
are the ways to the page.

## What it can become

Since 2026-12-24 (issue 248), on What I have and on Cooking now, under what is
ticked (and under the common foods while they are offered): up to five dishes the
ticked foods and the staples allow, best first, each with what of the ticked
foods it uses (not said with one food ticked) and what it lacks, or the quiet
line that nothing uses them yet. The rule, the order, the limits and the words
are the web app's ([behaviour](behaviour.md#cooking-now), `panDishesSteps`,
`lacksLine`); `src/can-become.ts` hands it the shipped dishes, the frames as
chosen, "Without meat and fish" and the staples of the shown space, or the
preselection of "Your staples" before any is set up. There is no notebook here,
so no own dish and none marked "Not for me". Nothing is written.

- **A tap opens the dish**, a frame with the filling it was offered with
  (`applyFilling`: for as long as the app runs, never stored).
- **A tick waits for nothing.** The work runs from an idle source, in turns of
  about 30 ms (`inSlices`, the web app's own slices; four dishes a step
  instead of eight, as a turn cannot end within a step); until it is done the
  dishes of the foods before stay, and a spinner stands beside the heading.
  Another food drops it, and so does leaving the page; the page asks again when
  it is shown and something the answer hangs on changed (the foods, the
  staples, the filter, the day, a filling).
- **It takes about a third of a second for a pan** in GJS 1.80 on a desktop-class
  cloud machine: 230 to 360 ms over four pans, four rounds each, measured
  2026-12-25; the same pans took 1.7 to 2.5 s there before
  [issue 298](https://github.com/nexumia-de/domus/issues/298). The longest step fell
  from about 45 to 15 ms. Cook's question which dishes the stock allows
  (`readyKeysOf`), one pass that holds the page, fell from about 750 to 65 ms.
  Until then the ingredient tree was built again for every dish; now
  once for all steps (`classicsFinder` in the engine). The dishes are the same:
  39 pans, with and without "Without meat and fish", 50 dishes each, gave the
  same list before and after. A phone was not measured.
- **A collection of garbage is finished before the next turn**
  (`src/ui/idle.ts`), but only on a GJS before 1.81.90, which drops every
  callback between two steps of a sweep
  ([garbage collection](../../../packages/gjs/docs/platform.md#garbage-collection)):
  an idle source never comes back, and taps are lost too. The Flatpak's GJS
  does not, so the app people install collects nothing by hand (issue 297).
  On 1.80 the section stopped for good after a few pans without this. Three
  collections in ten pans, about 30 ms each. `npm run smoke` has a check
  for it (`src/become-check.ts`), run three times at once, because when a
  collection begins differs from run to run: without the fix 8 of 12 single
  runs stopped, with it none of 9 (2026-12-24). Since a pan makes far fewer
  objects (issue 298) no run of the pans alone stopped without the fix (0 of 6, and
  0 of 6 with 40 pans), so 400 turns that build the ingredient tree
  again, as the finder used to, follow the pans: without the fix 5 of 9 single
  runs stopped, with it none of 6 (2026-12-25).
- **The dishes stand in a box of their own** (`src/ui/become-list.ts`): when
  they come, only that box is drawn. What stands below it moves down, as on the
  web; a press that is on one of the older dishes just then is lost (the web
  app holds the answer back, `pressHold`).

## Cook's list

The web app's one list (`dishListView`, [behaviour](behaviour.md#cook)),
asked through `src/session.ts` (`cookView`, `cookList`, `setCookList`);
nothing of it is judged here:

- **Only with what I have** keeps the dishes whose every required line the
  stock covers today: the web app's `readyKeysOf`, the engine's
  `classicsMakeable` at threshold 0, the same question as the web app's
  switch and its random pick. With nothing ticked, the list gives way to
  "Nothing is ticked yet …"; the way to the stock is the bottom bar's
  **Stock** right below (until issue 103 the status page had a
  second button, **Tick what you have**, for the same page). The finder's own choices of the old page ("lacking at most",
  the nearest dishes) are not on Cook, as in the web app.
- **Use up first** puts the dishes that use a stock item with a use-by
  date first, in the engine's one ranking (the web app's `useUpFrom`:
  `find` at the wide threshold and `useUpMarks`), the rest by name; such a
  row adds "uses the Milk with 1 day left" and, for a dish that lacks
  lines, "lacks 2" (`useUpWords`). The dates are the ones the web app
  wrote: `itemsFromRecords` reads a record's `bestBefore` as the item's
  use-by, and the native app shows a record when its key is a catalogue
  ingredient, which is also the id the web app keeps for a catalogue food
  copied into its notebook. The native app writes no dates itself, so on a
  device whose stock only it ticked the order places nothing and the quiet
  line "No item has a use-by date yet. …" says so (the web app's text;
  the date is added on the item in the web app).
- **Show all**, beside the count or in place of an empty list, drops the
  filter's choices and "Only with what I have"; the order stays.
- Both choices are kept in the preferences file under the web app's key
  `culina.cookList` (`{ have, order }`, `parseCookList`: anything
  unreadable falls back field by field). The web app's third order "Not
  cooked for long" (2026-11-24) sorts the dishes of the notebook by the
  [day they were cooked](behaviour.md#the-date-a-dish-was-cooked); the
  native app has no notebook and no own dish, cooking a shipped dish keeps
  no day in either app, so the order has nothing to place here: it is not
  offered, and a kept `not-cooked` is read as by name (`session.cookList`,
  `test/session.test.ts`). The dish page and the end of cooking have no day
  to show for the same reason. The web app's "Favourites only" and fourth order
  "Favourites first" (2026-11-27, issue 24) are marks in the notebook, which the
  native app does not have: a kept `favourites` order is read as by name and a
  kept "Favourites only" is left out, so it cannot hide every dish
  (`session.cookList`, `session.dishFilter`, `test/session.test.ts`). Nothing of this was looked at on a screen. The finder's old key
  `culina.cook` is no longer read or written.
- The finder's answers are asked once per stock and day (the stock list is
  replaced when the records change), not on every redraw for a status.

- **Groups** (since 2026-11-24, as the web app's, [behaviour](behaviour.md#cook)):
  in the order by name the session's `cookView` also gives the rows in
  the web app's groups (`groupRows` of `src/browse/groups.ts`, unchanged):
  the frames first (**Put together**), then the courses in the web app's
  order (main course, soup, starter, side dish, sauce, breakfast, snack,
  dessert, baking). Each group is an `AdwPreferencesGroup` titled with its
  name and count, "Main course · 37 dishes"; above them an empty
  preferences group keeps the count of the whole list as its title, with
  **Show all** beside it. An empty group is not shown; with one group
  left (a course that no frame has, such as soup) and in the order **Use
  up first** the list is one group under the count, as before. In a
  course's group the line under a dish drops the course, which the title
  says; in the frames group it keeps it (`rowLine` in
  `src/dish-choices.ts`). The group names are the web app's
  (`strings.browse.groupFrames`, `groupNoCourse`, the course names).

The texts are the web app's (`strings.cook`: title, switch, order,
"Use up first", the empty state, the note).

## A choice of filling

A frame ([format](classic-format.md#a-frame)) may have slots with
alternatives (the refried beans in place of the chicken). Since
2026-11-24 the dish page and the cook page are given the dish as it is
cooked, through the session's `dish(id)`: the web app's `asChosen`
(`src/classics/choices.ts`: the cook's choices, then the engine's
`withoutAlternatives`). Under the ingredients an `AdwPreferencesGroup`
**Choose what goes in** (the web app's `fillingHeading`) holds an
`AdwComboRow` per slot with alternatives, titled with the role's name
(the web app's `roleLabel`: "Main element", "Sauce", "Starch"), listing
the recipes that can fill the slot, the one in the dish first and
selected (`session.fillings`, the web app's `fillingChoices`). Choosing
one calls the web app's `chooseFilling` and draws the page again: the
ingredients, the method, the source (the frame's parts) and the line
"with meat or fish" in the header follow the dish as chosen. The model of
a combo row is made once when the page opens, so the options keep their
places. Since 2026-12-23 a redraw fills only the parts of the page that
changed; the combo rows, the portions and the groups of
[what a frame says](#what-a-frame-says) stay in the page, so the tapped
control keeps the focus (at 1 or 99 portions, where the pressed button
turns insensitive, the other one takes it). Before, the redraw took the
combo row out while its list was closing and GTK logged criticals. **Cook step by step** reads the
same choice. `chooseFilling` takes the dish: the shipped filling clears
the choice, an id that is no recipe of the slot changes nothing (an
earlier choice stays), and a change sets the dish's step of cooking back
to the first, since the method is another one (the native cook page
starts at the first step anyway; the web app's cook screen could resume).
The choice lasts while the app runs and is not stored, as on the web;
the native app has no Keep. Nothing of the choice is written here: the
module is the web app's, exported from `@culina/app/core`.

**Cook's list follows the choice** (since 2026-11-24, as on the web,
[behaviour](behaviour.md#cook)): the session's entries are made from the
web app's `dishClassics()`, which lists a frame as chosen, and are kept
per dish while its classic is the same object; the finder's answers for
"Only with what I have" and "Use up first" are asked again when the
dishes change. `chooseFilling` tells the session's subscribers, and
Cook's list page draws again when a row's line changes (its signature
holds the line). After choosing the omelette, the set meal's row says
"without meat and fish", the filter lists it and the switch asks the
stock for the eggs, not the salmon (`test/session.test.ts` "a choice of
filling reaches Cook's list …", which fails on the session before).
Not seen on a screen: no display and no `gjs` here. The filter's lists
of characters are made once when the page is built and do not follow a
choice.

**A defect fixed with it.** Before, the dish page and the cook page read
the full base (`classics()`), so a frame with an alternative listed the
alternative's recipe among its parts with its ingredients, and its steps
in the method and while cooking (the burrito: the guacamole beside the
lime sour cream). The list on Cook was right (`dishClassics()` drops the
alternatives). Found by reading the code and a run of the web app's
`dishView` on the full burrito in Node, not on a screen.

## What a frame says

Since 2026-12-23 (issue 153), as on the web
([behaviour](behaviour.md#what-a-frame-says)), with the web app's modules:

- **Combinations that work**, at the top of "Choose what goes in": a row
  with a radio button per named combination (`combinationChoices`). A tap
  fills every slot with a choice (`chooseCombination`) and the combo rows
  under it follow; a choice by hand moves the radio button or, when the
  dish shows no named combination, turns all off (`src/ui/frame-choice.ts`).
- **What each part brings**, under the choice: a row per slot with its
  role, its sentence and its technique (`whyViews`). A row with a
  technique opens its note on a page of its own, the same note the cook
  page shows (`src/ui/technique.ts`); there are no technique pages here.
- **"Taste and adjust"** is the last step, under its own heading after the
  method and the last one while cooking, with the lines that bring its
  levers. Both pages take the dish from the session's `shown(id, portions)`,
  the web app's `shownOfClassic`, not from `cookView` alone.
- **Questions**, under the method: an expander row each with the answer
  and where it comes from (`questionViews`, `src/ui/frame-says.ts`).

## The filter over the dishes

The web app's one filter ([behaviour](behaviour.md)): the native app makes
the web app's entry of each shipped dish (`entryOfClassic`, with the
catalogue as the lookup of the character rules) and keeps those that pass
`matchesFilter`, inside `dishListView`; nothing of the rule is written
here (`src/session.ts`: `entries`, `offered`, `dishFilter`,
`setDishFilter`, `cookView`). On screen it is one
`AdwExpanderRow` **What you feel like**, closed by default, whose
subtitle names the choices made ("Anything" when none): a combo row each
for **What it is like** (the characters), **Course** and **Cuisine**,
offering only values some dish has (`offeredBy`, in the character table's,
the courses' and the countries' order) and a kept value no dish has any
more, so that it can be dropped; and a switch row each for **Without meat
and fish**, **Only with every amount given** and, since 2026-12-06 (issue
84), **Without shopping**: the dishes the staples ("always there") of the
shown space allow, asked of the web app's `withoutShoppingOf` with the
frames' fillings (`framesNow`); a frame the staples allow only with
another filling gets it as the cook's choice while the app runs
(`applyFillings`), so the row, the dish page and cooking show it
([decision](decisions/without-shopping.md)). The keys are asked before the
entries are read and kept with the other answers for one stock, day and
set of dishes (`session.cookView`, `session.dishes`). While no item of the
space is a staple, there or out (`CookView.noStaples`, the web app's
`staplesSetUp`), a row under the switches says the web app's line
"“Without shopping” needs your staples: what you always have." and leads
to the page that [sets them up](#your-staples) (since 2026-12-23, issue
143). The texts are the web
app's (`strings.browse`). There is no origin row: every dish here is a
shipped one (the notebook is not in the native app). When something is
chosen, **Show all** stands beside the list's title, and in the place of
an empty list.

The filter is kept in the preferences file under the web app's key
(`culina.dishes`, `parseDishFilter`), like the space and Cook's choices; a
change tells every open page. The finder's kept `country` and `meatFree`
of an earlier version are not read and not moved into the filter.

`src/dish-choices.ts` holds what the rows offer and say without a widget
(the choices of each list, the summary, the line under a dish) and is
tested in Node; `src/ui/dish-filter.ts` is the row.

## The ingredient list

All names stand in one column: the amount is a cell of its own in bold,
as wide as the longest amount of the list (a size group; on the dish
page one size group for all its lists, so the column is as wide in every
ingredient group, issue 103), and **a line
without an amount keeps an empty amount cell**. The web app draws such a
line as its name alone from the left edge
([design](design.md#classics-screens), `.recipe-line-bare`). The owner's
wish for consistent alignment was reported first as a decision and then
corrected to an open question; here the column is natural (an empty label
in the size group), so it was chosen. To follow the web instead, drop the
empty cell in `src/ui/lines.ts`: one line.

**A long amount is broken into lines by the app** (since 2026-12-23, issue
174; `src/amount-lines.ts`): at most 12 characters a line, a number stays
with its unit and brackets stay whole, so "¼ tsp" stands over "(0.6 ml)".
A label that wraps by itself may be given less than its natural width, row
by row, and then its name left the column; how often depended on the GTK
version. A label with its own line breaks has one width.

## One sentence without its period

The web app's texts and the content write sentences with a period; on a
native page one sentence that stands alone has none (issue 207, the
[copy rule](../../../docs/design.md#copy)). `withoutPeriod`
(`@nexumia-de/gjs/periods`) takes it off where a page draws the text, after
joining, so the period between two sentences stays. `text`, `textRow` and
`statusPage` of `src/ui/context.ts` and every toast do it; a group's
description, a subtitle and the notes of an ingredient line call it
themselves. A recipe's steps are drawn as written (`prose`, and the rows
of the method): they are its running text, not labels.

# Stock

The stock is the collection `stock` of the shown space, the same
collection Mixtura and Emptio keep ([decision](decisions/stock-in-spaces.md)).
Culina's native app shows a record when its key is an ingredient of the
shipped catalogue; the web app shows a record when its key is an
ingredient of the notebook. Culina's lemon and Mixtura's lemon are two
records, as the decision says: a bottle ticked in Drink Builder is not
"there" for the classics unless its key is a catalogue id. The native app
has no notebook, so the user's own ingredients and components of the web
app are not known to it.

Since 2026-11-24 the native app's loops keep the collection `list` in
step too, as the web app's do (the same space code), for the hand-over
of what a dish lacks to the shopping list. **The native app has no
screen for the hand-over**: the web app's dish page offers it since
2026-11-24 (second step of roadmap goal 11); the native dish page does
not, and building it there is a later step. Its spaces are in its own file store, not
in the browser's database `domus`: native Culina and web Emptio on one
machine meet only through a shared space's storage
([behaviour](behaviour.md#handing-what-a-dish-lacks-to-the-shopping-list)).

# What version 0.1 leaves out

On purpose, for the first release:

- The notebook: your own components, dishes, ratios, versions, tasting
  notes, the editor, export, import, Cooklang, the meal-prep and
  shelf-life figures. They live in the browser's own database and are not
  in a space, so the native app cannot see them.
- Nutrition per portion, the handling notes beside a step and the
  substitutes ("Instead") of the web app's dish and cooking screens.
- "I know this": the technique notes are shown the first time each comes
  in a dish and not marked as learned (there is no skills store here), so
  a note comes again in the next dish; "Keep in my notebook".
- Amounts, dates and storage places of a stock item (the native app writes
  `{ present: true }` and keeps what other apps wrote; a use-by date the
  web app wrote is read for the order "Use up first"), and "What uses
  <ingredient>".
- In "Cooking now": "Save as dish" (it needs the notebook).
- The search by name above Cook's list (the web app has one; the filter
  and the switch are here).
- The Notebook (own and shipped components and dishes for editing), and
  with it shipped components in a list.
- The choice of language (the device decides), a combined view of several
  spaces (one is shown), the Household screens.

# Build, run, checks

| Command                             | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build -w @culina/linux`    | Generates the validators, techniques and substitutes, then esbuild makes `dist/de.nexumia.Culina.js` (about 1.6 MB with the content); `gi://` stays imported                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `gjs -m dist/de.nexumia.Culina.js`  | Runs it; needs `gjs`, GTK 4, libadwaita 1.5 and the libsoup 3 typelib. `CULINA_DATA_DIR=<folder>` uses a folder of recorded data (`scripts/seed.mjs <folder> [en\|de] [staples]`; `staples` marks salt, pepper, flour, sugar, eggs and butter as always there, for "Without shopping")                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `npm test -w @culina/linux`         | The session on the real content and the shared database in memory (the filter, Cook's switch and order against the web app's `readyKeysOf` and `useUpFrom`, a `bestBefore` the web app wrote, the kept choices, the day the answers are kept for, Cook's groups, a frame as it is cooked and its choice of filling with the step set back, "Without shopping" against the web app's `withoutShoppingOf` with staples, ticks only, a staple that is out and a frame's filling), the filter's choices and words, the group headings, the texts, and "Goes with", "What I have" and "Cooking now" on the shipped files (the common foods, the pan as the web app's draft, the ranking before and after the flavour data against the web app's `rankPan` and `goesWith`, the search, "Without meat and fish" with a control, when to add, what the pan may still need, a damaged data file, a catalogue read after start; `test/cooking-now.test.ts`), "What it can become" against the web app's `panDishesOf` and when it is worked out (`test/can-become.test.ts`) ; part of `npm run check:culina` |
| `npm run smoke -w @culina/linux`    | In real GJS: the fixed vector, random bytes, the file store and two folders as two devices through sync cycles of the collection `stock` against the fake GitHub on localhost (17 checks); then "What it can become" for eight pans and 400 turns that make many objects, from the app's idle turns, none of which GJS may drop, in three runs at once (`scripts/become-check.mjs`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `npm run interact -w @culina/linux` | Drives the app through GTK's Broadway backend with Playwright and checks the data files after each step ("Goes with", "What I have", "What it can become" and "Cooking now" among them, the shared steps of the Spaces group (3 for choosing another space while a toast offers Undo, 10 to create and leave) and three at 1000 x 700, and where the ingredient names of every dish page start; screenshots at 360 x 720 and 1000 x 700 to look at); `SHOTS=<folder>` keeps a screenshot per step                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

# Releases

The version lives only in the metainfo's newest stable `<release>`;
`build.mjs` reads it for the About dialog. The first, 0.1.0 (2026-11-21),
was written by hand because the toolkit's `release.py` needs an existing
release; later ones are prepared from `changelog.d/` (`release.toml`,
`tag-prefix = "culina-v"`):

```sh
python3 ../phosh-toolkit/scripts/release.py --root apps/culina/packages/linux prepare
```

then merge, and push the tag `culina-v<version>` on the merged commit. CI
runs on that commit, and the job `culina-release` checks the tag against
the metainfo and attaches both Flatpak bundles to the GitHub Release of
the tag. phosh-apps publishes the newest such release to the shared
Flatpak repository (`flatpak.nexumia.de`; the owner adds the line
`nexumia-de/domus culina-v*` to its `apps.txt`, as for the other two). There
is no nightly app yet.

Screenshots for the store: one shot of the main page with the recorded
data of `scripts/seed.mjs`, declared in `release.toml` and taken by the
x86_64 Flatpak job from the built app ([CI for the native apps](../../../docs/development.md#ci-for-the-native-apps)).
Locally, after `npm run build -w @culina/linux`, from `packages/linux`:

```sh
node scripts/seed.mjs dist/screenshot-data en
```

```sh
python3 ../../../../phosh-toolkit/scripts/release.py --root . screenshots --out shots -- gjs -m dist/de.nexumia.Culina.js
```

# Packaging

`data/` holds the desktop file (`X-Purism-FormFactor=Workstation;Mobile;`),
the metainfo, the launcher and the symbolic icon; the icon is the web
app's `icon.svg`, installed under the app id by the manifest
(`de.nexumia.Culina.yml`: GNOME runtime, network and display only, no file
access). The licences are installed into
`/app/share/licenses/de.nexumia.Culina/<module>/`: the app, the two
crypto libraries, Ajv and fast-deep-equal (all four kept once in
`packages/gjs/licenses/`; the ingredient catalogue passes through Ajv's
validators), and `culina-data/NOTICE`, the notice of the built-in data
(USDA FoodData Central and Wikidata CC0, the named sources of the
classics, the textbooks behind the notes). CI: `culina-linux-check`,
`culina-flatpak` (x86_64 and aarch64), `culina-release`.

# What is not checked

- **The column of the ingredient names (2026-12-23, issue 174)** was
  measured in GTK 4.14 and libadwaita 1.5 through Broadway:
  `npm run interact` (`scripts/interact-columns.mjs`,
  `src/columns-check.ts`) opens the app's page of every shipped dish and
  reads from the widgets where each name starts, at 360 x 720 in English
  for two and in German for three portions and at 1000 x 700 in English.
  The step lists while cooking use the same rows and are not measured. No
  phone, no larger text size, not the GTK of the Flatpak
  (`screenshots/native-amount-column-*.png`).
- **The choice of filling by its combo row (2026-12-24, issue 220)** is
  tried by `npm run interact` (`scripts/interact-filling.mjs`) on the
  burritos, in GTK 4.14 and libadwaita 1.5 through Broadway at 360 x 720
  in English: the second sauce picked with the pointer changes the
  sauce's ingredients and nothing above them, moves the radio button of
  the combination and leaves the dish page open; Space, Up and Enter then
  choose the first sauce again, so the row kept the focus. It reads
  pixels, no text: that the new list is the guacamole's is proven in Node
  and was seen in the screenshots. Not tried: the other frames' choices
  (but the grain salad's starch, next point), the chosen sauce in the
  steps while cooking, German, 1000 x 700, a phone, a screen reader.
- **What a frame says (2026-12-23, issue 153)** was run in GTK 4.14 and
  libadwaita 1.5 through Broadway at 360 x 720 in English, light, and
  German, dark, and at 1000 x 700 (`screenshots/native-frame-*.png`).
  `npm run interact` (`scripts/interact-frame.mjs`) sees on the grain salad
  which radio button is on after a tap and after a choice by hand, that a
  part and a question open, and that cooking has nine steps; it reads no
  text. That every frame ends with "Taste and adjust" is proven in Node
  (`test/session.test.ts`). No phone, no screen reader.
- **"Your staples" (2026-12-23, issue 143)** was run in GTK 4.14 and
  libadwaita 1.5 through Broadway at 360 x 720 in English, light, and German,
  dark, and at 1000 x 700 (`screenshots/native-staples-*.png`). `npm run interact`
  (`scripts/interact-staples.mjs`) sets them up from the filter and from
  Stock and reads Save, Undo, "It's gone" and "It's there again" from the data
  files, in a space on this device only. The shared space with its list and
  "back when bought" are proven in Node (`test/staples.test.ts`), not on a
  screen and not against a real storage. No phone.

- **The search on Stock (2026-12-24, issue 269)** was run in GTK 4.14 and
  libadwaita 1.5 through Broadway at 360 x 720 in English, light, and German,
  dark, and at 1000 x 700 (`screenshots/native-stock-search-*.png`). `npm run interact`
  searches for "salt" and sees in the data file that the first row's
  switch is the salt's. The order, the other names and a kind in stock are proven in Node
  (`test/find-foods.test.ts`). No phone, no screen reader.
- **"What it can become" (2026-12-24, issue 248)** was run in GTK 4.14 and
  libadwaita 1.5 through Broadway at 360 x 720 and 1000 x 700, in English and
  German (`screenshots/native-what-i-have-*.png`,
  `native-cooking-now-*.png`). `npm run interact`
  (`scripts/interact-become.mjs`) sees that a tap that ticks draws the page
  without waiting, that the dishes come by themselves and that the first one
  opens with the filling it was offered with, not as shipped. Which dishes, in
  which order, and that newer foods drop the older work are proven in Node with
  the clock driven by hand; that every pan gets its dishes in real GJS by
  `npm run smoke`. Not proved: how long it takes on a phone and
  whether scrolling stays smooth meanwhile, a screen reader.
- **"Dishes" and the filled "What I have" (2026-12-23, issue 259)** were
  run in GTK 4.14 and libadwaita 1.5 through Broadway at 360 x 720 and
  1000 x 700, light and dark, in English, and in German at 360 x 720
  (`screenshots/native-dishes-*.png`). `npm run interact` reads off the
  bar's colour which of the two buttons is filled; the title is only looked
  at in the screenshots, no check reads it.
- **"What I have" (2026-12-23, issue 228)** was run in GTK 4.14 and
  libadwaita 1.5 through Broadway, at 360 x 720 in English and German and at
  1000 x 700 (`screenshots/native-what-i-have-*.png`). `npm run interact`
  sees that a common food and a search result are ticked, that the next word
  can be typed without a tap in the field, and that "Cook with these" opens
  "Cooking now". Nobody has tried it on a phone: whether the on-screen
  keyboard stays open between two words is not known.
- **"Goes with" and "Cooking now" (2026-12-22, issue 25)** were run in
  GTK 4.18 and libadwaita 1.7 through Broadway, at 360 x 720 and
  1000 x 700, in English and once in German and dark
  (`screenshots/native-cooking-now-*.png`, `native-goes-with-360x720.png`).
  `npm run interact` sees that the page opens from Cook, that a tap on a
  found row, the minus and Undo change the pan kept in the preferences
  file, that the stock file is the same afterwards and that the two rows
  of "Goes with" open; it does not read the ranking off the screen. Which
  rows the pages are handed is proven in Node against the web app's
  functions (`test/cooking-now.test.ts`: `rankPan` before and after the
  flavour data, the search, the filter with a control, the stage, the
  taste hints, a damaged data file, `goesWith`), nothing of the pages.
  Since issue 210 it also folds and opens a group by role and turns the
  switch to one list on and off (the kept choice and the changed screen; the
  rows are proven in Node). Not seen: "Show N more", "Start over" and its Undo, a pan the data
  does not know, and swiping back (Broadway). No phone; how long reading
  the pairing data takes on one is not measured (on this machine the
  rows come within a second).

- **Cook** (2026-11-23) was run in GTK 4.14 and libadwaita 1.5 through
  Broadway; the coordinates of `scripts/interact.mjs` are read from its
  screenshots. The checks see that the switch, the order and "Tick what
  is there" change the screen and the kept choices; which dishes are
  shown is proven in Node against the web app's functions, not read off
  the screen. "Use up first" was seen only with the recorded date of
  `scripts/seed-entry.ts` (run by `scripts/seed.mjs`: the milk,
  tomorrow), never with dates a real web app wrote into a synced space.
  German was looked at once (the order's popover); "Show all" on Cook
  was not clicked by the script.
- **Cook does not redraw by itself when the day changes.** The session
  asks the finder again for a new day (pinned by the session test "the
  same stock on the next day …"), but the page only asks the session on
  its next event (a sync status, a tick, a choice, a page popped back
  to); left open over midnight, its days left are yesterday's until then.

- **The choice of filling and Cook's groups (2026-11-24) were not on a
  screen when they were built** (the choice was on 2026-12-23 and
  2026-12-24, see the points above). The container they were built in has no display, no `gjs`
  and no Broadway, so neither the app nor `npm run smoke` and `npm run
interact` were run; the bundle was built (`npm run build`) and the
  types checked. What is proven is in Node (`test/session.test.ts`: "a
  frame is shown as it is cooked …", "a slot with alternatives offers its
  recipes …", "Cook's list by name stands in the web app's groups …";
  `test/dish-choices.test.ts`: the line under a row in a group, the group
  headings; the web app's `test/frames.test.ts` for `chooseFilling`).
  **These tests prove what the session hands to the pages, nothing of
  the pages:** they would still pass if the dish page or the cook page
  read the full base again, never appended the group of combo rows,
  passed a wrong slot index, lost the focus, or ignored the groups and
  drew the flat list. The combo row, its popover, the redraw after a
  choice, the focus, the group headings on screen and their size at
  360 px were not seen. German was not looked at. The new session tests
  fail on the code before the change because `session.dish`,
  `session.fillings`, `session.chooseFilling` and `cookView`'s `groups`
  did not exist; the first half of "a frame is shown as it is cooked"
  (the full burrito lists the guacamole) passes before and after and
  shows the defect.
- **`scripts/interact.mjs` reads the grouped list since 2026-12-22**
  (issues 218 and 130). The coordinates of the first dish and of the
  portions' plus are from current screenshots, and a step that names a
  page also reads which page is there off its bottom bar (`pageOf`): the
  steps used to pass on Cook after a click that missed the dish. Not
  proven by it: which dish opened and which step is shown (a bar and a
  pixel difference, no text), that "Use up first" names the dated item
  (the screen is only seen to change; the session tests prove the rows),
  and every choice of filling but the burritos' sauce and the grain
  salad's starch.
- **On the phone (2026-12-01, an agent)**: the bundle 0.2.0 from the shared
  Flatpak repository, installed on the Fairphone 6, starts in a headless
  cage at 360 x 720 and at 720 x 360 with empty data directories and
  shows the list of 121 dishes with the bottom button What is there; first frame 2.2 s after `flatpak run`
  (with a fresh D-Bus session), 170 MB resident memory, no warnings from
  the app. Touch, swipe back, the on-screen keyboard and Phosh itself
  were not tried, so the points below still stand for them.
- **The Flatpak was never built**: `culina-flatpak` runs first in CI on
  the pull request. Until 2026-12-01 nobody installed or started a bundle, so the launcher,
  the sandbox and the installed icon are untried.
- **No phone**: Broadway is not Phosh. Swipe back, the on-screen keyboard,
  touch, the kept-awake screen and the real compositor were not tried; the
  screens were looked at at 360 x 720 and 1000 x 700 only. Start time and
  memory were not measured (the bundle parses 450 KB of catalogue and
  validates each entry at start; not timed on a phone).
- **No sync against a real storage**: the smoke check syncs two folders
  through the fake of GitHub's API; the native app never joined a space
  made by the web app. The record format is the same code as the web
  app's and is tested against the memory store only.
- The `gi://` calls have no types; the smoke run, the interaction check
  and the screenshots are what checks them. The German texts were not read
- Whether the engine's order of "Use up first" suits a cook is the
  engine's and was not judged here: a dish that lacks something can stand
  above a complete one (its row says "lacks N").
- The accent colour is set with `@define-color` and `--accent-*` both;
  only libadwaita 1.5 (here) was seen, not the 1.9 of the GNOME 51
  runtime.
- The shipped classics come from books of 1877 to 1907 and one Wikibooks
  page; four dishes carry the note "rights reserved; to be checked by the
  owner" in their source licence, and the technique notes cite open
  textbooks that are mostly CC BY-NC-SA. The repository decided that for
  the web app ([sources licence](decisions/sources-licence.md)); a public
  Flatpak repository is another way of distributing it, and the owner may
  want to look again before the first tag.
- REUSE compliance is not set up for this repository.
