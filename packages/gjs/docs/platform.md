---
type: Reference
title: Platform pieces
description: What GJS lacks (Web Crypto, random bytes, fetch, files, structuredClone) and how src/ fills each behind the interface the host package already takes, joining, creating and leaving a space, text fields in a list that scrolls by touch, the preferences file, the style helpers, the toasts, the app menu with the About dialog, the preferences' choice rows and join group, the accent and the focus of a pushed page, which GJS drops callbacks during a garbage collection, with what the checks prove and what nobody verified.
tags: [gjs, platform, crypto, fetch, files, native]
generated: { by: claude-code, at: 2026-11-21 }
sources:
  - id: noble
    title: '@noble/ciphers and @noble/hashes 2.5.0 (MIT), licence read from their LICENSE files'
    url: https://github.com/paulmillr/noble-ciphers
  - id: emptio
    title: 'Emptio: native Linux app (where these pieces were first built)'
    url: ../../../apps/emptio/docs/native-linux.md
  - id: gjs-news
    title: 'GJS: NEWS, "callbacks: fix sweeping check for incremental GC" (!859, !950) under 1.81.90, and the source at the tags named (read 2026-12-24)'
    url: https://github.com/GNOME/gjs/blob/1.90.0/NEWS
---

# Platform pieces

Built for Emptio's native app on 2026-11-20[^emptio] and moved here on
2026-11-21, when Mixtura's native app became the second that needs them
([decision](../../../docs/decisions/native-linux-gjs.md)). The code is
unchanged by the move.

GJS 1.80 has no `crypto`, `fetch`, `structuredClone` and no IndexedDB.
The host package takes each as an interface, so each piece fills one:

| Missing                    | File            | Filled by                                                                                                                                         |
| -------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Web Crypto                 | `subtle.ts`     | The subset the host package calls (HKDF-SHA-256, AES-256-GCM) on `@noble/hashes` and `@noble/ciphers`[^noble]; anything else throws               |
| Random bytes, `randomUUID` | `random.ts`     | `/dev/urandom` through GIO; `installWebPlatform(randomBytes)` puts `crypto` and `structuredClone` on the global object where the host has none    |
| `fetch`, `Response`        | `soup-fetch.ts` | libsoup 3, no cookies, no cache; a request with no answer rejects with a `TypeError` as in a browser, which the adapters turn into "unreachable"  |
| IndexedDB                  | `gio-files.ts`  | The host package's file store (`createFileStore`) on JSON files in a folder, written atomically and readable by the user only (they hold secrets) |
| `structuredClone`          | `subtle.ts`     | A JSON copy: what the stores copy is JSON                                                                                                         |

`node-files.ts` is the same `Files` on Node's `fs`, for the recorded
data of the checks and for tests; it is a separate entry
(`@nexumia-de/gjs/node-files`) because the main entry imports `gi://`.

# Around the pieces

- **`join.ts`**: `joinByLink(store, text, token)` stores a space from a
  pasted invitation link (the link carries the storage, the secret and,
  when the inviting person included it, the access). The Household app
  also tests the storage before it stores the space; here the first sync
  cycle says whether it works. Results: `ok` with the space id and name,
  or one of `empty`, `not-an-invitation`, `needs-token`, `already-here`.
- **`prefs.ts`**: `filePrefs(files)`, the `get` and `set` of an app's
  small preferences (`prefs.json` beside the data).
- **`language.ts`** (entry `@nexumia-de/gjs/language`): defines
  `navigator.languages` from the device's locale, because GJS has none and
  a web app's shared code (Culina's) chooses its texts and decimal mark from
  it when its modules load. Imported first in an app's `main.ts`. Also
  `deviceLang()`, German or English.
- **`texts.ts`** (entry `@nexumia-de/gjs/texts`, pure): the texts the
  native apps have in common in English and German: the style choice, the
  spaces' headings, joining by link and its errors, the sync status words,
  the retry and support words. All three native apps use it (Emptio and
  Mixtura since step 5 of the [shared shell](../../../docs/decisions/shared-shell.md));
  an app spreads `sharedEn` / `sharedDe` and adds only its own texts.
- **`periods.ts`** (entry `@nexumia-de/gjs/periods`, pure):
  `trailingPeriods(texts)` lists the dotted paths of the texts of one
  sentence that end with a period (the toolkit's page composition rule
  P8); a function is called with numbers, a text with a line break and
  the abbreviations "Min.", "Std." and "Sek." are left alone. The strings
  test of each native app and the shared texts' test call it.
  `hasTrailingPeriod(text)` says the same of one text; the period of an
  initial ("E. Smith") begins no second sentence. `withoutPeriod(text)`
  takes it off a text written for the web, where a page draws it:
  Culina's native app does it everywhere
  ([native app](../../../apps/culina/docs/native-linux.md)), Mixtura's
  with the list package's words.
- **`create.ts`** (pure): `createFromForm(form, deps, { publicAllowed })`
  creates a space from the native form: a name, and a GitHub repository
  with a token or a WebDAV folder (https address, user name and password
  optional). The fields are checked with the host package's rules
  (`cleanSpaceName`, `isRepository`, `isWebdavAddress`, which reads the
  address without `URL`, which GJS lacks); a GitHub repository is looked
  at first, as the Household app does (`testGithub`, `githubVerdict`): a
  read-only token is refused, a public repository is used only after the
  person agreed. Then the host package's `createSpace`, the same as the
  Household app's, stores the space, writes its name in the collection
  `space` and runs one cycle; when that cycle fails nothing stays on the
  device. Results: `ok` with id and name, a field (`name`, `repository`,
  `token`, `address`), `readonly`, `public`, or `failed` with the
  storage's failure code. The token is asked for like joining asks for
  one, in a password row, and is kept with the space in the private
  spaces file, as a joined space's token is. A WebDAV folder is not
  tested before: the first cycle is the test, as in the Household app's
  `createSpace`.
- **`spaces.ts`** (GTK): `spacesGroup(options)`, the preferences' Spaces
  group of every native app: a row per space with a check button to show
  it and a button to leave it, and a row **Create a Space** that pushes a
  page onto the preferences dialog (swipe back leaves it; Create sits in
  the bottom bar, within reach of the thumb). Choosing another space takes
  the window's toast away first (`clearToast`): its Undo would work on the
  space chosen (issue 236).
  [Spaces in the preferences](#spaces-in-the-preferences).
- **`rows.ts`** (GTK): `editOnTap(row)`.
  [Text fields in a scrolling list](#text-fields-in-a-scrolling-list).
- **`toasts.ts`** (GTK): `createToasts(nav)`, the `AdwToastOverlay` that is
  the window's content and `toast(text, undo)` for the app's pages: 5 s, 8 s
  with Undo, the web frame's timing (`TOAST_MS` of the host package, one
  constant for both). The text is never read as markup. One too long for
  a line beside the buttons stands on as many lines as it needs, at most
  420 px wide (a toast's own title ends in "…", and "Alle 2 standen sch…"
  said nothing at 360 px, issue 263); a word longer than a line is
  broken, so the button stays on the screen. The label requests the height
  of its lines as well as its width: GTK gives a row's children the row's
  height, and a wrapping label in a row lower than its lines asks for the
  width at which its text fits that height. It took that width from the
  button ("Rüc…" beside "14 Markierungen entfernt", issue 316). Where it makes
  the toast lower, the button stands under the text instead of beside it: at
  200 % a phone leaves about 50 px beside "Rückgängig", and the text ran over
  the window's edge on 20 lines (issue 325). The two heights are compared, so
  there is no text size or width to choose; at 100 % and 360 px the texts of
  the check keep the button beside them. libadwaita has no such layout, so
  that button is one of ours in the toast's custom title. A new toast takes
  the place of the one before, as in the web frame (libadwaita would let
  it wait, and the Undo on the screen would belong to an older action,
  issue 227); `clear()` takes it away for an action that says nothing, and
  `notice(text)` says what is no action of the person ("Syncing …") only
  while no Undo shows. The toast stands 12 px above
  the bottom bar of the shown page, whatever its height
  (`toast-place.ts` follows the `bottom-bar-height` of the page's
  `AdwToolbarView`, also while a toast shows). That property changes while
  GTK allocates the page; a style changed there reaches the toast with the
  size measured before, and GTK logs criticals from `gtk_widget_measure`.
  So the margin changes in a tick callback, at the start of the next frame
  (issue 268). The same style sheet limits the corners of every toast, a
  dialog's too, to a radius of 30 px: libadwaita draws a pill of any height,
  and at six lines its corners took the first and last letters (text at
  125 %, issue 322). A toast of one line stays a pill. A scrolling column with
  the style class `TOAST_ROOM` gets the toast's height as room under its
  last row meanwhile, so
  a toast covers nothing (issue 232). The overlay is around the
  navigation view and not inside a page, so a toast outlives the page it
  was said on (Remove on an entry goes back to the list). `dialogToasts(dialog)` is for a preferences
  dialog: `say(text)` shows the whole text on as many lines as it needs
  (a toast's own title has one line and ends in "…" at 360 px, issue 217),
  as wide as the dialog's content has room for (a limit of 28 characters
  pushed it over the window's edge at 150 %, issue 322),
  for 8 s, a new one replaces the old one, and `dismiss()` takes it away.
  Only for what belongs to no field.
- **`field-message.ts`** (GTK): `fieldMessage(field)`, what is wrong with a
  text field, said at the field: `line` is a row for the group right above
  the field, `say(text)` shows it whole, marks the field (`error`, and
  invalid for a screen reader), focuses it and scrolls both into view;
  typing into the field or `clear()` takes it away. Not a toast, because a
  toast covered the very field at the bottom of the page. `say` returns
  false and says nothing when the field is not on the screen (the page was
  left while the storage was asked, the other storage was chosen); the caller
  then says it in a toast.
- **`app-menu.ts`** (GTK): `installAppMenu(application, options)` returns the
  main menu and adds its actions: the app's own `entries` (Emptio's Sync Now
  with Ctrl+R and Categories), Preferences, Report a Problem and About. The
  About dialog's developer, licence, website, `issue_url` and support link
  are the same in every app; the comments and a legal section for data that
  is not the project's own are parameters.
- **`choice.ts`** (pure): `STYLES` and `choiceOf(list, stored)`, the stored
  choice or the first of the list. **`choice-row.ts`** (GTK):
  `choiceRow(options)`, a combo row that keeps a choice in the preferences
  file at once (Mixtura's units), and `styleRow({ texts, prefs, key })`,
  Follow System, Light or Dark, drawn at once.
- **`join-group.ts`** (GTK): `joinGroup(options)`, the preferences' Join a
  Space group: the link and the token, each with an apply button that joins
  (the link's own goes once it is used, so a token entered afterwards needs
  one). An error is said at the field to change (`field-message.ts`), and
  what the token field says goes when the link changes; a
  joined space closes the dialog, is shown and said in the window.
- **`style.ts`**: `applyStyle('system' | 'light' | 'dark')` for
  libadwaita's colour scheme, and `addStyle(css)` for the app's one
  stylesheet (its accent colour and the 44 px controls).
- **`accent.ts`** (pure): `accentCss('#rrggbb')`, the stylesheet lines
  that make the colour the app's accent with white text on it, both ways
  libadwaita reads one (`@define-color` for 1.5, `--accent-*` for 1.6 and
  newer). It throws for a colour that is not `#rrggbb` or carries white
  text below 4.5 : 1, so a wrong colour stops the smoke check. Each app
  passes its colour from the [root design](../../../docs/design.md#accents)
  (Mixtura `#9a4a12`, Culina `#a02b45`, Emptio `#1f6b4a`).
- **`focus.ts`** (GTK): `keepFocusOff(window, nav)`, called after
  `window.present()`: no widget has the focus when the window opens or
  a page is pushed onto the navigation view. GTK focuses a window's
  first focusable widget and libadwaita's navigation view moves the
  focus into a pushed page, so a page that starts with a text field
  opened with it focused (Emptio's entry page: the on-screen keyboard
  covered the page, a stray key replaced the name). Going back is left
  alone: the page underneath gets back the widget it had.
- **`keyring.ts`**: `createKeyring({ appId, labels, memoryEnv })`,
  secrets by kind in the keyring through libsecret (loaded with
  `imports.gi`, so a missing typelib does not stop the app; in the
  Flatpak through the Secret portal). Without libsecret or a daemon a
  secret is kept in memory for the session.
- **`report-dialog.ts`**: `installReport(application, options)` adds
  `app.report-problem` with the Report a Problem dialog, and
  `reportIssueUrl(app, version)` is the About dialog's `issue_url`
  ([feedback](../../../docs/feedback.md)). The token is the keyring's
  kind `github-token`; `DOMUS_TEST_KEYRING=memory` keeps checks off the
  real keyring.

# Spaces in the preferences

Leaving is the Household app's **Remove from this device**
(`apps/domus/src/screens/space.ts`): the space is taken out of the
store with `removeSpace`, which deletes the space, its secret, the
storage access and every collection the store kept of it. A native app
has a store of its own (`$XDG_DATA_HOME/<app>`), so leaving in one
native app leaves the others and the other devices as they are; the
files in the storage stay. An `AdwAlertDialog` asks first, with Leave as
the destructive answer and Cancel as the default, and says this; for a
space on this device only it says that nothing of it exists anywhere
else and it is gone for good. Afterwards the app reads its spaces again;
with none left it makes a new one on this device (`ensureSpace`), and a
choice that named the left space falls back (`pickSpace`). A cycle or an action that is still running when the space is left
writes no file for it again: the host's file store drops writes for a
space it removed ([ordering](../../host/docs/sync-orderings.md#spaces-coming-and-going));
the storage write of a cycle already under way still happens.

Creating is `createFromForm` (above). Inviting someone stays in the
Household app in a browser: the native apps make no invitation link.

# Text fields in a scrolling list

The owner could not scroll a list of text fields on Phosh (Emptio's
categories, an entry's fields, the join and create rows of the
preferences). With `editOnTap` below, the owner still could not scroll
Emptio's categories on the phone in 0.3.0
([issue 162](https://github.com/nexumia-de/domus/issues/162)); no
phone was used, and the likely cause, a touch that stops a flick, was
found later without one (issue 164, below). Emptio's categories have no text field
in the list since: a row shows the name, and only its pencil puts a
field in its place (Emptio's [native app](../../../apps/emptio/docs/native-linux.md)). GTK's text widget takes the keyboard focus the moment a
finger touches it (GTK 4.14 `gtk/gtktext.c`,
`gtk_text_click_gesture_pressed`: `gtk_widget_grab_focus`, then the
touch is claimed), and libadwaita's entry row does the same for a touch
on its edges (1.5 `src/adw-entry-row.c`, `pressed_cb`). So a drag that
starts on a field focuses it before the scrolled window can tell the
drag from a tap: on Phosh the on-screen keyboard comes up, the window
shrinks and the list is scrolled back to the focused field. Every row of
Emptio's categories is a field, so nearly every drag started on one.
That chain is read from the sources; it was not seen on a phone.

`editOnTap(row)` changes this for touch only. A controller in the
capture phase sees every press before the row's widgets do: for a touch
(`TOUCH_BEGIN`) it turns the text widget's `focus-on-click` off
(unfocused, its press handler then returns before it focuses or claims
the touch) and sets the row's own click gesture to no phase; for a mouse
or a pen (`BUTTON_PRESS`) it puts both back, so a click puts the cursor
where it is, a press and drag selects and the context menu is there, as
in GTK. After a touch, a click gesture of the row focuses the field on
the **release** of a tap that did not become a scroll (the scrolled
window claims a drag past the threshold and cancels the tap), unless the
tap was on a button or switch of the row; the cursor is put at the end
of the text. A focused field behaves as GTK's own. Every `AdwEntryRow`
and `AdwPasswordEntryRow` of the native apps is made through it, except
the fields Emptio's categories open by their pencil (focused on purpose).

A touch that lands while the list still moves (kinetic scrolling after
a flick) only stops the list ([issue 164](https://github.com/nexumia-de/domus/issues/164)).
GTK stops the scrolling on that touch and still passes it on as a tap
(GTK 4 `gtk/gtkscrolledwindow.c`, `scrolled_window_drag_begin_cb`
cancels the deceleration, nothing else), so the field under the finger
was focused twice over: by the tap of `editOnTap`, and by the list box,
which focuses a row on the release of a tap when the row's own
`focus-on-click` is on (`gtk/gtklistbox.c`,
`gtk_list_box_click_gesture_released`); an entry row passes that focus
to its text. On a phone that is the keyboard coming up and the list
jumping back to the field, after nearly every flick on a page that is
mostly fields. `editOnTap` now notes when the lists around the row last
scrolled (the adjustments' `value-changed`, watched once each when the
row is mapped); a touch that begins within 150 ms of a scroll step
focuses nothing, and for a touch the row's `focus-on-click` is off as
well (put back for a mouse or a pen). The next tap on a list at rest
focuses as before.

What was tried for issue 164, without a phone: the drags of a finger
(steps of 2 px every 8 ms, straight and with a sideways drift, a pause
of 300 ms before moving, a nudge below the drag threshold), a flick and
a tap 150 ms after it, a tap at rest, with `editOnTap` and with plain
rows as the control, in Broadway and on a real Wayland compositor:
mutter 48 headless (`--virtual-monitor 360x720`) with the touches sent
through its RemoteDesktop D-Bus API (a screen-cast stream of the monitor
is needed for absolute touches, and the first touch of the new virtual
touchscreen is lost). Both gave the same: with `editOnTap` a drag
scrolls and focuses nothing, a tap focuses, and only the tap that stops
a flick focused a field; plain rows focus on every drag. A press held
for 600 ms and then dragged scrolls no list in GTK, with or without a
field (the scrolled window's long press stops its drag); that is GTK's
own and not treated. Not treated either: a flick on a list that is
already at its end does not change the adjustment's value (GTK only
overshoots), so a tap right after it still focuses the field under the
finger; the scrolled window's `edge-overshot` fires once, when the drag
passes the edge, not while the list springs back, so it is no better
signal (seen in Broadway in the review of pull request 170). Not tried:
Phosh, phoc and squeekboard, a real finger and the scale of a phone's
screen.

Not treated, because no drag in a scrolling area can start on them: the
add field of Emptio's list (`list-page.ts`) and the search fields of
Mixtura's drinks and bottles and Culina's stock are in the bottom bar of
their page (`AdwToolbarView`), outside the scrolled window.

What proves it: `npm run interact -w @nexumia-de/gjs`
([tooling](tooling.md#broadway)), a window of 30 text fields made
through `editOnTap` (`src/rows-check.ts`) driven by touch in Broadway
at 360 × 720; the window prints its scroll position, the focused field
and, at every touch, how long ago the list last moved. A drag of a
finger that starts on a field scrolls the list and focuses nothing; a
tap that stops a flick (the window saw the list move less than 100 ms
before) focuses nothing, which fails on the code before issue 164 (the
field under the finger was focused); a tap at rest focuses the field; a
mouse click focuses another. The control runs the same touches on plain
rows: the drag and the tap that stops a flick focus a field there.
Broadway has no on-screen keyboard, so the keyboard coming up and the
window shrinking are not reproduced; the focus is what brings them up.
Until issue 162 Emptio's categories were the proof (a drag on a name,
then a key and Enter renamed nothing); they have had no fields since.
No phone was used.

# What the checks prove

- `test/subtle.test.ts`: the subset against Node's real Web Crypto, the
  same derivations and files sealed by one opened by the other, through
  the host package's own code, in both directions, plus the fixed vector
  of the host package. Proves the bytes; not GJS.
- `test/join.test.ts`: joining against the shared database in memory,
  with links made by the host package's own code.
- `test/create.test.ts`: creating from the form against the shared
  database in memory, a small adapter and a fake look at GitHub: each
  wrong field, a public repository only when agreed, a read-only token
  never, a failed look or cycle leaves nothing behind. The rules
  themselves are tested in the host package (`space-setup.test.ts`).
- `test/accent.test.ts`: the stylesheet lines, the contrast of the
  three apps' accents with white (computed after WCAG 2.2) and the
  refused colours. Not that libadwaita draws them: the apps' screenshots
  and Emptio's interaction check (its add and Save buttons measured in
  the accent) show that, under libadwaita 1.7 in Broadway.
- `test/choice.test.ts`: `choiceOf` with a known choice, none and an
  unknown one.
- `createToasts`, `app-menu.ts` and `choice-row.ts` have no test of their
  own: the apps' interaction checks use the toast with Undo and open
  Preferences and About through their actions; Emptio's step 3b pins that
  a new toast replaces the old one and `clear()`, its step 13c the room under the last row, its step 3c a bar
  that grows; Mixtura's and Culina's use the search field while a toast shows (issue 232). `notice` is not pinned.
  `interact-messages.mjs` pins that a long text with Undo shows whole at 360 px, that its Undo works and that a short text has one line (fails
  on 666259c8), and that a word longer than a line leaves the Undo on the screen (fails on 23f3c5bd),
  and that seven texts of growing length, from below one line to three, stand whole beside a whole Undo or Rückgängig
  (fails on 79afee37); not a newer libadwaita than 1.5 or the room under a toast of several lines.
  `interact-large-text.mjs` pins that the letters of three long toasts, one of them a dialog's, stand on the toast with
  2 px around each line, at 100 %, 125 %, 150 % and 200 % in German and 125 % and 200 % in English (up to 150 % fails on
  9e23130a), that every line is in the window (fails on 6598bcc2, German at 200 %) and that the Undo beside or under the
  text works; not text above 200 %, a second tap on an Undo under the text while its toast fades, the dark style, a newer
  libadwaita than 1.5 or a phone.
- `field-message.ts`, `dialogToasts`, `join-group.ts` and the errors of the
  Create a Space page are checked by `tooling/interact-messages.mjs`
  ([tooling](tooling.md#broadway)) at 360 × 720 in English and German under
  libadwaita 1.5: each message is whole and in view, its field marked and
  focused, a token applied from its own row joins the space, and an answer
  about the token that comes after its page was left is a toast. Not the
  on-screen keyboard, a screen reader or a real phone; the look at GitHub
  is a fake that refuses.
- `keepFocusOff` is checked by Emptio's interaction check: a key typed
  on the opened entry page goes into no field (fails without it: the
  name became "x").
- `rows.ts` is checked by the package's own interaction check
  (`tooling/interact-rows.mjs`, above); `spaces.ts` by each app's
  interaction check: choose another space while a toast offers Undo,
  create a space against the fake GitHub and leave it ([tooling](tooling.md#broadway)).
- `src/smoke.ts` (run by each app, [tooling](tooling.md#smoke)): in real
  GJS, the fixed vector, random bytes, the file store, and two folders as
  two devices through sync cycles against the fake of GitHub's API on
  localhost; the sealed file holds none of the record's text; the spaces
  file is private (mode 600).

# Garbage collection

GJS collects garbage in steps. Before 1.81.90 it dropped every callback
that fell between two steps of a sweep ("Attempting to run a JS callback
during garbage collection"): an idle source or timer never came back, and
taps were lost. GJS 1.81.90 narrowed that guard[^gjs-news]: up to 1.81.2
`gi/function.cpp` and `gi/value.cpp` ask `gjs->sweeping()`, which stays true
from the first step of a sweep to its last (read at 1.80.2, 1.81.1 and
1.81.2; gone at 1.81.90, 1.82.0, 1.84.0, 1.86.0, 1.88.0 and 1.90.0). Now
they ask `JS::RuntimeHeapIsCollecting()` (read at 1.88.0 and 1.90.0), which
is true only while the collector itself runs. So a newer GJS can still log
the message, for a callback the collector itself sets off (an object
destroyed by it), but an idle source, a timer or a tap from the main loop is
never dropped.

**The installed apps are not affected.** Their Flatpaks use the GNOME 51
runtime; GNOME 51's GJS is the 1.90 series, so no work in them (Culina's
flavour data, Cook's list and finder, the long lists of Mixtura and
Emptio) needs to finish a collection. Tried on 2026-12-24 with "What it
can become", the work that is known to stop, without its workaround:

| GJS                                        | Runs that stopped for good |
| ------------------------------------------ | -------------------------- |
| 1.80.2 (Ubuntu 24.04, the checks' system)  | 3 of 4                     |
| 1.90.0 (Ubuntu's package, not the runtime) | 0 of 8                     |

Reading the flavour data in an idle source, with 40 timer calls after it
that each make 4000 objects, lost nothing in 12 runs on either.

Any work, not only that of one page: five idle sources that only make
objects beside a timer of 20 ms, for 12 s. On 1.80.2 both went silent for
good after less than 2 s, on 1.90.0 neither did (30 045 idle turns, the
longest pause 16 ms).

**Ubuntu 24.04 is affected**, where CI's smoke checks and the interaction
checks run: a check that hangs there with the message above in GJS's log
has met this and not a defect of the app. `idleTurns` in Culina
(`apps/culina/packages/linux/src/ui/idle.ts`) finishes a collection on such
a GJS, because its smoke check needs it. It moves here when a second check
does.

# Not verified

- GJS in the GNOME 51 runtime itself: Flathub is not reachable from the
  cloud environment, so 1.90.0 was tried from Ubuntu 26.10's package.
- The `gi://` calls have no types (`gi.d.ts`); the smoke run and the
  apps' screen checks are what checks them.
- A second process on the same folder: the file store expects one.
- The real GitHub and a WebDAV server; a phone. Creating a WebDAV space
  is tested in Node only.
- At 360 × 720, with a mouse, Broadway took no further click in the
  preferences after the create page was pushed (GTK warned "Broken
  accounting of active state"); touches worked, and at 1000 × 700 mouse
  clicks worked. Whether a real compositor with a mouse at that width
  shows the same was not tried.
- `installWebPlatform` leaves a global `crypto` alone if one exists, so
  a future GJS with Web Crypto would use its own; nobody tried one.
