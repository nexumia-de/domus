---
type: Specification
title: Design of the household apps
description: What Household, Mixtura, Culina and Emptio share in look and use - the principle, the tokens and the four accents, type and spacing, layout with its one breakpoint, the frame with its navigation and settings pieces, controls, copy, icons - where the apps still differ (review of 2026-11-28, with issues), the questions for the owner, and the checklist for a screen.
tags: [design, ui, accessibility, tokens, frame, copy, icons]
generated: { by: openhands, at: 2026-11-28 }
sources:
  - id: mixtura
    title: "Mixtura's design document: layout, tokens with contrast, balance drawing, copy rules, review checklist"
    url: ../apps/mixtura/docs/design.md
  - id: culina
    title: "Culina's design document: themes, tokens with tested contrast, breakpoints, the screens, icons, German terms"
    url: ../apps/culina/docs/design.md
  - id: frame
    title: 'hospes: the shared frame (header, sync icon, toast)'
    url: ../packages/host/docs/frame.md
  - id: shell
    title: 'Decision: one shared app shell'
    url: decisions/shared-shell.md
  - id: review
    title: 'Review of the four web apps in Chromium at 390 x 844 and 1280 x 820, light and dark, by an agent on 2026-11-28 (no device, no screen reader, no person)'
---

# Design of the household apps

One calm look for working tools: **system fonts, one accent per app, no
decoration**. The apps are a family: the same neutrals, type, spacing,
frame and words, told apart by their accent and their icon.

This file holds what is the same in every app. An app's own
`docs/design.md` ([Mixtura](../apps/mixtura/docs/design.md),
[Culina](../apps/culina/docs/design.md)) holds what only that app has
(Mixtura's balance drawing, Culina's cooking screens); Emptio and
Household have none and follow this file. The frame's code and tokens
are in [frame](../packages/host/docs/frame.md). Where an app's file and
this one disagree, the difference is listed under
[where the apps differ](#where-the-apps-differ) until one of them is
changed; nothing is changed silently.

# Tokens

Every colour, font size, spacing and radius is a custom property in the
app's `tokens.css`; every other stylesheet uses `var(--…)` only. Three
blocks: the light set on `:root`, the dark set under
`@media (prefers-color-scheme: dark)` guarded by
`:root:not([data-theme='light'])`, and the same dark set under
`:root[data-theme='dark']`. `theme-init.js` sets `data-theme` before the
first paint (a file, because the Content Security Policy allows no inline
script).

**Names every app uses** (the frame reads them): `--bg`, `--surface`,
`--surface-2`, `--text`, `--text-muted`, `--border`, `--divider`,
`--accent`, `--on-accent`, `--accent-soft`, `--focus`, `--error-bg`,
`--error-text`, `--danger` (where something can be erased), `--font`,
`--fs-xs` to `--fs-xl`, `--sp-1` to `--sp-6`, `--radius`, `--radius-sm`,
`--target`, `--focus-width`, `--focus-offset`. The frame sets
`--header-h` (56 px) and `--rail-w` (88 px) itself, so they are the same
everywhere. An app adds names for what only it has (`--now` in Emptio,
`--dim` in Culina).

## Neutrals

Warm paper: light `--bg` `#FAF9F6`, `--surface` `#FFFFFF`, `--text`
`#1D1A17`; dark `--bg` `#151311`, `--surface` `#1F1C19`, `--text`
`#F3EFEA` (Household and Culina). Mixtura's are a few steps warmer
(`#FAF8F5`, `#16130F`), Emptio's are tinted green (`#F7F9F6`, `#121512`).

## Accents

One per app, chosen so the apps differ at a glance. Each is a proposal
of an agent that the owner has not changed.

| App                       | Accent | Light     | Dark      |
| ------------------------- | ------ | --------- | --------- |
| Household                 | Blue   | `#1A5C8A` | `#8CC4EA` |
| Mixtura (Drink Builder)   | Copper | `#9A4A12` | `#F0A468` |
| Culina (Cook's Workbench) | Beet   | `#A02B45` | `#F29BAF` |
| Emptio (Shopping List)    | Green  | `#1F6B4A` | `#86D1AB` |

The accent marks the current destination, the primary button, selected
states, links and native controls (`accent-color: var(--accent)` on
radio buttons and check boxes, so none is drawn in the browser's blue).
It never stands for good or bad. Changing an accent changes the three
token blocks, the two `theme-color` metas, the manifest and the icons.

## Contrast

Text at least 4.5:1, outlines of controls and the focus ring at least
3:1 (WCAG 2.2, 1.4.3 and 1.4.11), in both themes. Culina computes every
pair in `test/contrast.test.ts`; Mixtura's table is computed by hand;
Emptio and Household have no test yet.

# Type and spacing

System font stack `system-ui, -apple-system, 'Segoe UI', Roboto,
'Helvetica Neue', Arial, sans-serif`; no web font, nothing loaded. The
same scale in every app, in `rem` so the system text size scales it:

| Token     | Size             | Use                                   |
| --------- | ---------------- | ------------------------------------- |
| `--fs-xs` | 0.75rem (12 px)  | Hints, tags, counts                   |
| `--fs-sm` | 0.875rem (14 px) | Secondary text, buttons, chips        |
| `--fs-md` | 1rem (16 px)     | Body, list titles, inputs (no zoom)   |
| `--fs-lg` | 1.25rem (20 px)  | Header title, values, a cooking step  |
| `--fs-xl` | 1.5rem (24 px)   | A page heading where there is no list |

Weights: 400 body, 600 labels and list titles, 700 headings and values.
Numbers that are compared or stand in columns (amounts, ratios, ABV,
counts) use `font-variant-numeric: tabular-nums`.

Spacing `--sp-1` 4, `--sp-2` 8, `--sp-3` 12, `--sp-4` 16, `--sp-5` 24,
`--sp-6` 32 px; page gutter `--sp-4`. Radius `--radius` 12 px,
`--radius-sm` 8 px.

# Layout

- **360 × 720 first**; 320 px must not break: no horizontal scroll, text
  wraps rather than being cut, also at 200 % text.
- **Two layouts, one breakpoint at 720 px** (D3). Below it one pane,
  with the frame's bottom navigation where an app has several
  destinations. From 720 px the frame's rail (at least 88 px, `--rail-w`, wider where
  a word needs it) on the
  left; a list and its detail side by side where the app has a list
  (Culina from 720 px, Mixtura from 840 px, because its list, detail and
  rail need 88 + 380 + 360 px); otherwise the content centred, at most
  `--content-w`.
- **Thumb reach.** The most used action of a screen sits at the bottom:
  Emptio's add field, Mixtura's spec actions, Culina's Back and Next
  while cooking. A screen shows the navigation bar or an action bar
  above it; destructive actions are never there.
- **Motion** is not needed; any transition is under 150 ms and off under
  `prefers-reduced-motion`.

# Frame

From the [shared shell](decisions/shared-shell.md): the header shows
the page title (the one `h1`), back on a subpage, and the actions:
settings as a gear and the small sync icon. The body is content only.
Toasts with Undo instead of confirm dialogs (5 s, 8 s with Undo); a slim
banner only for an error. An app brings its pages, navigation entries,
texts and accent and builds no header, navigation, settings page, sync
display, toast or banner of its own.

- **The navigation** is the frame's (`createNav`, `nav.css`): a bar
  at the bottom below 720 px, a rail from 720 px, icon over word in
  both. Settings is not an entry: it is the gear in the header at every
  width.
- **The current destination** is shown by the accent, bold text and a
  filled pill behind the icon, plus `aria-current="page"`; never by
  colour alone. A page reached from a destination keeps that destination
  current; on Settings the gear is marked.
- **One header height**: `--header-h` is 56 px, set by the frame's
  `frame.css`, not by an app.
- **The settings page** is the app's, built from the frame's pieces:
  `displaySettings` (the language, where an app has two, and the theme,
  with the shared words) and `openReportDialog` (Report a problem); each
  app adds its own sections (its data, export and erase).
- **A toast leaves room**: the page keeps space under its last row while
  a toast shows, so it covers nothing. The frame's toaster sets
  `--toast-space`; what scrolls adds it to its bottom padding. In a
  native app `createToasts` of `packages/gjs` puts the toast above the
  bottom bar of the shown page, and what scrolls has the class
  `TOAST_ROOM`.
- **The sync icon "on this device only"** is a screen with a slash (not
  shared), never a phone; from 720 px the words "On this device only"
  stand beside it. Its toast offers **Set up sync** (Household's Connect
  a storage for the space), never Sync now: there is nothing to sync
  with (issue 97).
- **A heading that gets focus on a change of page** (for screen
  readers) shows no focus ring; every control does.

# Controls

- **Targets at least 44 × 44 px**, 8 px apart; list rows at least
  44 px high. What is not tappable (tags) does not look tappable.
- **Visible focus**: `--focus-width` (3 px) in `--focus` with
  `--focus-offset` (2 px), never removed from a control.
- **A choice of a few** (D2) is the frame's segmented buttons
  (`segmented`) for two to four short choices: the theme, the language,
  Mixtura's units. Beyond four, or for long labels, radio rows (Emptio's
  shown list). A select only from five choices on.
- **Selected is one look.** A selected tab, chip or segment looks the
  same whatever it means; a meaning of its own (Emptio's "Now") is a
  dot or a word beside it, never the fill of the control.
- **Erasing** something that Undo cannot bring back (all data of an app
  on this device) says what goes and is drawn in `--danger`; everything
  else acts at once with Undo. In Culina that is "Erase everything on
  this device" and nothing else: its rule "no alarm colour" stays for
  amounts, ratios and stock (D5, decided below).
- **Icon-only buttons** have an accessible name and a tooltip; icons
  are `aria-hidden`. An icon whose meaning is not common (the sync state)
  is explained where it is first met; an entry with no common sign (Emptio's
  Categories) has no icon but a link with its word in Settings.

# Copy

- Calm and factual; no exclamation marks, no emoji, no praise, no
  streaks. Numbers are shown against a range, never judged.
- Errors say what happened, what stays safe, and one action.
- English is canonical, German is complete. A thing that several apps
  show has one English and one German word, listed under
  [words](#words); the German terms of the kitchen are
  [Culina's table](../apps/culina/docs/design.md#german), those of the bar
  [Mixtura's](../apps/mixtura/docs/ui-strings.md#german).
- **The same choice has the same words in every app.** The theme: Follow
  device / Light / Dark (German: Wie das Gerät / Hell / Dunkel).
- **A period stands between sentences.** One sentence that stands alone
  (a title, a hint, a row, a banner, a toast) ends without one in every
  native app (the toolkit's rule P8), in Emptio on the web, whose strings
  its native app shows, and in the shared Report a Problem dialog.
  Culina, Mixtura and Household keep the period on the web, where such
  texts stand beside each other in paragraphs; Culina's native app takes
  it off where it draws a text, all but the steps of a recipe
  ([#207](https://github.com/nexumia-de/domus/issues/207)). The check is
  [`trailingPeriods`](../packages/gjs/docs/platform.md).
- Capitalisation is an [open question](#questions-for-the-owner).

# Words

One word for one thing in every app, web and native, English and
German ([#100](https://github.com/nexumia-de/domus/issues/100)). The
space's words are Household's ([screens](../apps/domus/docs/screens.md)).
The stock is one record per space that Mixtura and Culina share, so its
name and the word for a thing in it are the same in both; an app may
name its own view of it (Mixtura's native list is "Bottles"), and a word
of one app only (Culina's "Always there" for a staple) stays the app's.
`npm run words` (part of `npm run check`) reads this table and fails
when a string file of an app or a shared package uses a spelling of the
two "Not in" columns; it reads string literals only, so keys and code
names such as `makeable` stay.

| Thing                                                           | English  | German    | Not in English  | Not in German         |
| --------------------------------------------------------------- | -------- | --------- | --------------- | --------------------- |
| A household or this device alone, with what the apps keep in it | space    | Raum      |                 | `Space`, `Spaces`     |
| Where a space's files are kept and synced                       | storage  | Speicher  |                 |                       |
| What a space has, one record shared by the apps, and its screen | stock    | Vorrat    | `What is there` | `Bestand`             |
| The state of a thing in it                                      | in stock | im Vorrat | `at hand`       | `im Haus`, `zur Hand` |
| A drink or dish the stock covers                                | can make | machbar   | `makeable`      |                       |

# Icons

- **Interface icons**: own line drawings, 24 × 24 grid, 2 px stroke,
  round caps and joins, `currentColor`, no fill; the frame's are in
  `FRAME_ICONS`. No icon set is used.
- **App icons**: one family. A rounded square (`rx` 112 of 512) in the
  app's light accent with one white line glyph on the 24 × 24 grid scaled
  by 16 (`stroke-width` 1.75, so 28 of 512; round caps and joins), centred,
  plus a maskable variant (full bleed, the same glyph at 80 %) and the
  PNGs 192, 512 and maskable 512 made by the app's icon script. The glyph
  says what the app is for and agrees with the app's own interface icons:
  Mixtura a coupe glass, Culina a pot (Cook's icon), Emptio a checklist
  (its symbolic icon), Household a house. Two apps' glyphs must not share
  a silhouette. The native apps install the web app's `icon.svg`; their
  symbolic icons follow the glyph. Seen together on paper and on dark
  (160, 48 and 32 px, and the maskable ones under a circle at 48 px):
  [light](screenshots/app-icons-light.png),
  [dark](screenshots/app-icons-dark.png).

# Where the apps differ

Found in the review of 2026-11-28[^review] (Chromium at 390 × 844 and
1280 × 820, light and dark; no device, no screen reader, no person). The
issues are sub-issues of [#48](https://github.com/nexumia-de/domus/issues/48),
which also lists what was found in one app only. A row goes when its issue
is closed.

| Difference                                                                                                       | Apps | Issue                                                |
| ---------------------------------------------------------------------------------------------------------------- | ---- | ---------------------------------------------------- |
| Header case for titles and buttons in Mixtura ("Try a Swap") and in "Report a Problem…", sentence case elsewhere | all  | [#51](https://github.com/nexumia-de/domus/issues/51) |

# Questions for the owner

Each has the agent's proposal; nothing is decided until the owner says so.
D2 (the control for a choice of a few) and D3 (one breakpoint) were
decided by the owner on 2026-12-04 in
[#50](https://github.com/nexumia-de/domus/issues/50#issuecomment-7421872324),
as proposed: segmented buttons for two to four short choices, radio
rows beyond that or for long labels, no select for fewer than five; 720
px for all, Mixtura's two panes from 840 px. They are under
[Layout](#layout) and [Controls](#controls).

| #   | Question                                                                                    | Proposal                                                                                                                                                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Capitalisation of titles and buttons ([#51](https://github.com/nexumia-de/domus/issues/51)) | Sentence case in the web apps ("Try a swap", "Report a problem…"): three of four apps use it, Android's guidelines ask for it, German has no header case. Mixtura's copy rule changes with it; the native apps keep GNOME's header capitalisation, which their toolkit rules ask for. |
| D4  | Emptio's green-tinted neutrals                                                              | Keep: the tint is slight and tells the list apart; the accent table above is what the apps share.                                                                                                                                                                                     |

Decided by the owner:

- **D5, a danger colour in Culina** ([#56](https://github.com/nexumia-de/domus/issues/56),
  2026-12-04): yes, `--danger` for "Erase everything on this device" only,
  as Emptio and Household have it; the rule "no alarm colour" stays for
  amounts, ratios and stock.

# Checklist for a screen

At 360 × 720 and at desktop size, light and dark, English and German;
the app's own checklist (Mixtura's is the longest) comes on top.

- [ ] Colours, sizes and spacing are tokens; type is on the scale;
      numbers in columns are tabular.
- [ ] No horizontal scroll at 320 px and at 200 % text; nothing cut off.
- [ ] Every target is 44 px; focus is visible on every control and not
      on a heading.
- [ ] Header from the frame: title, back on a subpage, gear, sync icon;
      the current destination is right on every page.
- [ ] Native controls use the accent; selected looks the same
      everywhere; colour never carries a meaning alone.
- [ ] The same choice has the same words and control as in the other
      apps; texts follow the copy rules.
- [ ] A toast covers nothing; erasing uses `--danger`.

[^review]: By an agent in a session with the owner on 2026-11-28; the findings are the issues under [#48](https://github.com/nexumia-de/domus/issues/48).
