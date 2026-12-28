---
type: Decision Record
title: One shared app shell
description: Decided by the owner on 2026-11-21 - the parts of an app's frame that every app has (header, navigation, settings, sync display, toasts, error banner) live once in the host package, for the web apps, and once in packages/gjs, for the native apps; apps bring only their pages, navigation entries, texts and accent; why the apps had their own until then and the plan to move them over.
tags: [decision, shell, frame, ui, host, gjs, web, native]
generated: { by: claude-code, at: 2026-11-21 }
sources:
  - id: one-repo
    title: One repository for the apps and what they share
    url: one-repository.md
  - id: frame
    title: 'hospes: the shared frame, packages/host/docs/frame.md (pull request 19)'
---

# One shared app shell

## Why the apps had their own

The owner asked on 2026-11-21 why every app has its own header,
navigation, toasts and sync display. Three reasons:

- Mixtura, Culina and Emptio were separate repositories until
  2026-11-19[^one-repo]; each had to build its own shell.
- The rule "share when a second app needs it, never in advance" was
  followed for the logic (model, sync, file store moved to
  `packages/model` and `packages/host`) but not for the screens: every
  agent worked on one app and nobody moved the shell.
- Nothing checks for it: `npm run boundaries` stops imports between
  apps, not three versions of one thing.

## Decision

- **The shell is shared.** What every app's frame has lives once:
  for the web apps in `packages/host` (`@nexumia-de/hospes/frame`, the
  first piece, built with Emptio[^frame]), for the native apps in
  `packages/gjs`. An app brings its pages, its navigation entries, its
  texts and its accent (tokens); it builds no header, navigation,
  settings page, sync display, toast or banner of its own.
- **Frame rules, same in every app:** the header shows the page title
  with back on subpages and the actions (settings, a small sync icon);
  the body is content only; toasts with Undo instead of bars; a slim
  banner only for an error. Navigation entries beyond settings stay in
  a bottom bar (a rail on wide screens) where an app has several
  destinations; settings moves to the header.
- **New shell pieces go into the shared package**, never into an app; a
  review that finds an app-own copy treats it as a defect.

## Plan (one session per step)

1. Emptio's web app on the frame: done (pull request 19).
2. Mixtura's web app: **done** (2026-11-21, branch `mixtura-frame`): header, toast and sync on the frame first (its
   store-driven toast calls `createToaster`), then its navigation and
   settings; its browser checks adapted (the app is fixed, not the
   checks).
3. Culina's web app, the same way: **done** (2026-12-06, branch `culina/frame-49`, issue 49): header, back, toast and sync from the frame; its screens say their title, subtitle and way back through `pageHead` (`shell/page-head.ts`) and draw only content; its browser checks adapted (the app is fixed, not the checks).
4. Shared navigation and settings page in `packages/host`: **done**
   (2026-12-07, branch `shared-nav-settings-50`, issue 50). `createNav`
   and `nav.css` (bar below 720 px, rail from 720 px, the current entry
   in the accent, bold, with a filled pill) in Mixtura and Culina;
   `displaySettings` (language and theme as `segmented` buttons with the
   shared words) in all four apps; one `--header-h` set by the frame.
5. Native apps: the texts each app still copies (join, status, style)
   come from `@nexumia-de/gjs/texts`; the frame pieces of the three
   native apps move into `packages/gjs`: **done** (texts 2026-11-21, frame
   pieces 2026-12-22, issue 192): `createToasts`, `installAppMenu` (menu and
   About dialog), `styleRow` and `joinGroup`, beside the `spacesGroup` and
   the Report a Problem dialog that were there
   ([platform pieces](../../packages/gjs/docs/platform.md)).

## Still app-own after the unification of 2026-11-21

Toast timing (5 s, 8 s with Undo, held while hovered or focused) and the
header title rule (four lines, then an ellipsis) are now the frame's and
the same in every app; step 5 is done for the texts of Emptio's and
Mixtura's native apps. What is left, as steps:

6. **Mixtura's update banner** (`apps/mixtura/packages/app/src/shell/banner.ts`)
   and its storage-failure banners (`store/errors.ts`, `app-state.ts`)
   use Mixtura's own `.banner` markup; they go into the frame next to
   the sync banner, and Emptio's service-worker update (`sw-register.ts`)
   uses the same piece.
7. **Navigation and settings** (step 4 above): done for the navigation
   and the choices every settings page has. Each app's settings page
   stays its own screen with its own sections (data, export and erase
   differ in what they hold); Mixtura's `panes.ts` and the routers are
   the apps' layout, not shell.
8. **Mixtura's modal sheets** (`shell/modal.ts`, `focus-trap.ts`) are
   Mixtura's; a second app that needs a sheet moves them.
9. **Emptio's web status words** (`strings.ts`, `status`) still copy the
   host's `StatusWords` with other wording ("Synced …", "Sync failed.");
   the web apps should share one set of words like the native apps do.
10. **The frame of the native apps**: **done** (2026-12-22, issue 192):
    the three copies of the toast (4 s, 10 s with Undo) are one helper in
    `packages/gjs` with the web frame's 5 s and 8 s, read from one constant
    (`TOAST_MS` in `packages/host`); so are the main menu, the About dialog
    and the style and join parts of the preferences. No native app has a
    banner of its own; the first that needs one adds it to `packages/gjs`.
    The header bars stay with the pages: each is a plain `AdwHeaderBar`
    with the page's own buttons.
11. **Culina's web app** is step 3, done; its navigation and the theme
    and language of its settings are the frame's since step 4. What is
    left of its shell is its own: the backup reminder banner. Settings
    is the gear in the header at every width (before, from 720 px it was
    the last entry of Culina's rail).
12. **Household's web app**: **done** (2026-12-07, branch
    `household-frame-99`, issue 99): the frame's header with the page's
    title, back on every subpage (in Create a space and Connect a storage
    the step before) and the gear to a Settings page with language, theme,
    About and Report a problem; the footer and the Back buttons in the
    body are gone. Its screens say their title and way back through
    `ctx.head`. No sync icon: Household shows no single space.

## Not decided

- Whether a check can find copies (for example a list of shell module
  names an app may not define).
- Where Mixtura's and Culina's other navigation entries go exactly; the
  owner decides it with step 2.
