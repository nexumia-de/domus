# Log

## 2026-12-22 (issue 218)

- **Fix** (interaction checks, issue 218): `Session.shot` moves the pointer to the corner in 5 steps instead of one jump. After a jump out of a switch GTK now and then kept drawing it as hovered until the next motion (2 of 8 screenshots in Culina's order of steps, 0 of 8 with the steps; GTK 4.14, Broadway), and a later comparison failed. The cause in GTK or Broadway is not known. No export changed. [Tooling](tooling.md#broadway).

## 2026-12-22 (issue 207)

- **Update**: new export `hasTrailingPeriod` in `@nexumia-de/gjs/periods`; `trailingPeriods` uses it. It knows "Sek." as an abbreviation, and an initial ("E. Smith") no longer counts as the end of a sentence. `test/texts.test.ts` also checks the Report a Problem dialog's texts ([platform](platform.md)).

## 2026-12-22 (issue 217)

- **Fix** (issue 217): what is wrong when joining or creating a space is readable at 360 px. An error about a field stands whole right above that field, which is marked and focused (new `field-message.ts`); it was a toast of one line that ended in "…" and covered the field. The token row has an apply button of its own: after "This invitation carries no access" nothing on the page could try again. What belongs to no field stays a toast, now with its whole text. **New exports**: `fieldMessage` (`FieldMessage`), `dialogToasts` (`DialogToasts`); no other export changed. New check `npm run interact:messages` (`tooling/interact-messages.mjs`, `src/messages-check.ts`: 13 steps in each language); on 78103081 it fails. `npm run interact` runs it after the check of the rows (`interact:rows`). [Platform](platform.md#around-the-pieces), [tooling](tooling.md#broadway).
- **Fix** (review of pull request 219): an answer about a field that is not on the screen any more (Create a Space left while the storage was asked) is said in a toast; the first version of this change said nothing. `FieldMessage.say` returns whether it was said. The message about a missing token goes when the invitation link changes.

## 2026-12-22 (issue 192)

- **Update** (issue 192): the frame pieces the three native apps each had a copy of live here now ([platform](platform.md#around-the-pieces)). **New exports**: `createToasts` (`Toasts`, `ToastUndo`), `installAppMenu` (`AppMenuOptions`, `MenuEntry`), `STYLES`, `choiceOf`, `choiceRow` (`ChoiceRowOptions`), `styleRow`, `joinGroup` (`JoinGroupOptions`). `Style` is defined in `choice.ts` now and exported as before; no other export changed. **Changed for users**: a toast stays 5 s (was 4 s), one with Undo 8 s (was 10 s), as on the web. Test: `test/choice.test.ts` (1); the GTK parts are covered by the apps' interaction checks only.

## 2026-12-22 (pull request 183)

- **Update**: `@noble/hashes` 2.4.0 to 2.5.0 (HKDF-SHA-256 in `subtle.ts`; its SHA-256 was rewritten for speed). The documents now also name `@noble/ciphers` 2.5.0, which pull request 182 had brought in without them. Licence texts unchanged (MIT). No change to an export. [Dependencies](dependencies.md).

## 2026-12-17 (issue 188)

- **Fix** (issue 188): the button of the Create Space page (`spaces.ts`) and the two buttons of the Report a Problem dialog's bottom bar (`report-dialog.ts`) are no longer pills (toolkit adaptive rule 10); their size class keeps them 44 px high. No change to an export.
- **Review fix** (pull request 200): the shared texts (`texts.ts`: joining, creating and leaving a space and their toasts and errors, the token description, the WebDAV hint, the write failure) have no trailing period (P8); "vor 5 Min." keeps its abbreviation. New entry `@nexumia-de/gjs/periods` ([platform](platform.md)): `trailingPeriods(texts)`, used by the strings tests of the three native apps. `test/texts.test.ts` gets a P8 test of the shared texts and one of `trailingPeriods` itself; the first fails on b25cd2c3 (as does the changed `joined` expectation), the helper's test passes there too.

## 2026-12-17 (issue 193)

- **Update**: `sharedEn.status` and `sharedDe.status` set `locale` (`en-GB`, `de-DE`), the new field of hospes' `StatusWords`, so a sync older than a day shows the local date in words. No other change to an export.

## 2026-12-17 (issue 131)

- **Fix** (issue 131): `runSmoke` (`tooling/smoke.mjs`) stops a GJS run that has not ended after 120 s (`timeoutMs`, an option for the check of the limit) and fails with "the GJS smoke run did not end"; a run that wrote no spaces file now fails on the file mode instead of throwing. A hung `emptio-linux-check` on pull request 127 ran six hours. No change to an export the apps use. [Smoke](tooling.md#smoke).

## 2026-12-07 (issue 100)

- **Update** ([words](../../../docs/design.md#words)): the German shared texts say "Raum" / "Räume" instead of "Space" / "Spaces" (Preferences, Join, Create, Remove, the sync failure). No change to an export.

## 2026-12-07 (issue 164)

- **Fix** (issue 164): `editOnTap` (`rows.ts`) no longer focuses a field on the touch that stops a moving list. GTK stops a flicked list on a touch and still passes the touch on as a tap; the field under the finger was focused by `editOnTap`'s tap and by the list box (row `focus-on-click`), and on a phone the keyboard came up and the list jumped back. Drags were tried in Broadway and on headless mutter with real Wayland touches: they scroll and focus nothing. New check `npm run interact` (`tooling/interact-rows.mjs`, `src/rows-check.ts`: 9 steps, 2 of them a control on plain rows); `Session.touch` takes `restMs`. No phone was used. [Why](platform.md#text-fields-in-a-scrolling-list), [tooling](tooling.md#broadway).

## 2026-12-07 (issue 98)

- **Update** (issue 98): `accent.ts` (`accentCss`, pure, with `test/accent.test.ts`: 4 tests) gives the three native apps their accent from one place; Mixtura's and Culina's copies of the four lines are gone and Emptio, which had none and was drawn in libadwaita's blue, now has its Green. `focus.ts` (`keepFocusOff`) unfocuses after every pushed page as well as when the window opens; the three apps' own `window.set_focus(null)` went into it. Tooling: `interact-pixels.mjs` exports `isNear(hex)` instead of `isBlue` (only Emptio's check used it, for the blue it no longer has). [Platform pieces](platform.md).

## 2026-11-22

- **Fix and update** (the owner's three defects in the native apps): `rows.ts` (`editOnTap`: a text field in a list takes the focus on a tap, never on the touch that starts a scroll; [why](platform.md#text-fields-in-a-scrolling-list)), `create.ts` (`createFromForm`, pure, on the host package's new `createSpace`), `spaces.ts` (`spacesGroup`: show, leave and create a space in the preferences; [spaces](platform.md#spaces-in-the-preferences)), texts for creating and leaving in `texts.ts`. Tooling: `Session.touch`, `scrolledBy`, `interact-spaces.mjs` ([Broadway](tooling.md#broadway)). Tests: `test/create.test.ts` (6; 17 in the package now). All three native apps use the group and the rows.

- **Update** (2026-11-21, step 5 of the shared shell): Emptio's and Mixtura's native apps now take the style, spaces, join, status and support texts from `texts.ts`; their copies are gone. No change in this package.

## 2026-11-22 (report a problem)

- **Creation**: `keyring.ts` (`createKeyring` on libsecret, memory fallback, `DOMUS_TEST_KEYRING`) and `report-dialog.ts` (`installReport`, `reportIssueUrl`, the libadwaita Report a Problem dialog) for the three native apps ([feedback](../../../docs/feedback.md), [platform](platform.md)); the smoke check runs the keyring and the request on libsoup; the Broadway session sets `DOMUS_TEST_KEYRING=memory`.

## 2026-11-21 (Culina)

- **Update**: for Culina's native app, the third: `language.ts` (`navigator.languages` from the device's locale for web code that reads it at load, and `deviceLang()`), `texts.ts` (English and German texts of the style, spaces, joining and sync status that the native apps share), with `test/texts.test.ts` (2 tests; 11 in the package now); the licence texts of Ajv and fast-deep-equal moved here from Mixtura's `data/licenses/` (the manifests of both apps read them from here). Mixtura's and Emptio's code did not change; their strings still hold their own copies of the shared texts. [Platform pieces](platform.md), [Culina's native app](../../../apps/culina/docs/native-linux.md).

## 2026-11-21

- **Creation**: the package `packages/gjs` (`@nexumia-de/gjs`) for the native Linux apps, made when Mixtura's native app became the second that needs the platform pieces ([decision](../../../docs/decisions/native-linux-gjs.md)). Moved from Emptio's `packages/linux` without a change of code: `subtle.ts` (Web Crypto subset), `random.ts`, `soup-fetch.ts`, `gio-files.ts`, `gi.d.ts`, `join.ts`, with their tests (`subtle.test.ts`, `join.test.ts`: 9 tests), the licence texts of the two crypto libraries, the smoke check in GJS and the Broadway session. New or generalised: `prefs.ts` (the preferences file, from Emptio's `main.ts`), `style.ts` (`applyStyle`, from Emptio's preferences, and `addStyle`), `node-files.ts` (from Emptio's seed script), the shared `build`, `smoke` and `seed` tooling, and the Broadway session taking the app id, the data folder variable and the language. The smoke check takes the collection to use (`list` for Emptio, `stock` for Mixtura). The session finds the window by its visible area: Mixtura's long drink list is drawn in full and made the old rule pick the list. Both apps' checks ran: 9 tests here, Emptio 2 native tests of its own (texts) besides its engine and app tests, Mixtura 13 native tests; both smoke checks and Mixtura's screen check in real GJS 1.80 and Broadway. [Platform pieces](platform.md), [tooling](tooling.md).
