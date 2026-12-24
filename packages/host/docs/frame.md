---
type: Reference
title: Frame
description: The frame the household apps share (entry @nexumia-de/hospes/frame, frame.css and nav.css) - the header with the place and the actions, the small sync icon with its error banner, the toast with Undo, the navigation bar and rail, the segmented choice and the language and theme of every settings page - the tokens it reads and sets, and what is and is not tested.
tags: [frame, header, toast, sync, ui]
generated: { by: claude-code, at: 2026-11-21 }
---

# Frame

`src/frame/`, exported as `@nexumia-de/hospes/frame` (TypeScript),
`@nexumia-de/hospes/frame.css` and `@nexumia-de/hospes/nav.css`. Principle: header = place and actions,
body = the content, bottom = the input. Each app keeps its own navigation
entries, accent and tokens; what is here is the logic and the CSS of the
pieces that were the same in every app.

- `createHeader()`: `show({ title, back?, subtitle?, actions })`. The one
  `h1` of the page lives here; a subpage gets a back arrow on the left
  (`back` is a link, `{ href }`, or a button that runs the app's own
  history, `{ run }`; both take `attrs`, for example a focus key).
  `headerLink` and `headerButton` make icon-only actions (44 px, tooltip
  and accessible name; an icon the app drew gets the frame's icon class;
  an optional last argument adds attributes).
- `createSyncIndicator({ words, now, bannerText, retryLabel, say, retry, setUp?, syncNow?, go? })`:
  a small icon button for the state of the shown space, whose tap says
  the details (`statusText`) through `say(text, action)`, and a slim
  banner with Retry that is shown only on an error (`syncDisplay`:
  offline is not an error). The toast's action (`detailsAction`): a
  space on this device only has nothing to sync with, so it offers
  `setUp` (label `syncEn.setUp` / `syncDe.setUp`, "Set up sync" /
  "Abgleich einrichten"), which opens `setUp.href()`, the app's
  `householdHref(id, 'connect')` of the shown space (issue 97; nothing
  when the app names none); never Sync now. Every other state offers
  the app's `syncNow`, if it gives one (Emptio does). `go` opens the
  address (`location.assign` by default). `worstStatus(statuses)` picks
  the one status to show when an app counts several spaces (Mixtura's
  stock): failed, syncing, never, in step, device only.
- `householdHref(spaceId?, page?)` (main entry): `../`, a space
  `../#/spaces/<id>`, or its Connect a storage `…/connect`, the routes
  of Household one folder above every app.
- The title wraps to at most four lines (five with hyphens, see below; two in Culina, whose dish page has the name in full) and then ends in an ellipsis
  (`-webkit-line-clamp: 4`), in every app: a long title stays whole at
  the large text sizes (WCAG 1.4.4, 1.4.10) without a tall header (two and three lines cut "Daiquiri: versions" at 320 px and 200 % text, where the title column is 148 px wide and needs four, found by Mixtura's `e2e/reflow.mjs`). Mixtura's own
  override (unlimited wrapping) is gone.
- No word of the title is broken without a hyphen
  ([issue 152](https://github.com/nexumia-de/domus/issues/152): "Einstellunge/n"
  in Emptio at 320 px). `src/frame/title-fit.ts` measures the title when it
  is shown and when its width or the text size changes. A title whose words
  fit is left alone. Otherwise the heading gets `data-wrap="hyphens"`
  (`hyphens: auto`, by the page's `lang`, and a fifth line: hyphens leave
  lines shorter, and with four they cut off "Daiquiri: Versionen" at 320 px and
  200 % text), a no-break space wraps like any other, and while a word is
  still too wide the longest words get soft hyphens where a syllable starts
  (`softHyphens`): Chromium leaves a capitalised English word whole
  ("Mayonnaise") and no dictionary has "Humuhumunukunukuapua'a". These places
  are not always the ones of a dictionary ("Eins-tel-lun-gen").
  Only when even a syllable is wider than the line, `data-wrap="anywhere"`
  breaks at any letter (short words at 320 px and more than 200 % text, or in
  Culina's 104 px at 200 %). At 200 % text a long title can still end in an
  ellipsis: fewer of the shipped titles than with four lines broken at any
  letter, but a few that those held (such as "Griechischer Bauernsalat" in
  DejaVu Sans) now need a sixth line.
  The text of the `h1` then holds soft hyphens (U+00AD).
  [Before and after](screenshots/title-hyphens-320-de.png) in Emptio (title
  drawn a quarter larger, for a wider system font), Culina and Mixtura.
  **Test:**
  `test/title-fit.test.ts` (the places); `testing/title.mjs`
  (`titleFault`), at 320 px in English and German in Emptio's
  `e2e/title-scenario.mjs`, Culina's `e2e/title-words.mjs`, Mixtura's
  `e2e/reflow.mjs` and Household's `narrow` in `e2e/scenario.mjs`. Not
  checked: a real phone, Firefox, Safari, a screen reader.
- `pressHold(screen)`: `run(redraw)` redraws now or, while a finger or a
  mouse button is down on `screen`, once the press has ended and its click
  is through ([issue 255](https://github.com/nexumia-de/domus/issues/255),
  [issue 286](https://github.com/nexumia-de/domus/issues/286)). A button
  replaced between press and release gets no click. The hold ends just
  before the handlers of the click, so what a tap does redraws at once;
  what waited follows after the event. It also ends when the finger
  scrolls or has dragged something (with a mouse: an element that captured
  the pointer), and 0.3 s after a release without a
  click. A press on a `select` holds nothing: its list may swallow the
  release. Culina's "What I have" and "Cooking now" send only late answers
  through it, Mixtura every redraw (its page is drawn as a whole).
  **Test:** `test/press-hold.test.ts`; in Chromium, with the mouse and a
  touch, Culina's `e2e/tap-during-answer.mjs` and Mixtura's
  `e2e/late-answer.mjs`. Not checked: a real phone, Firefox, Safari, a
  `select` outside headless Chromium.
- `createToaster()`: one toast at a time, in the colours of the theme,
  gone after 5 s (8 s when it has an action; `TOAST_MS` of the main entry,
  which the native apps' toasts read too), with an optional Undo.
  The same in every app. It stays while focus is in it and the time
  starts again afterwards (WCAG 2.2.1: a keyboard user on Undo is not
  cut off; 8 s is the time for a hand to reach Undo, where Emptio's
  former 3 s / 4.5 s were too short on a phone). A resting pointer does
  not hold it: a toast under it would cover the button below for good.
  Timers are options. While it shows, it sets `--toast-space` (its height
  plus `--toast-bottom`) on the root element and removes it when it is
  gone; an app adds the variable to the bottom padding of what scrolls
  (Emptio's `.app-main`, Mixtura's `.pane-scroll`), so the last row is
  never under the toast (a `ResizeObserver` follows a line that wraps
  differently).
- Icons are own line drawings (`FRAME_ICONS`, `drawIcon`). The icon of
  "on this device only" (`local`) is a screen with a slash: the phone it
  was drawn as read as "mobile view". From 720 px (the breakpoint of
  Culina and Emptio; Mixtura's 840 px is D3 of the
  [design](../../../docs/design.md)) the sync button also shows the
  words (`fr-sync-word`, hidden from readers: the accessible name is the
  same as before).
- `createNav(label, entries)`: the navigation of an app with several
  destinations, `{ node, show(current, hrefs?) }`. Each entry has an id,
  a word, an address and a line icon; `show` marks the current one with
  `aria-current="page"` and can change addresses (Mixtura reopens a
  destination where it was left). `nav.css`: a bar at the bottom below
  720 px, a rail of at least `--rail-w` (88 px, wider where a word
  needs it) from 720 px (design D3), icon
  over word in both; the current entry is in the accent, bold, with a
  filled pill behind the icon. Where the bar stands in the page (grid
  area, sticky) is the app's layout. Settings is no entry: it is the
  gear in the header (`headerLink`, marked `aria-current` on Settings).
- `segmented({ name, label, options, current, pick, hint? })`: a choice
  of two to four short words as toggle buttons (`aria-pressed`) under
  their label (design D2); a tap marks the button at once and calls
  `pick`; a tap on the button already pressed does nothing (no
  `pick`, so a language is not kept again and the page not reloaded).
  Each button has `data-focus="<name>-<value>"`, the focus key
  of an app that redraws (Mixtura). `.fr-segmented` is also the look of
  an app's own segmented links (Mixtura's Stock views).
- `displaySettings({ texts, theme, lang? })`: the language (where an app
  has two) and the theme of every settings page, with the shared words
  `displayEn` / `displayDe` (Follow device / Light / Dark, Wie das Gerät
  / Hell / Dunkel). The app keeps and applies a value in `pick`, which
  says whether it was kept; when not, a line says so. Which language a
  choice means is `resolveLang(choice, navigator.languages)` of the main
  entry (`src/lang.ts`): German when chosen or when the device's first
  language is German, else English; `parseLangChoice` reads a stored
  value.
- `openReportDialog({ texts, appName, app, version })`: the Report a
  Problem dialog of the web apps, a modal `<dialog>` with its own
  stylesheet `@nexumia-de/hospes/report-dialog.css`; the token is kept by
  `browserTokenStore()` in localStorage
  ([feedback](../../../docs/feedback.md)). Checked in Emptio's browser
  check (`e2e/report-scenario.mjs`).

## Tokens

`frame.css` and `nav.css` have no colours. They read `--surface`,
`--surface-2`, `--text`, `--text-muted`, `--accent`, `--accent-soft`
(optional), `--border`, `--divider`, `--error-bg`, `--error-text`,
`--target`, `--radius`, `--radius-sm`, `--sp-1` to `--sp-4`, `--fs-xs`
to `--fs-lg`, `--focus-width` (optional). They set `--header-h` (56 px,
the one header height of every app) and `--rail-w` (88 px) on `:root`;
an app does not set them; `--content-w`, `--toast-bottom` (the toast's distance from the lower
edge, for an app with a bottom bar; set it on `:root`, where the toaster's
`--toast-space` reads it) and `--toast-z` are optional. An app puts the toast in a
positioned container at the lower edge of its content.

## Tested

`test/frame.test.ts` pins `syncDisplay` and `worstStatus`;
`test/display-texts.test.ts` the words of the theme and the language;
`test/lang.test.ts` which language a choice means. The DOM is checked in the apps'
browser checks (Emptio's: header per page, sync icon, banner with Retry,
toast in both colour schemes with Undo and its timing; the segmented
theme and language in Emptio's, Culina's and Household's; the bar and
the rail at 719, 720, 839 and 840 px in Mixtura's `e2e/breakpoint.mjs`,
the current entry in Culina's `e2e/navigation.mjs`), in Chromium only.
Not proven: a screen reader, real touch, another browser.

## Used by

Emptio (step 1), Mixtura (step 2) and Culina (step 3 of the
[shared shell](../../../docs/decisions/shared-shell.md)); the navigation
by Mixtura and Culina, `displaySettings` by all four web apps, Household
too, which has none of the other pieces yet (step 4). Mixtura redraws
the whole page from its store, so it makes the frame once and puts the
same nodes into every redraw (a toast keeps its timer); a modal sheet
makes the header `inert` for the time it is open. Culina's screens draw
only their content and say their title, subtitle and way back to the
shell (`pageHead`), which puts them into the one header; the back arrow
of a page opened from a list is a link that goes back in the history,
the sync icon shows the stock's state on the screens that read it (Cook,
the stock screens, a dish and its cooking), and a redraw of the header
keeps the focus on the control that had it.
