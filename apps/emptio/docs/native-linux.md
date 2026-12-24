---
type: Specification
title: Native Linux app
description: Emptio as a GTK 4 and libadwaita app on GJS for Phosh and the desktop (packages/linux, app id de.nexumia.Emptio) - what it shares with the web app, the pieces GJS lacks and how they are filled (Web Crypto subset, fetch on libsoup, a file store), the pages, joining a space by invitation link, how it is built, run and packaged, what the checks prove and what nobody verified.
tags: [linux, gtk, libadwaita, gjs, phosh, flatpak, native]
generated: { by: claude-code, at: 2026-11-20 }
sources:
  - id: decision
    title: 'Decision: native Linux apps in GJS'
    url: ../../../docs/decisions/native-linux-gjs.md
  - id: gtk-rules
    title: 'phosh-toolkit: agent rules for Phosh GTK apps'
    url: https://github.com/nexumia-de/phosh-toolkit/blob/main/agents/gtk-app.md
  - id: noble
    title: '@noble/ciphers and @noble/hashes 2.5.0 (MIT), licence read from their LICENSE files'
    url: https://github.com/paulmillr/noble-ciphers
---

# Native Linux app

Decided by the owner on 2026-11-20[^decision]: real libadwaita screens
in GJS, Emptio first. `packages/linux` (`@emptio/linux`) is that app.
The GTK rules of the toolkit[^gtk-rules] apply to it and to nothing else
in Emptio.

# What is shared

Everything but the screens. The native app bundles the engine, the host
package and the web app's screen-free core (`@emptio/app/core`:
`createApp`, the actions, the categories, the status words, the texts in
English and German). So the rules, the records, the sealed files and
the sync loop are the same code, and a native device and a browser are
two devices of one space.

# What GJS lacks

GJS 1.80 has no `crypto`, `fetch`, `structuredClone` and no IndexedDB.
The pieces that fill each (a Web Crypto subset on `@noble/hashes` and
`@noble/ciphers`[^noble], random bytes, `fetch` on libsoup 3, the host
package's file store on GIO, the preferences file, the style helpers and
joining a space by link) were built here first and have been in the
shared package `packages/gjs` (`@nexumia-de/gjs`) since 2026-11-21,
when Mixtura's native app became the second that needs them
([platform pieces](../../../packages/gjs/docs/platform.md)). Emptio
imports them from there; the data lives in `$XDG_DATA_HOME/emptio`, and
the device's language is read from `GLib.get_language_names()`.

# Pages

One `AdwNavigationView` in one window; every page opened from another
is pushed, so swiping back works.

- **Amount**: while a name is typed its amount shows in a field above it,
  filled from the front of the name as [on the web](behaviour.md#the-list)
  ([light](screenshots/native-amount-360x720-light.png),
  [dark](screenshots/native-amount-360x720-dark.png),
  [desktop](screenshots/native-amount-1000x700.png), issue 232).
- **List**: groups per priority and one for bought entries with "Clear
  bought"; a row has a check button and opens the entry. The add field,
  the priority and the add button are in a bottom bar. Space name and
  sync status are the header's subtitle. A toast (ticking, removing,
  clearing with Undo) stands above the bottom bar, so the add field can be
  used while it shows ([screenshot](screenshots/native-list-ticked-360x720.png));
  what scrolls gets room under its last row meanwhile, both from the shared
  [`createToasts`](../../../packages/gjs/docs/platform.md#around-the-pieces);
  the toast belongs to the last action as [on the web](behaviour.md#the-frame),
  and choosing another space in the preferences takes it away;
  "Syncing" after a pull is not said while an Undo shows. Adding says
  nothing: the new row is the answer. The rows are made again after every change; the list keeps its scroll position and the focus stays on the entry's check button. Empty, loading and a store that
  cannot be read are an `AdwStatusPage`.
- **Entry**: name, amount, note, priority, category; Save in the bottom
  bar. No field has the focus when the page opens (`keepFocusOff`), so
  the on-screen keyboard does not cover the page and a stray key changes
  nothing; Name takes the focus when it is tapped; Remove at the end of the page, acting at once with a toast
  offering Undo.
- **Categories**: plain rows (the name; "Hidden" under a hidden starting
  category) with a switch for a starting category, a remove button for an
  own one, and a pencil, the last control of every row. Only the pencil
  puts a text field (`AdwEntryRow`) in the row's place, with the cursor at
  the end; Enter or its apply button renames, Escape or the focus leaving
  it closes it unchanged (another window or app in front is no leaving:
  the field stays open with what was typed). **Add Category** at the end (an `AdwActionRow`: `AdwButtonRow` needs
  libadwaita 1.6, and on 1.5 the whole page did not open, issue 202) opens a field the
  same way (`src/ui/edit-in-place.ts`). So no row of the list is a text
  field and a drag that starts anywhere on it scrolls: with a field in
  every row (`editOnTap`), the owner still could not scroll the list on
  Phosh in 0.3.0 ([issue 162](https://github.com/nexumia-de/domus/issues/162),
  [why](../../../packages/gjs/docs/platform.md#text-fields-in-a-scrolling-list)).
  The rows are made again after every change; the list keeps its scroll
  position and the focus stays on the same control of the same category
  (of a removed one, on the row that takes its place; after an add, on
  **Add Category**). A focused row removed without a successor would leave
  the window without focus, and the next key would scroll it to the top.
  The other text fields of the app take the focus on a tap only
  (`editOnTap`), and a touch that stops a flicked page focuses none
  ([issue 164](https://github.com/nexumia-de/domus/issues/164)).
- **Recognised Words** (issue 163, first row of Categories,
  `src/ui/words-page.ts`): what the web page
  [Recognised words](behaviour.md#recognised-words) does. The household's
  words with a bin (Undo in the toast), the built-in ones in a row per
  category that opens, **Add Word** in the bottom bar. It opens the page
  New Word (`src/ui/new-word-page.ts`: word, category, where the name goes
  now), so no text field is on the scrolling page.
- **Preferences**: style (Follow System, Light, Dark), the spaces with their status, which one is shown, **Leave** per space
  (asks first; [what it does](../../../packages/gjs/docs/platform.md#spaces-in-the-preferences))
  and **Create a Space** (a GitHub repository with a token, or a WebDAV
  folder; the host package's `createSpace`, as in the Household app), and **Join a Space** by an
  invitation link (`joinByLink` of `@nexumia-de/gjs`). The link is made in the Household app
  in a browser; a token is asked for only when the invitation carries
  none. The space is stored and the first cycle says whether the storage
  works; the Household app's connection test before storing is not here.
- **About** with the support link.

The accent colour is the web app's Green (`#1f6b4a`, white on it, about
6.4 : 1), set in the app's one stylesheet with the shared `accentCss`
([platform](../../../packages/gjs/docs/platform.md)); before issue 98 the
app had none and was drawn in libadwaita's blue. Every control a finger
taps is at least 44 px.

Not in the native app: suggestions while typing, inviting someone to a space (the invitation link is made in the
Household app), the language choice (it follows the device).

# Build, run, checks

| Command                             | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build -w @emptio/linux`    | esbuild (the shared build of `packages/gjs`) makes one module, `dist/de.nexumia.Emptio.js`; `gi://` stays imported. The GitHub address is compiled in                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `gjs -m dist/de.nexumia.Emptio.js`  | Runs it; needs `gjs`, GTK 4, libadwaita 1.5 and the libsoup 3 typelib. `EMPTIO_DATA_DIR=<folder>` uses a folder of recorded data (`scripts/seed.mjs`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `npm test -w @emptio/linux`         | The native texts (German has what English has) and that no single sentence of them or of the web app's ends with a period. The Web Crypto subset and joining by link are tested in `packages/gjs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `npm run smoke -w @emptio/linux`    | In real GJS: the fixed vector, random bytes, the file store, and two folders as two devices through sync cycles against the fake GitHub on localhost                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `npm run interact -w @emptio/linux` | Drives the app through GTK's Broadway backend with Playwright and checks the data files after each step; step 3b ticks, adds and ticks, ticks twice, and adds after a tick, each followed by a tap on Undo or its place (issue 227), then opens an entry while the toast shows and finds no error in the log (issue 268); step 3c types an amount before a name, joins the entry, and changes the amount in its field while a toast shows (issue 232); step 13 drags and taps the categories by touch at 360 × 720 (the proof of issue 162 is that a tap on a name opens no field; then the pencil renames, Escape cancels, the list stays where it was scrolled to; the scroll distance is a control), step 13b does the same with the mouse at 1000 × 700, plus a second pencil closing the first field, the focus after a remove and after Add Category (the list keeps its place), and another window in front, which closes no field, step 13c ticks an entry of a scrolled list and checks that the list stays where it was and that its last row can be scrolled above the toast, step 14 gives a word a category, takes it away, brings it back by Undo and adds an entry that holds it, then the shared steps choose another space while a toast offers Undo (issue 236), create a space against the fake GitHub, leave it, and leave the last space |

The smoke check and the Broadway session are the shared ones
(`packages/gjs/tooling`), given Emptio's collection `list` and app id.

Packaging is in `data/` and `de.nexumia.Emptio.yml` (GNOME runtime,
network and display only, no file access); CI builds the module, runs
the smoke check and the validators (`emptio-linux-check`) and builds
Flatpak bundles for x86_64 and aarch64 (`emptio-flatpak`), with the same composite actions as Mixtura's jobs. The toolkit's
reusable workflow is not used: it cannot take a file built before
flatpak-builder runs, and it requires REUSE files this repository does
not have.

# Releases

The version lives only in the metainfo's newest stable `<release>`;
`build.mjs` reads it for the About dialog. Later releases are prepared by
the toolkit's `release.py` from `changelog.d/` (`release.toml`); the
first, 0.1.0, was written by hand because `release.py` needs an existing
Releases are automatic ([release workflow](../../../.github/workflows/release.yml),
the toolkit's reusable `release.yml` with `tag-prefix` from `release.toml`):
a pull request that changes the native package adds a fragment in
`changelog.d/` (or gets the label `no-changelog`); on Mondays, or by hand
(Actions, Release, app emptio), the fragments become a pull request
"Release emptio-v<version>"; merging it tags `emptio-v<version>`, which
runs CI on that commit. The
job `emptio-release` checks the tag against the metainfo and attaches
both bundles to the GitHub Release of the tag. phosh-apps publishes the
newest such release to the shared Flatpak repository
(`flatpak.nexumia.de`, `apps.txt` line `nexumia-de/domus emptio-v*`), where
the phone installs and updates it. The tag needs the secret
`RELEASE_TOKEN` (Contents and Pull requests read/write on this
repository); without it a tag can still be pushed by hand. There is no nightly app (`de.nexumia.Emptio.Devel`) yet: it needs a
second app id for the bundle, the desktop file, the metainfo and the
icons.

Screenshots for the store: one shot of the main page with the recorded
data of `scripts/seed.mjs`, declared in `release.toml` and taken by the
x86_64 Flatpak job from the built app ([CI for the native apps](../../../docs/development.md#ci-for-the-native-apps)).
Locally, after `npm run build -w @emptio/linux`, from `packages/linux`:

```sh
node scripts/seed.mjs dist/screenshot-data en
```

```sh
python3 ../../../../phosh-toolkit/scripts/release.py --root . screenshots --out shots -- gjs -m dist/de.nexumia.Emptio.js
```

# What is not checked

- **On the phone (2026-12-01, an agent)**: the bundle 0.3.0 from the shared
  Flatpak repository, installed on the Fairphone 6, starts in a headless
  cage at 360 x 720 and at 720 x 360 with empty data directories and
  shows the empty list with the add bar at the bottom; first frame 3.2 s after `flatpak run`
  (with a fresh D-Bus session), 139 MB resident memory, no warnings from
  the app. Touch, swipe back, the on-screen keyboard and Phosh itself
  were not tried, so the points below still stand for them.
- **The Flatpak was built by CI only** (`emptio-flatpak`, x86_64 and
  aarch64, first on 2026-11-20 in pull request 12); until 2026-12-01 nobody installed or
  started a bundle, so the launcher and the sandbox's permissions are
  untried.
- **No phone**: Broadway is not Phosh. Swipe back, the on-screen
  keyboard and the real compositor were not tried. Touch is driven in
  Broadway (step 13, creating and leaving a space), with events made in
  the page, not by a finger on a phone. The scroll defect the owner saw
  on Phosh was not seen there: in Broadway the categories scrolled
  before either fix too, and Broadway has no on-screen keyboard. The
  first fix (`editOnTap`, the check "the drag focused no field") did not
  help the owner on the phone in 0.3.0 (issue 162); the categories now
  have no text field until a pencil is tapped, proved by "a tap on a
  category name opens no field", which fails on the code before. That
  the list now scrolls on Phosh is not seen on a phone
  ([why](../../../packages/gjs/docs/platform.md#text-fields-in-a-scrolling-list)).
- Creating a space was driven against the fake GitHub only; a WebDAV
  space is created in Node tests only.
- The `gi://` calls have no types (`packages/gjs/src/gi.d.ts`); the smoke run,
  the interaction check and the screenshots are what checks them.
- The real GitHub and a WebDAV server; a second instance of the app on
  the same folder (the file store expects one process).
- REUSE compliance is not set up for this repository.
- `emptio-release` and its publishing have not run yet: the first tag
  `emptio-v0.1.0` comes after this is merged.
