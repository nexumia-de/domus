---
type: Specification
title: Design
description: Light and dark themes with a user override, the Beet accent, colour, type, spacing and radius tokens with computed contrast, the ratio screens, icon rules, breakpoints and the screenshots of Cook's Workbench.
tags: [design, ui, accessibility, tokens, pwa]
generated: { by: claude-code/2.1.326, at: 2026-11-18 }
sources:
  - id: wcag
    title: 'W3C, Web Content Accessibility Guidelines (WCAG) 2.2, read 2026-11-18: 1.4.3 Contrast (Minimum) "at least 4.5:1" for text, 1.4.11 Non-text Contrast 3:1 for user interface components, 2.4.7 Focus Visible, 2.5.8 Target Size (Minimum) "at least 24 by 24 CSS pixels" (AA) and 2.5.5 Target Size (Enhanced) "at least 44 by 44 CSS pixels" (AAA); the 44 px rule of this project follows the enhanced criterion'
    url: https://www.w3.org/TR/WCAG22/
  - id: mixtura
    title: "Mixtura's design document (docs/design.md in nexumia-de/mixtura), read for the shared conventions: token names, one breakpoint, 44 px targets, focus ring, theme blocks; its accent is Copper (#9A4A12 light, #F0A468 dark)"
    url: ../../mixtura
---

# Design

One calm look for a notebook: system fonts, one accent, no decoration. What every household app shares (tokens, the four accents, frame,
controls, copy, icons, the questions open for the family) is in the
[root design](../../../docs/design.md); this file adds what is this app's own.
The screens and rules of use are in [behaviour](behaviour.md). Same
design language as the sister app Mixtura (token names, 44 px targets,
the focus ring, light and dark blocks)[^mixtura]; the accent differs.

Implemented in `packages/app/src/styles/`: `tokens.css` holds every
colour, font size, spacing and radius; `base.css`, `shell.css` and
`screens.css` use `var(--...)` only. **Test:**
`test/tokens-only.test.ts` fails when another stylesheet has a hex, `rgb`,
`hsl` or other colour function, a `font-size` that is not a `--fs-*` token
(or `inherit`, or `100%` on `html`), a `font:` shorthand, a web font or
a URL.

# Themes

Three choices on the Settings screen, the frame's segmented buttons
with the words of every app (`displaySettings`, [design D2](../../../docs/design.md#controls)):
**Follow device** (default), **Light**, **Dark**. The choice is kept in `localStorage`
under `culina.theme`. It sets `data-theme` on `<html>`; Follow device
removes the attribute. `tokens.css` has the light set on `:root`, the
dark set under `@media (prefers-color-scheme: dark)` guarded by
`:root:not([data-theme='light'])`, and the same dark set under
`:root[data-theme='dark']`. The small script `theme-init.js` is loaded
before the stylesheet and sets the attribute before the first paint, so
there is no flash; it is a file, not inline, because the Content Security
Policy allows no inline script. **Tests:** `test/prefs.test.ts`
(storage missing or throwing, unknown value), `test/contrast.test.ts`
(both dark blocks identical, same tokens in both themes),
`e2e/smoke.mjs` (the words, switching, reload, Follow device with a dark system,
Light over a dark system).

# Colour

| Token           | Light     | Dark      | Use                                      |
| --------------- | --------- | --------- | ---------------------------------------- |
| `--bg`          | `#FAF9F6` | `#151311` | Page background                          |
| `--surface`     | `#FFFFFF` | `#1F1C19` | Header, navigation, groups               |
| `--surface-2`   | `#F1EEE8` | `#2A2623` | Group headings                           |
| `--text`        | `#1D1A17` | `#F3EFEA` | Text                                     |
| `--text-muted`  | `#5A544D` | `#B7AFA6` | Secondary text, navigation labels        |
| `--border`      | `#857E75` | `#8A8279` | Outlines of controls and bars (3:1)      |
| `--divider`     | `#E3DED5` | `#38332E` | Hairlines (decorative, not relied on)    |
| `--accent`      | `#A02B45` | `#F29BAF` | Current destination, links, radio, marks |
| `--on-accent`   | `#FFFFFF` | `#2A0A12` | Text on `--accent`                       |
| `--accent-soft` | `#F9E3E8` | `#3C1A24` | Current destination background           |
| `--focus`       | `#1D1A17` | `#F3EFEA` | Focus ring                               |
| `--error-bg`    | `#F9DCD6` | `#4A1F1A` | The frame's banner for a failed sync     |
| `--error-text`  | `#7A1C10` | `#FFB4A8` | Text and icon of it                      |
| `--danger`      | `#A5282C` | `#F08F92` | Erasing everything on this device only   |
| `--on-danger`   | `#FFFFFF` | `#3A0A0C` | Text on `--danger`                       |

## Accent: Beet

A deep beetroot red (`#A02B45`, `#F29BAF` in dark). Mixtura's accent is
copper, hue about 25 degrees; Beet sits near 346 degrees, so the two apps
differ at a glance while both stay warm. It is dark enough for 4.5:1 text
on the paper-coloured background, and the pale dark-mode variant keeps
that. It is a proposal in the same sense as Mixtura's: the owner decides.
Changing it means changing `--accent`, `--on-accent` and `--accent-soft`
in the three blocks of `tokens.css` and the two `theme-color` metas,
`manifest.webmanifest` and the SVG icons (the build does not copy the
accent to them; `test/manifest.test.ts` checks the metas and the
manifest against `--bg`).

## Danger: erasing only

`--danger` (the same values as Emptio and Household) draws one thing:
**Erase everything on this device** in Settings, which Undo cannot bring
back. The button is outlined in it (`.btn.danger`), the confirmation
"Erase everything" is filled with it (`.btn.danger.primary`); "Export
everything" and every other button stay neutral. Amounts, ratios and
stock keep no alarm colour. The owner chose this on issue 56 (question D5
of the [root design](../../../docs/design.md#questions-for-the-owner)).
`test/danger-only-erase.test.ts` fails when another class or rule uses
it; `e2e/erase-device.mjs` checks the computed colour of the button.

## Contrast

WCAG relative luminance, computed from the hex values of `tokens.css` by
`test/contrast.test.ts` (sRGB, no alpha)[^wcag]. Text needs 4.5:1, parts
of the interface and the focus ring 3:1. The test fails when a pair falls
below its minimum in either theme, and when a row below no longer matches
the computed value.

| Pair                              | Light | Dark  | Needed |
| --------------------------------- | ----- | ----- | ------ |
| `--text` on `--bg`                | 16.45 | 16.19 | 4.5    |
| `--text` on `--surface`           | 17.32 | 14.81 | 4.5    |
| `--text` on `--surface-2`         | 14.96 | 13.10 | 4.5    |
| `--text` on `--accent-soft`       | 14.17 | 13.44 | 4.5    |
| `--text-muted` on `--bg`          | 7.10  | 8.56  | 4.5    |
| `--text-muted` on `--surface`     | 7.47  | 7.83  | 4.5    |
| `--text-muted` on `--surface-2`   | 6.45  | 6.93  | 4.5    |
| `--text-muted` on `--accent-soft` | 6.11  | 7.10  | 4.5    |
| `--accent` on `--bg`              | 6.82  | 8.90  | 4.5    |
| `--accent` on `--surface`         | 7.18  | 8.14  | 4.5    |
| `--accent` on `--accent-soft`     | 5.87  | 7.38  | 4.5    |
| `--on-accent` on `--accent`       | 7.18  | 8.76  | 4.5    |
| `--border` on `--bg`              | 3.81  | 4.90  | 3      |
| `--border` on `--surface`         | 4.01  | 4.48  | 3      |
| `--error-text` on `--error-bg`    | 8.11  | 8.22  | 4.5    |
| `--error-text` on `--surface`     | 10.49 | 9.97  | 3      |
| `--danger` on `--bg`              | 6.78  | 7.99  | 4.5    |
| `--danger` on `--surface`         | 7.14  | 7.31  | 4.5    |
| `--on-danger` on `--danger`       | 7.14  | 7.37  | 4.5    |
| `--focus` on `--bg`               | 16.45 | 16.19 | 3      |
| `--focus` on `--surface`          | 17.32 | 14.81 | 3      |
| `--focus` on `--accent-soft`      | 14.17 | 13.44 | 3      |

All pairs pass in both themes. The weakest are `--border` on `--surface`
in dark (4.48) and `--text-muted` on `--accent-soft` in light (6.11).
The rendered colours in the browser are not measured; the e2e run checks
the tokens through the page (background changes with the theme), not
each text node.

# Type, spacing, radius

System font stack `system-ui, -apple-system, 'Segoe UI', Roboto,
'Helvetica Neue', Arial, sans-serif`; no web font, nothing loaded.

| Token     | Size             | Use                                 |
| --------- | ---------------- | ----------------------------------- |
| `--fs-xs` | 0.75rem (12 px)  | Navigation labels on the phone      |
| `--fs-sm` | 0.875rem (14 px) | Secondary text                      |
| `--fs-md` | 1rem (16 px)     | Body, side navigation               |
| `--fs-lg` | 1.25rem (20 px)  | Screen headings                     |
| `--fs-xl` | 1.5rem (24 px)   | Reserved for a large empty headline |

Sizes are in `rem`, so the system's text size setting scales them.
Weights: 400 body, 600 labels and summaries, 700 headings and the current
destination. Spacing `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16,
`--sp-5` 24, `--sp-6` 32 px; radius `--radius` 12 px, `--radius-sm` 8 px;
`--target` 44 px; `--dim` 0.6 (opacity of results shown again while an entry is not a number); `--nav-h` 64 px; `--content-w`
720 px; focus ring `--focus-width` 3 px with `--focus-offset` 2 px.

# Layout and breakpoints

- **360 x 720 first.** Designed at 360 px, 320 px must not break; no
  horizontal scroll at 320, 360 or 1000 px. **Test:** `e2e/smoke.mjs`
  (every screen at 320, 360 and 1000 px).
- **One breakpoint at 720 px** (`@media (min-width: 720px)` in
  `shell.css`; media queries cannot read custom properties). Below it:
  sticky header, one pane, **bottom navigation** (the frame's `createNav`: icon above label in a
  pill, sticky, 64 px high; the current one in the accent, bold, with a filled pill). **Three destinations** (four with Start until 2026-11-22,
  [decision](decisions/cook-screen.md)), the usual three to five for a
  bottom bar: Cook, Notebook, Ratios (German Kochen, Notizbuch,
  Verhältnisse), sharing the width.
  Every label is on one line at 320 and 360 px, in the default font and in a
  wide system font (DejaVu Sans on many Linux devices and on the CI runner), and is never cut
  off, hidden, set smaller or wrapped; there are no soft hyphens (they were needed with six entries
  and are gone since there were four). **Settings is a gear** at the right end of the
  **header** (the frame's: 56 px, the frame's `--header-h`, the page's title, the arrow back on a subpage, the sync icon, the gear a `--target` square, named
  "Settings" for assistive technology, marked `aria-current` on its screen), on
  every screen. **Test:** `e2e/navigation.mjs` (also with the wide font,
  [development](development.md#browser-checks-with-a-wide-font)), `e2e/german.mjs`.
  From 720 px: the frame's **rail** (at least `--rail-w`, 88 px, wider where a word needs it,
  icon above label), the full height at the left, with the same three destinations; Settings stays
  the gear in the header (the rail's last entry until issue 50); the frame's header stands above the
  content on the right (the header and the rail stay in view; the app's name is in neither, only in
  the document title), content at most `--content-w` wide. **Test:**
  `e2e/smoke.mjs` (bottom bar at 360 px, side column at 1000 px), `e2e/navigation.mjs`.
- **Parts of a destination.** Mine has three parts (My dishes, Components,
  Variety), a row of links at the top of its screens (`.section-tabs`, bordered, 44 px high; no word
  breaks, also in the list column of 16 rem); the current one is
  tinted, bold and has a bar, not colour alone, and the row is a group, not a
  second navigation landmark.
- **Touch targets at least 44 x 44 px**: navigation links, summaries and
  radio rows. **Test:** `e2e/smoke.mjs` measures them on every screen.
- **Visible focus.** Every focusable element shows a `--focus-width`
  outline in `--focus`; navigation links draw it inside their box so the
  bar does not clip it. Never removed except on `<main>`, which is
  focused only by the skip link. **Test:** `e2e/smoke.mjs` (ring on the
  first navigation link).
- **The current destination is not shown by colour alone:** accent
  colour, bold text and a 4 px bar on the top (phone) or left (desktop)
  edge, plus `aria-current="page"`.
- **Motion.** None needed; under `prefers-reduced-motion: reduce`
  transitions and animations are off (`base.css`).
- **No hover-only affordance:** nothing appears or changes meaning on
  hover; there are no hover styles.

# Ratio screens

Rows and tables follow the tokens above. Ratio rows are `--surface` boxes
with a `--divider` hairline, the open card marked by `--accent-soft` and a
bar like the navigation. Tables have right-aligned numbers with tabular
figures (class `num`). Nothing on these screens uses an alarm colour: an
entry that is not a number gets a dashed outline and a text hint, the
range display is plain text, and dimmed results use `--dim`. From 720 px
the list (16 rem) sits beside the card; below it the card is a screen of
its own. Rules of use: [behaviour](behaviour.md#ratios).

# Component and dish screens

Shared pieces (panes, fields, list rows, cards, tables, `num`) live in
`common.css`; `notebook.css` adds the line, slot and raw tables (the number columns are as
wide as their longest word needs, `width: 1%` in an auto layout, and never break
inside a word, so "nach Geschmack" wraps between its words and a number stays with its unit at 320 and
360 px; the name column takes the rest), the small "component" tag (an outline,
no fill), the yield figures, the 44 px portion buttons and the open slot: a
dashed `--border` outline with `--text-muted` text. There is no error or
warning token, and none was added. Rules of use:
[behaviour](behaviour.md#components).

The Components list holds the shipped components too (since 2026-11-22): the
search and the select **From** stand in one grid (`.notebook-filters`, two
columns from 24 rem, so stacked at 360 px), then two groups under an h2 each
(`.notebook-group-heading`, the size of the Cook screen's group headings).
A shipped row is a row like an own one; only its muted line says "Shipped" and
names the dish, so the list reads as one. Grouping by dish (48 headings for 59
rows) was not chosen: the rows of a dish stand together by the sort, and the
search finds them by the dish's name. A shipped component's screen is the card
of an own component with the recipe blocks of the dish screen (lines, method,
source at the foot) and the quiet Keep button of the dish screen.

The Notebook's Dishes use the same pane (`src/screens/notebook-list.ts`): own
dishes, then the shipped ones by name, the search and **From**; under the title
"Add a dish" and "Put a dish together at random". It has none of Cook's
controls (the Filter button and its sheet), so the two screens do not
look alike: Cook is for choosing what to cook, the Notebook for keeping and
changing.

# Cook screens

`#/cook`, `#/cook/<id>/with` ([behaviour](behaviour.md#cook),
[decision](decisions/cook-screen.md)). **Cook** is one screen with no parts
and no views at the top (issue 102): the h1 in the frame's header; the
one-time staples offer as one line (a quiet "Set up your staples" on
`--accent-soft` and a 44 px cross named "Not now"); today's ideas, with "I
have … what can it become?" (the name and a muted line, full width) right
under the first; "All dishes" and "Stock" as two quiet 44 px buttons; on
Dishes one row
with the search field (its label read, not shown: the placeholder says it)
and the **Filter** button (a line icon, the word and, while choices are
active, their number in an `--accent` pill); under it the active choices as
chips (`.filter-chips`, the look of the pan's chips in Cooking now: a pill
with the name and a ×, 44 px high, a tap drops the choice; an order other
than by name is a chip too); the count and the rows of the one list, whose
quiet line adds "uses the Leek with 1 day left" in the order Use up first. **The sheet** (`.filter-sheet`, a
modal `<dialog>`: from the bottom at full width on a phone, a centred panel
of at most 36 rem from 720 px; `--surface`, a `--border` outline, the
`--scrim` backdrop) has the title "Filter" and a 44 px cross, the tick "Only
with what I have" (with nothing ticked, a quiet line under it says why no
dish is shown), the select "Order" and the dish filter's selects and
ticks; only this body scrolls; at its foot "Show all" (while a choice or a
search is active; as wide as its words) and "Show <n> dishes" (primary,
the rest of the row), which closes it. The list behind
it follows every change at once. At 360 x 720 the first dish (an idea, else
the first row) starts in the upper half of the screen, the staples offer
still showing (`e2e/dish-browse.mjs`). **What uses <ingredient>** keeps the finder's look:
the date, the two selects of the finder (44 px, one grid), then two groups
under an h2 each, "Dishes" and "Components and ratios", in the `.rows`
style: name, a quiet origin or kind word and status as text, then the reason
and the notes in muted text. No alarm colour; `styles/cook.css`. The three
view links at the top (until 2026-11-22) are gone. Screenshots:
`docs/screenshots/cook-*` (`cook-use-up-*` is Cook in the order Use up
first, `cook-have-*` with the tick set, `cook-ideas-*` with today's ideas
on top, [behaviour](behaviour.md#todays-ideas)).

**What I have** (`#/cook/have`, [behaviour](behaviour.md#what-i-have)): one
muted line, the search field, then "Common foods": sixteen foods as pills
(`.cooking-starter`, the chip's shape without a ×, 44 px high, wrapping; all
on the first screen at 360 x 720). With something ticked: "Ticked" and the
chips, "Cook with these" (primary) and "Start over", the search field, "What
it can become", "What fits". A search replaces everything under the field by
"Ingredients found". Screenshots: `docs/screenshots/what-i-have-*`.

**Cooking now** (`#/cook/now`, [behaviour](behaviour.md#cooking-now)): on its
screen the title and the back arrow in the
frame's header, one muted line, then the pan (an h2 and chips: a pill with
the name and a ×, 44 px high, wrapping, in stage order with a muted line
saying so), the buttons "Save as dish" (primary) and "Start over", the
dish editor's "What it may still need" while the pan holds something, folded
behind one line (`screens/fold.ts`, the look of the random pick's folds) whose
quiet text names the effects nothing brings yet, then the
search field, the list under "What fits": the tick "All in one list, by fit",
then a fold per role (`fold.ts`: the role, the number of ingredients in the
quiet colour), each `.rows` with at first four buttons and a quiet "Show N
more"; in one list sections with a heading instead (Strong fit, Good fit,
Might work, Everything else), eight buttons each. The name in one line, then
muted lines for its fit (by role) and what it goes with ("goes with …") and when it goes in; under the list the
folded "What it may still need". The section is words, not colour. `styles/cook.css`.
Screenshots: `docs/screenshots/cooking-now-*` (the owner's pan; `-list` the
ranked list with its stage lines).

# Classics screens

`#/classic/<id>`, `#/classic/<id>/cook` ([behaviour](behaviour.md#classics));
the shipped dishes are listed on Dishes. Lists use the `.rows` style with 44 px rows. The recipe is
a two-column grid per line: the amount (bold, left, as wide as its longest word, at most 8 rem) and the name, with the
cooking note and "settled by us" in muted text below; a line without an amount is its
name alone from the left edge (`.recipe-line-bare`); the source's wording and the remarks about the
source are not in the line (they are in Source); no colour
carries a meaning. Cooking shows one step in `--fs-lg`, a progress bar in
`--accent`, and Back and Next as 56 px buttons in a 1:2 grid **on a bar that
sticks above the bottom navigation** (`.cook-buttons`: `--surface`, a `--border` line on top,
`bottom: var(--nav-real-h)`, `--nav-real-h` being the measured height of the bar, which grows with
two-line German labels); the technique note is a box with
`--accent-soft` and a `--border` outline, its "why" behind a 44 px summary; a handling note is the same box under it, no louder. "Instead" is a quiet 44 px button in the second column of a line; its panel spans the line and holds one outlined card per replacement. The
dish screen is one reading column of at most `--content-w` (`.dish-card`) and from 720 px stands beside the list of Dishes (`.split`, `.cook-pane`), as an own dish, or a favourite opened there, beside My dishes; a quiet line under the dish's quiet line says what the star in the header is for (`.favourite-status`, replaced by the sentence for the last tap) and the copy button is a `--fs-sm` quiet button, so that the first ingredient stays on the first screen at 360 x 720. The
dish screen runs name, portions, ingredients, method, the day it was last
cooked with "Cooked today" and the verdict, and
then Nutrition per portion and Source, each a closed `<details>`
(`.foot-block`, 44 px summary) so that the ingredients are on the first screen
at 360 x 720. **"Cook step by step"**, the page's main action, stands in a bar
that sticks above the bottom navigation like Cooking's Back and Next
(`.dish-cook-bar`: `--surface`, a `--border` line on top, a primary button of
56 px across the width; from 720 px at the foot of the dish's column), so that
it is on every screen of the page (issue 102); a dish without steps has no
bar. Source holds the one-line citation, the link, how it was checked and "Remarks on the source" as a
plain list. What was left out of the nutrition is a second `<details>` inside it. The whole recipe is a `<details>` too. Nutrition is a two-column list (names left, numbers right, bold, a `--divider` line between rows) in plain text colour: no colour, bar or icon carries a meaning. Tokens only, in
`styles/classics.css` and `styles/nutrition.css`. Screenshots: `docs/screenshots/classics-*`. The name in full on the page's
first line and the section after a verdict ([behaviour](behaviour.md#the-name-of-the-dish)):
`docs/screenshots/dish-name-*`, `docs/screenshots/dish-judged-*`.

# Stock screens

`#/stock`, `#/stock/add`, `#/stock/<id>/edit` ([behaviour](behaviour.md#stock)).
The navigation icon is a shelf with two jars. A tick is a box with a check
mark (`--accent` border and `--accent-soft` fill when ticked, the mark is
the shape); a pressed "Always there" has a check mark and a bar. Remaining
days are muted text in words, one colour for all of them. Tokens only, in
`styles/stock.css`. Screenshots: `docs/screenshots/stock-*`.

# Editor screens

Buttons (`.btn`, `.primary`, `.quiet`, in `editor.css`) are 44 px high with
the existing tokens: the primary one is `--accent` on `--on-accent`, the
others `--surface` with a `--border` outline. A line or slot of the editor is
a bordered card of the list-row family; the picker opens inside it. Percent
lines show their unit as a fixed muted "%", with the grams they come to in
`--text-muted` below. A value that cannot be stored gets the dashed outline
of the number fields and a quiet sentence **at that field** (`.hint.field-error`, the left
bar of the hint style, announced as an alert), never an alarm colour. Save and
Discard are a bar that sticks above the bottom navigation (`.editor-bar`, `--surface`, a `--border`
line on top, side by side at 360 px; its labels break only between words, `.editor-bar .btn` has `overflow-wrap: break-word` over the body's `anywhere`; not every `.btn`, whose label is an anonymous flex item that a too-long word would overflow). The toast is the frame's (hospes `frame.css`: `--surface-2` box, centred in the content, above the
bottom navigation on a phone); it ends by itself after 5 s (8 s with Undo) and when
the user goes to another screen, and the page keeps room under its last row while it shows
([behaviour](behaviour.md#toast-and-undo)). No new token.
Rules of use: [behaviour](behaviour.md#editor).

# Pitfalls of an interface built by agents

Looked for on 2026-11-23 after the owner asked, on the German app at
400 px with an empty notebook. Each is a judgement of the agent; none
was tested with a cook.

| Pitfall                                                   | Where it was found                                                                                                                                                                                  | State                                                                                                                                                                                       |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The form follows the stored record, not the task          | New dish: course, cuisine and note above what goes into it; "What changed" and "Why" on a record that has no version yet                                                                            | fixed 2026-11-23                                                                                                                                                                            |
| Words of the model on the screen                          | "Role slots", "Add a slot", "Belegungen"; a role shown as its id ("Side")                                                                                                                           | fixed 2026-11-23; "Hauptelement" stays                                                                                                                                                      |
| A control that can only answer "nothing"                  | The roll per role in a notebook without components                                                                                                                                                  | fixed 2026-11-23                                                                                                                                                                            |
| A feature built where it was easy, not where it is needed | "Goes with" closed on a finished dish                                                                                                                                                               | in the editor since 2026-11-23                                                                                                                                                              |
| The same content on two screens                           | The shipped dishes on Cook and in the Notebook                                                                                                                                                      | fixed 2026-11-23                                                                                                                                                                            |
| A category of the data shown as a thing of the user       | The five shipped sauces that are bases, in the dish list                                                                                                                                            | fixed 2026-11-23                                                                                                                                                                            |
| Names of the source data                                  | "Chicken, broilers or fryers", "Pute, ganz, mit Haut" in offers and lines                                                                                                                           | kitchen names for the 169 ingredients of the shipped recipes since 2026-11-24; other entries open                                                                                           |
| Every choice at once                                      | The random pick: 4 selects (about 30 options) and 3 ticks above "Surprise me", which stood below the first screen at 360 px; 6 role ticks above "Roll"; the new dish: 18 ticks of "What it is like" | folded 2026-11-24: each roll's button first, its choices behind one line that names them; the 18 ticks behind "What it is like" under the slots, named when closed; a cook has not tried it |
| A sentence of caution on every section                    | "It does not know what goes together", "jede Regel eine Einschätzung", three lines under "Goes with"                                                                                                | open; the sourcing rule asks for some                                                                                                                                                       |
| One long list without groups                              | Cook: 48 dishes by name, a sauce first                                                                                                                                                              | in groups since 2026-11-24: frames, then the courses, main first; the native app's list stays one                                                                                           |
| The place lost on the way back                            | Cook: back from a dish opened far down the 121 rows landed at the top; two agents noted it and left it                                                                                              | kept since 2026-11-24 for every screen reached through the history: the scroll and the focus on the row ([behaviour](behaviour.md#navigation))                                              |
| Checks that prove a thing is there, not that it is of use | 1951 browser checks passed while the roll gave nothing and the offers named guavas with tomatoes                                                                                                    | open; needs a person                                                                                                                                                                        |

# Icons

Own simple line icons drawn for this app, AGPL-3.0-or-later like the
repository; no icon set is used. Rules: 24 x 24 px grid, 2 px stroke,
round caps and joins, `currentColor` (so they follow the theme), no fill,
`aria-hidden="true"` and `focusable="false"` because the label is visible
beside them. An icon-only button, when one is added, gets an `aria-label`
(`e2e/smoke.mjs` fails on any link, button, input or summary without a
name; the gear in the header is such a button-like link and has one).
Navigation icons are in `src/icons/icons.ts`: Start (a bowl), Cook (a pot), Notebook (an open
book), Ratios (a ratio sign) and Settings (a gear with eight teeth, in the header). App icons are in `src/assets/`: `icon.svg` (rounded square,
Beet with a white pot, the Cook icon, as the [family](../../../docs/design.md#icons) has it),
`icon-maskable.svg` (full bleed, content inside the central 80 % safe zone); the PNGs (192, 512 and
maskable 512) are made by `scripts/make-icons.mjs` with Playwright's
Chromium and committed.

# Copy

Short texts for an experienced cook: no tutorials, no exclamation marks,
at most 120 characters. Guidance, where there is any, sits in a
collapsible `<details>`. All visible texts are in `src/strings-*.ts` (English, canonical) and
`src/de/` (German), chosen by `src/strings.ts` ([behaviour](behaviour.md#language)).
**Test:** `test/strings.test.ts`, `test/strings-de.test.ts`.

## German

Plain, friendly kitchen German, "du" where a sentence needs an address (the German content texts
are impersonal and use no "Sie"); labels are nouns or infinitives. Short labels that fit 360 px;
never judging: no falsch, Fehler, fehlt, zu viel, zu wenig, schlecht, ungültig; say what is needed
or what happens instead. The terms, for Cook's Workbench and the sister apps (Mixtura, emptio), so
the same word means the same thing in each:

| English       | German               |
| ------------- | -------------------- |
| ingredient    | Zutat                |
| component     | Komponente           |
| dish          | Gericht              |
| step, method  | Schritt, Zubereitung |
| portions      | Portionen            |
| stock         | Vorrat               |
| notebook      | Notizbuch            |
| technique     | Technik              |
| source        | Quelle               |
| ratio         | Verhältnis           |
| role slot     | Rolle                |
| tick (stock)  | anhaken              |
| settings      | Einstellungen        |
| Follow device | Wie das Gerät        |
| Undo          | Rückgängig           |

The mechanism is meant to be repeated in the sister apps: one English object per area, one German
object typed `typeof` the English one, a selector that picks a set at start and reloads on a change
of the one setting, a test for equal keys and arguments.

# Screenshots

Made by `npm run screenshots -w @culina/app` (Chromium, scale 2).

| Screen                                  | Image                                                                                  |
| --------------------------------------- | -------------------------------------------------------------------------------------- |
| Ratios, 360 x 720 light                 | ![Ratios, light](screenshots/ratios-360x720-light.png)                                 |
| Ratios, 360 x 720 dark                  | ![Ratios, dark](screenshots/ratios-360x720-dark.png)                                   |
| Settings, 360 x 720                     | ![Settings](screenshots/settings-360x720-light.png)                                    |
| Erase question, light                   | ![Erase question, light](screenshots/settings-erase-360x720-light.png)                 |
| Erase question, dark                    | ![Erase question, dark](screenshots/settings-erase-360x720-dark.png)                   |
| Ratios, 1000 x 700                      | ![Ratios, desktop](screenshots/ratios-1000x700-light.png)                              |
| Ratio list, 360 x 720                   | ![Ratio list](screenshots/ratio-list-360x720-light.png)                                |
| Ratio card, 360 light                   | ![Ratio card, light](screenshots/ratio-card-360x720-light.png)                         |
| Ratio card, 360 dark                    | ![Ratio card, dark](screenshots/ratio-card-360x720-dark.png)                           |
| Ratio card, 1000 x 700                  | ![Ratio card, desktop](screenshots/ratio-card-1000x700-light.png)                      |
| Component, 360 x 720                    | ![Component](screenshots/component-360x720-light.png)                                  |
| Components list, 360 x 720              | ![Components list](screenshots/components-list-360x720-light.png)                      |
| Components list, 1000 x 700             | ![Components list, desktop](screenshots/components-list-1000x700-light.png)            |
| My dishes, favourites, 360 light        | ![My dishes with favourites, light](screenshots/mine-favourites-360x720-light.png)     |
| My dishes, favourites, 360 dark         | ![My dishes with favourites, dark](screenshots/mine-favourites-360x720-dark.png)       |
| My dishes, a favourite open, 1280 light | ![A favourite beside My dishes, light](screenshots/mine-favourites-1280x820-light.png) |
| My dishes, a favourite open, 1280 dark  | ![A favourite beside My dishes, dark](screenshots/mine-favourites-1280x820-dark.png)   |
| Notebook dishes, 360 x 720              | ![Notebook dishes](screenshots/dishes-list-360x720-light.png)                          |
| Notebook dishes, 1000 x 700             | ![Notebook dishes, desktop](screenshots/dishes-list-1000x700-light.png)                |
| Shipped component, 360                  | ![Shipped component](screenshots/component-shipped-360x720-light.png)                  |
| Shipped component, 1000                 | ![Shipped component, desktop](screenshots/component-shipped-1000x700-light.png)        |
| Dish, 360 x 720 light                   | ![Dish, light](screenshots/dish-360x720-light.png)                                     |
| Dish, 360 x 720 dark                    | ![Dish, dark](screenshots/dish-360x720-dark.png)                                       |
| Dish, 1000 x 700                        | ![Dish, desktop](screenshots/dish-1000x700-light.png)                                  |
| Component editor, 360 light             | ![Component editor, light](screenshots/editor-component-360x720-light.png)             |
| Component editor, 360 dark              | ![Component editor, dark](screenshots/editor-component-360x720-dark.png)               |
| Component editor, 1000 x 700            | ![Component editor, desktop](screenshots/editor-component-1000x700-light.png)          |
| Ingredient picker, 360 x 720            | ![Picker](screenshots/editor-picker-360x720-light.png)                                 |
| Dish editor, 360 x 720                  | ![Dish editor](screenshots/editor-dish-360x720-light.png)                              |
| Dish editor, 1000 x 700                 | ![Dish editor, desktop](screenshots/editor-dish-1000x700-light.png)                    |
| History, 360 x 720 light                | ![History, light](screenshots/history-360x720-light.png)                               |
| History, 360 x 720 dark                 | ![History, dark](screenshots/history-360x720-dark.png)                                 |
| History, 1000 x 700                     | ![History, desktop](screenshots/history-1000x700-light.png)                            |
| Older version, 360 x 720                | ![Older version](screenshots/version-old-360x720-light.png)                            |
| Older version, 1000 x 700               | ![Older version, desktop](screenshots/version-old-1000x700-light.png)                  |

[^wcag]: W3C, WCAG 2.2, <https://www.w3.org/TR/WCAG22/>, read 2026-11-18.

[^mixtura]: Mixtura, `docs/design.md`, [apps/mixtura](../../mixtura), read 2026-11-18; no source code was read or copied.
