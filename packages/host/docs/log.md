# Log

## 2026-12-22 (issue 207)

- **Update**: the single-sentence texts of the Report a Problem dialog (`feedbackEn`, `feedbackDe`: the two failures, the thanks, the text on the clipboard) end without a period, in the web and the native apps ([copy](../../../docs/design.md#copy)). No key changed. Pinned by `packages/gjs/test/texts.test.ts`.

## 2026-12-22 (one timing for toasts, issue 192)

- **Update**: new export `TOAST_MS` (`src/toast-time.ts`: 5000 ms, 8000 ms with an action) from the main entry, so the native apps' toasts (`packages/gjs`) take the frame's timing without its DOM code; `createToaster` reads its defaults from it. No change of behaviour, other exports unchanged. [Frame](frame.md).

## 2026-12-22 (leaving a space during a cycle, review of pull request 197)

- **Review fix, a refused put**: the guard ran the put in the callback of the space lookup, outside the `try` that hands a throw to the caller, so a refused put (`QuotaExceededError`) escaped as an error of the page and the caller got a bare abort (Culina's browser check `e2e/hand-over.mjs`, "no console errors or foreign requests", failed in CI). The throw reaches the caller again. Test: `test/store.test.ts` › 'a refused put rejects with its own error and writes nothing' (fails without the `try`; `fake-indexeddb` with `put` patched to throw).
- **Review fix, moves into a left space**: with the guard below, a write into a space left in another tab is dropped without a word, and `movePersonalRecords` then removed the source: the records were lost. It now looks up the target space after the copy and stops when it is gone, the source untouched (Culina's move of its old stock does the same). **Changed**: `createMemoryStore` drops a write for a space that is not there, like the IndexedDB store, so the apps' unit tests run against the same rule; `test/cycle.test.ts` puts its space first. Exports unchanged. Tests: `test/person-records.test.ts` › 'the household left in another tab during the move: the records stay on this device' (fails without the check). Memory store with the leave injected; no real second tab.
- **Third review, a test**: [orderings](sync-orderings.md): the memory store's drop is pinned for all three stores by `test/store.test.ts` › 'a write after removeSpace leaves no collection; put again, it is kept' (fails for the memory store without its guard). No code changed.

## 2026-12-17 (leaving a space during a cycle, web apps, issue 190)

- **Update**: [spaces](spaces.md#local-data-storets-memory-storets-idb-storets), [orderings](sync-orderings.md): the IndexedDB store (`createIdbStore`) writes a collection row only while its space is in `spaces`, checked in the same transaction by `writeCollection` and `changeRecords`. Before, a cycle or an action in flight when the person left the space wrote the row again after `removeSpace`, and it stayed on the device with no space. **Changed behaviour**: a collection of a space that was never put is not written in the shared database (`changeRecords` still returns the new state); every caller writes after `putSpace`. Exports unchanged; the `Store` contract says a write may be dropped for a space that left. Tests: `test/store.test.ts` › 'a write for a space that is not on the device is dropped, also from another tab', › 'a space left while its cycle writes to the storage leaves no row behind' (both fail without the guard); the contract tests that wrote without a space now put one first. `fake-indexeddb` only; no real browser.

## 2026-12-17 (the date of an old sync, issue 193)

- **Update**: [status in words](spaces.md#the-status-of-a-space-in-words-status-textts): after a day `ago` says the device's local day in the words' language ("20 Nov 2026", "20. Nov. 2026") instead of the UTC date in ISO form ("2026-11-20"), so a sync at 00:30 in Germany no longer shows the day before. **Changed export**: `StatusWords` has a new required `locale` (`en-GB`, `de-DE`); every app's words and `@nexumia-de/gjs`' texts set it. New export `AgoWords` (the four words `ago` needs); `ago` takes it, so Household dropped its copy of `ago`. Tests: `test/status-text.test.ts` › 'after a day the date is the local day in the language of the words, never ISO or UTC' (Europe/Berlin, English and German) and the changed date of › 'the age is just now, minutes, hours, then the date'; both fail on 5279b9f. Not tested: the ICU data of the GNOME runtime.

## 2026-12-17 (a change with the clock behind the last cycle, issue 189)

- **Update**: [spaces](spaces.md#limits), [orderings](sync-orderings.md#clocks): `localChange` stamps a change after the newest record and after the collection's `syncedAt`. Before, a change made with the clock set behind the last cycle had a stamp not later than `syncedAt`, and once another device had pruned removal markers (`prunedBefore` later than `syncedAt`) the stale device rule dropped it as removed elsewhere. Exports unchanged. Test: `test/cycle.test.ts` › 'a change made with the clock behind the last cycle survives a prune elsewhere' (injected clock, fake storage; no real device).

## 2026-12-07 (set up sync, issue 97)

- **Update**: [frame](frame.md): `createSyncIndicator` takes `setUp` (`{ label, href }`), `syncNow` and `go`, and calls `say(text, action)`: the details of a space on this device only offer Set up sync, which opens Household's Connect a storage of the space, never Sync now; other states offer the app's `syncNow` if given. New exports: `detailsAction` (`DetailsAction`), `syncEn`, `syncDe` (`SyncTexts`) from `./frame`; `householdHref` (`HouseholdPage`) from the main entry, which replaces Emptio's (`env.ts`) and Mixtura's (`household.ts`) copies and Culina's two inline addresses. **Changed**: `say` gets a second argument; an app that ignored it showed no action before and still does. Tests: `test/frame.test.ts` › `detailsAction` (2), `test/household.test.ts` (1); the toast's action and its target in Emptio's, Mixtura's and Culina's browser checks (Chromium only; no device).

## 2026-12-07 (navigation and settings, issue 50)

- **Update**: [frame](frame.md): new exports `createNav` (`FrameNav`, `NavEntry`), `segmented` (`ChoiceOption`, `SegmentedOptions`), `displaySettings` (`DisplaySettingsOptions`), `displayEn`, `displayDe`, `THEME_CHOICES`, `LANG_CHOICES` (`DisplayTexts`, `ThemeChoice`, `LangChoice`), and the stylesheet `@nexumia-de/hospes/nav.css` (new export). `frame.css` gains `.fr-segmented` (moved from Mixtura's `.segmented`) and sets `--header-h: 56px` on `:root`, so an app no longer sets it (Emptio had 52 px); `nav.css` sets `--rail-w: 88px`. A tap on the pressed button of `segmented` calls no `pick` (found in review: Household reloaded the page on a tap on the chosen language; check in `apps/domus/e2e/scenario.mjs`). Other exports unchanged. Test: `test/display-texts.test.ts` (2, the words); the DOM is checked in the apps' browser checks (Chromium only).

## 2026-12-03 (frame, issue 52)

- **Update**: [frame](frame.md): the toaster sets `--toast-space` on the root element while a toast shows (apps add it to the bottom padding of what scrolls; Emptio and Mixtura do); `FRAME_ICONS.local` is a screen with a slash instead of a phone; the sync button shows the words beside the icon for "on this device only" from 720 px (`.fr-sync-word`). Exports unchanged, the accessible name too. Checked in Emptio's and Mixtura's browser checks (Chromium, 360 x 720 and desktop); not checked: another browser, a device.

## 2026-12-02 (persons, issue 29)

- **Update**: [persons](persons.md): `removePerson`, `mergePersons`, `movableRecords`, `moveDeviceRecords`, `countPersonalRecords` and `PERSONAL_COLLECTIONS` (new files `src/person-records.ts`, `src/person-move.ts`), exported from the main entry. **Changed behaviour**: `renamePerson` returns false and writes nothing for a person that is not in the space (before it wrote a record for any id). Other exports unchanged. Tests: `test/person-records.test.ts` (9); the six of `test/persons.test.ts` pass unchanged. [Orderings](sync-orderings.md#persons).

- **Update** (review): `PERSONAL_COLLECTIONS` also names Mixtura's `tasting` (tasting notes, keyed `<person id>/<spec id>` since #109), so removing, merging and moving a person carries the notes too. Pinned in `test/person-records.test.ts` ("tasting notes follow a person like ratings").

## 2026-11-27 (ratings)

- **Creation**: [persons of a space](persons.md): `src/persons.ts` (`personsOf`, `readPersons`, `devicePerson`, `setDevicePerson`, `addPerson`, `renamePerson`, `ensureDevicePerson`, `cleanPersonName`), `StoredSpace.personId`. New exports only. 6 tests in `test/persons.test.ts`.

## 2026-11-24 (status per collection)

- **Update**: `CollectionSync.status(spaceId, collection?)`: with a collection, the status of that one collection (its own last good cycle and failure); without, as before. Asked for by a review of Culina's hand-over: Culina syncs `list` beside `stock`, and its stock screen said "never synced" after the update until `list` had a good cycle, and "failed" for a broken list file. Mixtura, Emptio and Household call it without a collection and see no change. Tests: `collection-sync.test.ts` › 'the status of one collection is its own: another collection that fails does not fail it', › 'a collection added to an app keeps the last good cycle of the others it had'.

## 2026-11-22 (report a problem)

- **Creation**: issue reports ([feedback](../../../docs/feedback.md)): `src/feedback/` (`formUrl`, `issueBody`, `issueUrl`, `createIssue`, `feedbackEn`/`feedbackDe`, exported from the main entry) and in the frame the web dialog `openReportDialog` with `report-dialog.css` (new export `./report-dialog.css`) and `browserTokenStore` (localStorage). New exports only. 17 tests in `test/feedback.test.ts`.

## 2026-11-22

- **Fix** (of a check): `test/collection-sync.test.ts`, "every collection of an app gets its own file in one run", waited a fixed 30 ms after `refresh` for the start cycle, which `refresh` does not wait for; under load the second collection was not stored yet (1 failure in 12 parallel runs, and once in a full `npm run check`). It now waits for a whole cycle with `syncSpace` (24 of 24 parallel runs pass). The sync was not changed: `refresh` starts loops and is documented so. Not changed: 16 more waits on `settle` in that file and 13 in `test/watch.test.ts` rest on the same fixed 30 ms and can race the same way under load.
- **Update** [making a space](spaces.md#making-a-space): `space-setup.ts` with `createSpace`, `cleanSpaceName`, `SPACE_COLLECTION`, `SPACE_NAME_KEY`, `SPACE_NAME_MAX`, `isRepository`, `isWebdavAddress` and `githubVerdict`, moved from the Household app (`createSpace`, `cleanName`, `isRepository`, `verdictOf` there now use them) because the native apps create spaces too. New exports only. Tests: `test/space-setup.test.ts` (8).
- **Fix** (an ordering): the file store drops a write for a space it removed until the space is put again, so leaving a space in a native app while a cycle or an action for it is running leaves no collection file behind ([orderings](sync-orderings.md#spaces-coming-and-going)). Tests: two in `test/store.test.ts`, both fail without the guard; the other 32 store tests pass before and after. The shared database (IndexedDB) is unchanged.
- **Update** [GitHub](github.md): `setupLinks` fills in the new-token form too (name, description, a year's expiry, Contents: read and write) by GitHub's documented query parameters, at the owner's request; the setup and join screens list only the steps left (choose the repository, generate). Test: `setupLinks` in `test/github-connection.test.ts`.

* **Manual loops**: `createSyncLoop` and `createCollectionSync` take `manual: true` (cycles only when asked: no start cycle, no interval, no watch); the loop has `runNow()` and the collection sync `syncSpace(spaceId)`, both waited for, so an app can put its own work between two cycles of a space. New options and exports only; Mixtura and Culina are unchanged. First user: Emptio, which syncs its storage before and after each KitchenOwl cycle. [Spaces](spaces.md#the-loops-of-an-app-collection-syncts), [orderings](sync-orderings.md). Three tests in `watch.test.ts`, one in `collection-sync.test.ts`.

## 2026-11-21 (frame, Mixtura)

- **Frame extended for Mixtura**: `back` of the header may run a handler (`{ run }`) instead of linking, and header actions take attributes and any app-drawn icon; icon `add`; `worstStatus` for an app that shows several spaces; `--toast-bottom` and `--toast-z` tokens; `hidden` wins over the display of the banner, icon button and subtitle (before, a hidden banner showed in an app without a global `[hidden]` rule). Emptio unchanged in use. [Frame](frame.md). `test/frame.test.ts` pins `worstStatus`.

## 2026-11-21 (frame)

- **The frame**: `src/frame/` with `createHeader`, `headerLink`, `headerButton`, `createSyncIndicator`, `syncDisplay`, `createToaster` and `frame.css`, as entries `@nexumia-de/hospes/frame` and `/frame.css`, written with Emptio's new frame (the first user; Mixtura and Culina follow). New exports only. [Frame](frame.md). `test/frame.test.ts`.

## 2026-11-21 (later)

- **Sync status in words**: `status-text.ts` with `statusText`, `ago` and `StatusWords`, moved from Emptio's `list/status.ts` when Mixtura's native app needed the same line; the words stay each app's (Emptio's `strings.status`, Mixtura's native texts). Emptio re-exports it. New exports only. `test/status-text.test.ts` pins the kinds, the age steps, the unknown failure and offline with words of its own.

## 2026-11-20

- **The loops of an app** (roadmap goal 7): `collection-sync.ts` with `createCollectionSync`, `CollectionSync`, `CollectionSyncOptions` and `SyncStatus`, moved from Mixtura (`stock/sync.ts`, `createStockSync`) when Emptio needed the same, and widened: several collections per run, each failing alone, and `intervalMs`. Mixtura uses it with `['stock']`; its test moved to `test/collection-sync.test.ts` with three new cases. [Spaces](spaces.md#the-loops-of-an-app-collection-syncts).
- **Which space an app shows**: `space-choice.ts` with `pickSpace`, `viewOf` and `SpaceView`, written for Emptio and placed here because Culina needs it too. `test/space-choice.test.ts`.
- **A store on files**: `file-store.ts` with `createFileStore`, `createMemoryFiles`, `Files` and `StoreFileError`, for a native app without IndexedDB; the store suite runs against it. No change to the database `domus`.
- **Service worker**: `service-worker.ts` (`serveFromCache`, `shouldRegister`) as the second entry `@nexumia-de/hospes/service-worker`, used by Emptio. [Service worker](service-worker.md).
- **Testing helpers** as entries `@nexumia-de/hospes/testing/browser` and `/testing/fake-github`: the browser harness and the fake of GitHub's REST API, moved from the Household app's `e2e/` when Emptio's browser checks needed them. Not part of an app's bundle. The static server also serves `.png`, `.json` and `.webmanifest`.

- **Sync orderings** (documentation only): [sync-orderings](sync-orderings.md), a table per class of unlucky order with its intended behaviour and the test that pins it; unpinned and unhandled orderings are listed as such. No code changed.
- **A space on this device only**: `device.ts` with `DEVICE_ONLY`, `deviceOnlyStorage`, `isDeviceOnly` and `ensureSpace`: a space with a secret and an id but the storage type `device`, where an app keeps a shared collection (Mixtura's `stock`) before sync is set up; connecting a storage later keeps id, secret and data. New exports only. Tested in `test/device.test.ts`. See [spaces](spaces.md#a-space-on-this-device-only).
- **Passphrase cipher removed** ([roadmap](../../../docs/roadmap.md) goal 6): with Mixtura on spaces no app used the version 1 envelope any more, and materia removed it the same day. Removed from the public entry: `createCipher`, `DEFAULT_ITERATIONS`, `CipherOptions` (`cipher.ts`) and `WrongPassphrase`, `UnsupportedEnvelope` (`errors.ts`); gone with them `test/cipher.test.ts`, `test/fixtures/envelope.json` and `docs/cipher.md`. A file sealed with a passphrase is not read any more (`openCollection` answers `not-sealed`). `base64.ts` stays: the sealed file and Mixtura's share link use it.

## 2026-11-19

- **`adapterFor` takes `apiBase`** in its deps, for a `github` storage (default `https://api.github.com`): the Household app (`apps/domus`) compiles its API address in and passes it, so the browser checks can use a fake API without any run-time switch. Never read from a stored space or an invite. Tested in `test/storage.test.ts`; documented in [GitHub adapter](github.md#the-registry-storagets).
- **GitHub storage** (roadmap goal 4): `github.ts` (`createGithubAdapter`), `github-http.ts`, `github-connection.ts` (`testGithub`, `findRepositories`, `setupLinks`) and `storage.ts` (`adapterFor`, `UnknownStorage`). New exports only. Written without access to GitHub's documentation or API: nothing is verified against the live service. See [GitHub adapter](github.md).
- **Sync on spaces, host side** (roadmap goal 3): `space.ts` (secret, HKDF derivation of id, content key and access token), `seal.ts` (one file of a space), `invite-link.ts` (the invite as `#/join/<data>`), `store.ts` with `memory-store.ts` and `idb-store.ts` (the shared database `domus`, version 1), `cycle.ts` (`syncCollection`, `localChange`) and `watch.ts` (`createSyncLoop`). New exports only; the version 1 cipher and the WebDAV adapter are unchanged. Dev dependency `fake-indexeddb` 6.2.8. See [spaces](spaces.md).
- **Package created** (roadmap goal 2, [roadmap](../../../docs/roadmap.md)): `@nexumia-de/hospes` 0.1.0 with the sync cipher (`cipher.ts`, `errors.ts`, `base64.ts`) and the WebDAV adapter (`webdav.ts`, `webdav-url.ts`, `webdav-connection.ts`), moved with their history and tests from Mixtura's `packages/app/src/sync/`; the types come from materia directly. The code is unchanged; the one fixed envelope vector moved to `test/fixtures/envelope.json`. The probe file is still named `.mixtura-probe`. See [WebDAV adapter](webdav.md) and [sync cipher](cipher.md).
