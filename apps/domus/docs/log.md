# Log

## 2026-12-22 (review of pull request 199, issue 193)

- **Tests**: `e2e/scenario.mjs` › 'home: a sync three days ago says the day in words' (A's clock set three days ahead with Playwright's `clock.setFixedTime`, the day expected in this machine's time zone): passes in all four runs (360 and 1200 px, English and German); fails in all four with hospes' old `at.slice(0, 10)` ("In step · 2026-12-22"). Screenshot looked at: German, dark, 360 × 720 (`E2E_SHOTS`, not committed). Chromium only; not proven: a run across midnight, a real device.

## 2026-12-17 (issue 193)

- **Fix** ([Home](screens.md#home)): a sync older than a day shows the local date in words ("In step · 20 Nov 2026", "Abgeglichen · 20. Nov. 2026") instead of the UTC date in ISO form. Household's copy of `ago` (`src/logic/status.ts`) is gone; `screens/status-view.ts` uses hospes' `ago` with its own time words, which got `locale`. Test: `test/small.test.ts` › 'ago: the shared one of hospes with the words of Household, a date in words in both languages' (fails on 5279b9f, where it says "2026-11-17"). `npm run e2e -w @domus/app` passes (Chromium); no screenshot of a space with an old sync (the browser checks seed none).

## 2026-12-08 (design polish, issue 103)

- **Update** ([issue 103](https://github.com/nexumia-de/domus/issues/103), [Create a space](screens.md#create-a-space)): the GitHub and WebDAV cards of step 2 are in a grid with the gap of the other choices (they touched); an empty WebDAV address says "Enter the folder’s address first." instead of the https rule. `e2e/scenario.mjs`: "the two storage cards have a gap of at least 8 px" and "an empty address asks for the address, not for https", both passing after the change (not run on `main`). Screenshots `screenshots/create-storage-360x720-dark-de.png` (redone), `create-webdav-empty-360x720-dark-de.png`. Chromium only.

## 2026-12-07 (issue 99)

- **Update** ([the frame](screens.md#the-frame), [Settings](screens.md#settings)): every page is on the shared frame: the frame's header (sticky) with the page's title as the one `h1`, the back arrow on every page but Home (in Create a space and Connect a storage the step before, from the first step Home or the space), and the gear to the new Settings page `#/settings` with language, theme, About and Report a problem. The footer with language and theme, Report a problem on Home, the hidden `h1` of Home and the Back buttons in the body (wizard steps, Join, Change access, Invite's Back to the space) are gone. Screens say their title and way back through `ctx.head` (`screens/context.ts`); `screens/display.ts` became `screens/settings.ts`. Checks: `test/small.test.ts` (the settings route); `e2e/scenario.mjs` checks on every screen it looks at that the header holds the one `h1`, back on every page but Home, the gear, and no language or theme outside Settings; at 320 px the gear opens Settings (marked current, with Report a problem), the language and theme checks moved there, back on Settings and on the first wizard step goes home. These checks fail on 6bf1f5e5 (no header). Chromium at 320, 360 and 1200 px, English and German; no device, no screen reader. Screenshots of Home redone.
- **Fix** (review, [the frame](screens.md#the-frame)): what the keyboard moves to is scrolled out from under the sticky header (`scroll-padding-top`); before, an element under the header but still in the window took the focus hidden. Test: "Shift+Tab up is not hidden under the header" in `e2e/scenario.mjs`, failing on 2d13c61a.

## 2026-12-07 (issue 97)

- **Update** ([Home](screens.md#home)): with a space on this device only and none with a storage, the filled button is **Connect “Home” to a storage** (opens `#/spaces/<id>/connect`), **Create a space** is outlined with one sentence that a new space starts empty; the card of such a space reads “On this device only · Connect a storage”, and every space card has the chevron of the app cards. `spaceToConnect` in `src/logic/home-offer.ts`. Tests: `test/small.test.ts` › “what Home offers first (issue 97)” (the offer, and that the apps' `householdHref(id, 'connect')` is this router's connect route); browser checks in `e2e/scenario.mjs` (device only: the card, the one filled button, its target, the hint; after connecting the ordinary Home again), 360 × 720 and 1200 × 800, English and German. Chromium only; no device, no person.

## 2026-12-07 (issue 50)

- **Update**: the language and the theme in the footer are the frame's `displaySettings` (segmented buttons with the words of every app, were two selects); the app now loads `frame.css`. Check: `e2e/scenario.mjs` (narrow: the words, Dark kept after a reload, Follow device). The frame's header is issue 99.

## 2026-12-03 (icon, issue 53)

- **Update**: `src/icon.svg` (the page's icon) is a white house on Blue in the family's rounded square, no longer an outline on cream ([design](../../../docs/design.md#icons)). No manifest, so no PNGs or maskable variant. Looked at in Chromium; no device.

## 2026-12-02 (persons)

- **Update**: issue 29. The person card has **Manage persons** (rename, merge into another person, remove, each merge and remove with a question first) and a shared space has the card **Ratings from before this space**, which moves the ratings a device kept in a space on this device only into the household under its person. New files `screens/person-manage.ts`, `screens/person-move.ts`; **Sync now** redraws the persons. Browser checks (`e2e/scenario.mjs`, device-only scenario, new seeds in `e2e/seed-entry.mjs`): the offer is disabled until the device is a person, the move, merge with a clash, rename seen by a second device, remove with Cancel and Confirm. Looked at in Chromium at 360 × 720 and 1200 × 800, English and German. Not checked: real devices, a screen reader, Mixtura reading the moved ratings in a real browser. [Screens](screens.md#a-space).
- **Update** (review of issue 29): the texts of Manage persons and of the move card name tasting notes beside ratings (card title **Ratings and notes from before this space**), since Mixtura's `tasting` collection is personal too.

## 2026-11-30 (start page)

- **Update**: Home shows each thing once (issue 59). The heading "Household" under the header of the same word is kept for the outline but not shown; **Join with a link** is one button that opens the form (closed at first, also offered when spaces exist or could not be read); the app cards show the app's icon from its folder (`<app>/icons/icon.svg`), and a chevron. New files `screens/app-list.ts` and `screens/home-join.ts`. Browser checks: the heading takes no room, the join words are visible once before and after opening, the button opens the form with the focus in the field, every card has a loaded icon and a chevron. Household is served alone in its own checks, so a plain square stands in for each icon there; `npm run e2e:site` checks that the real icons load. Looked at in Chromium at 360 × 720 (English, German, light, dark) and 1200 × 800 on the built site; no device, no screen reader. [Screens](screens.md#home).

## 2026-11-27 (ratings)

- **Update**: a space's screen has the card **Who uses this device**: pick a person of the space or add yourself ([persons](../../../packages/host/docs/persons.md)); adding one syncs the space. Flow test: a person added on one device is offered on a joining one.

## 2026-11-22 (report a problem)

- **Update**: **Report a Problem…** ([feedback](../../../docs/feedback.md)) at the end of the home page (the app has no settings or About); the dialog is the shared one.

## 2026-11-22

- **Creating a space is shared**: `createSpace`'s core (secret, space stored, name in `space`, one cycle, taken off again on a failure), `cleanName`, `isRepository` and the GitHub verdict moved to the host package (`space-setup.ts`), because the native apps create spaces too. `logic/actions.ts`, `names.ts`, `storage.ts` and `github-setup.ts` keep their names and wrap them; the screens are unchanged. The unit tests and flows pass unchanged (72). [Host: making a space](../../../packages/host/docs/spaces.md#making-a-space).

## 2026-11-20

- **Emptio on the home page**: the list of apps has a third card, Shopping List (`emptio/`). The browser harness and the fake of GitHub's API moved to the host package (`@nexumia-de/hospes/testing/*`), because Emptio's browser checks use them too; `e2e/run.mjs` and `scenario.mjs` import them from there.
- **A space on this device only** (roadmap goal 6, [roadmap](../../../docs/roadmap.md)): the app handles the space an app makes before sync is set up (storage type `device` of `@nexumia-de/hospes`). Home and the space's page say "On this device only" in place of a storage and a sync state; no cycle, invite or access change for it; rename is local; removing it says that its data is deleted for good. New route `#/spaces/<id>/connect`, **Connect a storage**: the storage and access steps of Create a space, now shared code (`screens/storage-steps.ts`, `screens/wizard.ts`), then `connectStorage` in `logic/actions.ts` (check, store, name into `space`, one cycle); a failing cycle puts the space back on this device only with its data. `storageWords` takes the texts. Tests: flows for connect (success, refused storage, failing cycle, a file already there) and rename without a cycle; the browser checks seed such a space with the host package's code, connect it to the fake GitHub and join it from a second device. [Screens](screens.md#a-space-on-this-device-only).

## 2026-11-19

- **Creation**: the app, as the first usable version of roadmap goal 5 ([roadmap](../../../docs/roadmap.md)). It replaces the static page at the root of the address (`index.html`, `home.css`, `icon.svg`): Home with the apps and the spaces on this device, Create a space (name, storage, access, create), a space, Invite with a locally drawn QR code, Join by link, and a screen to change the storage access; English and German, light and dark; on `@nexumia-de/hospes` and `@nexumia-de/materia` only, plus `qrcode-generator` 2.0.4. One collection of its own, `space`, with the record `name`, makes a space real and is the end-to-end test of a connection. Tests: unit tests, and browser checks at 360 x 720 and 1200 x 800 in both languages against a fake of the GitHub REST endpoints. Not installable, no manifest and no service worker; nothing run against the real GitHub. [Screens](screens.md), [development](development.md).
