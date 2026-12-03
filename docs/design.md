---
type: Specification
title: Design of the household apps
description: What Household, Mixtura, Culina and Emptio share in look and use - the principle, the tokens and the four accents, type and spacing, layout, the frame, controls, copy, icons - where the apps still differ (review of 2026-11-28, with issues), the questions for the owner, and the checklist for a screen.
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
`--target`, `--header-h`, `--focus-width`, `--focus-offset`. An app adds
names for what only it has (`--now` in Emptio, `--dim` in Culina).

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
- **Two layouts.** Below the breakpoint one pane, with a bottom
  navigation where an app has several destinations. Above it a rail or
  side column; a list and its detail side by side where the app has a
  list (Mixtura); otherwise the content centred, at most `--content-w`.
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

- **The current destination** is shown by the accent, bold text and a
  shape (a pill or a bar), plus `aria-current="page"`; never by colour
  alone. A page reached from a destination keeps that destination
  current.
- **A toast leaves room**: the page keeps space under its last row while
  a toast shows, so it covers nothing. The frame's toaster sets
  `--toast-space`; what scrolls adds it to its bottom padding.
- **The sync icon "on this device only"** is a screen with a slash (not
  shared), never a phone; from 720 px the words "On this device only"
  stand beside it.
- **A heading that gets focus on a change of page** (for screen
  readers) shows no focus ring; every control does.

# Controls

- **Targets at least 44 × 44 px**, 8 px apart; list rows at least
  44 px high. What is not tappable (tags) does not look tappable.
- **Visible focus**: `--focus-width` (3 px) in `--focus` with
  `--focus-offset` (2 px), never removed from a control.
- **A choice of a few** (theme, units) is one kind of control in every
  app; which kind is an [open question](#questions-for-the-owner).
- **Selected is one look.** A selected tab, chip or segment looks the
  same whatever it means; a meaning of its own (Emptio's "Now") is a
  dot or a word beside it, never the fill of the control.
- **Erasing** something that Undo cannot bring back (all data of an app
  on this device) says what goes and is drawn in `--danger`; everything
  else acts at once with Undo. Culina has no alarm colour by its own
  rule; see D5.
- **Icon-only buttons** have an accessible name and a tooltip; icons
  are `aria-hidden`. An icon whose meaning is not common (the sync state,
  the categories) gets a word on a wide screen or is explained where it
  is first met.

# Copy

- Calm and factual; no exclamation marks, no emoji, no praise, no
  streaks. Numbers are shown against a range, never judged.
- Errors say what happened, what stays safe, and one action.
- English is canonical, German is complete; the German terms are
  [Culina's table](../apps/culina/docs/design.md#german), the same word
  for the same thing in every app.
- **The same choice has the same words in every app.** The theme: Follow
  device / Light / Dark (German: Wie das Gerät / Hell / Dunkel).
- Capitalisation is an [open question](#questions-for-the-owner).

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

| Difference                                                                                                                                 | Apps                    | Issue                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------- | ---------------------------------------------------- |
| Culina is not on the frame: the header shows the app name, the body has its own "Back to the list"                                         | Culina                  | [#49](https://github.com/nexumia-de/domus/issues/49) |
| Settings are segmented buttons, radio groups or selects; the theme is "Follow device", "Follow System", "Follow system" or "As the device" | all                     | [#50](https://github.com/nexumia-de/domus/issues/50) |
| The current destination is a pill (Mixtura) or a bar with a tinted cell (Culina); the header is 56 px or 52 px (Emptio)                    | Mixtura, Culina, Emptio | [#50](https://github.com/nexumia-de/domus/issues/50) |
| Header case for titles and buttons in Mixtura ("Try a Swap") and in "Report a Problem…", sentence case elsewhere                           | all                     | [#51](https://github.com/nexumia-de/domus/issues/51) |
| Erasing is drawn in `--danger` in Emptio and Household, like any button in Culina                                                          | Culina                  | [#56](https://github.com/nexumia-de/domus/issues/56) |
| Native radios in the accent, except in Emptio (the browser's blue)                                                                         | Emptio                  | [#58](https://github.com/nexumia-de/domus/issues/58) |
| Breakpoint 840 px (Mixtura) and 720 px (Culina, Emptio)                                                                                    | Mixtura, Culina, Emptio | D3 below                                             |

# Questions for the owner

Each has the agent's proposal; nothing is decided until the owner says so.

| #   | Question                                                                                    | Proposal                                                                                                                                                                                                                                                                              |
| --- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Capitalisation of titles and buttons ([#51](https://github.com/nexumia-de/domus/issues/51)) | Sentence case in the web apps ("Try a swap", "Report a problem…"): three of four apps use it, Android's guidelines ask for it, German has no header case. Mixtura's copy rule changes with it; the native apps keep GNOME's header capitalisation, which their toolkit rules ask for. |
| D2  | The control for a choice of a few                                                           | Segmented buttons for two to four short choices (Mixtura), radio rows beyond that or for long labels (Culina); no select for fewer than five.                                                                                                                                         |
| D3  | One breakpoint                                                                              | 720 px for all; Mixtura's two panes need 88 + 380 + 360 px and fit from 840 px, so Mixtura keeps 840 for its panes only.                                                                                                                                                              |
| D4  | Emptio's green-tinted neutrals                                                              | Keep: the tint is slight and tells the list apart; the accent table above is what the apps share.                                                                                                                                                                                     |
| D5  | A danger colour in Culina                                                                   | Add `--danger` for "Erase everything on this device" only, as Emptio and Household have it; the rule "no alarm colour" stays for amounts, ratios and stock.                                                                                                                           |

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
