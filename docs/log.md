# Log

## 2026-12-22 (no trailing period, issue 207)

- **Decided by the agent** ([copy](design.md#copy)): one sentence that stands alone ends without a period in the native apps, in Emptio's web app and in the shared Report a Problem dialog; Culina, Mixtura and Household keep it on the web. Reason: Emptio's texts are short hints and toasts, used by both of its apps; Culina's 334 such texts stand in paragraphs beside each other, where the period parts them.

## 2026-12-22 (engines import no host package, issue 191)

- **Update**: `npm run boundaries` treats every app's engine (`apps/<app>/packages/engine`) as pure, like materia and the list package: its `src/` may not name `@nexumia-de/hospes` or `@nexumia-de/gjs`, a pure part's `src/` may not leave it by a relative path, and an engine's may not name another package of its own app (`@<app>/app`, `@<app>/linux`). New `scripts/check-boundaries.test.mjs`, which `npm run boundaries` runs first ([development](development.md#boundaries)). The three apps' ESLint rules for the engine forbid the host packages too. No engine imported one.

## 2026-12-22 (the frame of the native apps, issue 192)

- **Update**: steps 5 and 10 of the [shared shell](decisions/shared-shell.md) are done: toasts, main menu, About dialog, style row and join group of the three native apps are in `packages/gjs` ([gjs log](../packages/gjs/docs/log.md)); native toasts have the web's timing (5 s, 8 s with Undo).

## 2026-12-17 (the toolkit's page composition rules in the native apps, issue 188)

- **Fix**: no bottom bar button of the native apps is a `pill` any more (toolkit adaptive rule 10): Culina's `barButton` and its Back and Next while cooking, the shared Create Space page (`packages/gjs/src/spaces.ts`) and the Report a Problem dialog (`report-dialog.ts`); they keep their 44 px (56 px while cooking). Mixtura's native hint "Try another word" has no trailing period (P8). `dim-label`, deprecated in libadwaita 1.7, is `dimmed` in all three native apps. New `npm run gtk-classes` (`scripts/check-gtk-classes.mjs`, in `npm run check` and CI's `root-checks`) fails on a deprecated class ([development](development.md#gtk-classes)). Logs of [Culina](../apps/culina/docs/log.md), [Mixtura](../apps/mixtura/docs/log.md), [Emptio](../apps/emptio/docs/log.md) and [gjs](../packages/gjs/docs/log.md).
- **Review fix** (pull request 200): CI's `format:check` failed on four logs (no blank line before the next entry); `check-gtk-classes.mjs` used `import.meta.main`, which can be missing on Node 22 and then passes silently, and now uses the guard of `check-words.mjs`. P8 is kept in all native texts, not only Mixtura's hint: 66 single-sentence texts of the three apps' `strings.ts` and `packages/gjs/src/texts.ts` lost their period, pinned by `trailingPeriods` ([gjs](../packages/gjs/docs/platform.md)) in each strings test.

## 2026-12-17 (CI timeouts of the native checks, issue 131)

- **Update**: `emptio-linux-check`, `mixtura-linux-check` and `culina-linux-check` stop after 10 minutes (were 30). Their successful runs in the last 40 CI runs took 29-68 s (86 jobs, Actions API). The GJS smoke run inside them stops itself after 120 s ([gjs log](../packages/gjs/docs/log.md)).

## 2026-12-07 (one word for one thing, issue 100)

- **Creation**: [words](design.md#words), the glossary of what several apps show: space / Raum, storage / Speicher, stock / Vorrat, in stock / im Vorrat, can make / machbar, each with the spellings it replaces, and `npm run words` (`scripts/check-words.mjs`, in `npm run check` and CI's `root-checks`), which reads that table and fails when a string file still uses one ([development](development.md#words)). The texts follow it: German "Space" is "Raum" in Emptio (web and native), Culina (web and native), Mixtura's native app and the shared native pieces (`packages/gjs`); Culina's stock is "Stock" (was "What is there") on the web and natively; Mixtura says "Can make" (was "Makeable") and "in stock" (was "at hand", natively also "im Vorrat" for "im Haus"). The logs of [Culina](../apps/culina/docs/log.md), [Mixtura](../apps/mixtura/docs/log.md), [Emptio](../apps/emptio/docs/log.md) and [gjs](../packages/gjs/docs/log.md).
- **Update** (review): the check also reads the strings inside a template literal's `${…}` (a plural in a ternary, a nested template), pinned by `scripts/check-words.test.mjs`, which `npm run words` runs first ([review](reviews.md#2026-12-07-review-of-pull-request-166-one-word-for-one-thing-space-and-stock-issue-100)).

## 2026-12-07

- **Update**: `actions/setup-node` 7.2.0 (pull request 148). Dependabot's `github-actions` entry also watches the composite actions in `.github/actions/` (`directories`), whose `setup-node` pin it had left at 7.1.0.

## 2026-12-08 (design polish, issue 103)

- **Update**: the small things of the design review of 2026-12-01 in Mixtura, Emptio, Household and the native apps ([issue 103](https://github.com/nexumia-de/domus/issues/103)): details in the logs of [Mixtura](../apps/mixtura/docs/log.md), [Emptio](../apps/emptio/docs/log.md), [Culina](../apps/culina/docs/log.md) and [Household](../apps/domus/docs/log.md).

## 2026-12-07 (issue 99)

- **Update**: Household is on the shared frame (step 12 of the [shared shell](decisions/shared-shell.md)): the frame's header with title, back and the gear, a Settings page with language, theme, About and Report a problem; no footer. [Household's log](../apps/domus/docs/log.md).

## 2026-12-07 (set up sync, issue 97)

- **Update**: [design](design.md#frame): the sync icon's toast of a space on this device only offers Set up sync (Household's Connect a storage for the space), never Sync now, in every web app; Household's Home offers Connect “Home” to a storage first while no space has a storage. [Frame](../packages/host/docs/frame.md), the logs of [Household](../apps/domus/docs/log.md), [Emptio](../apps/emptio/docs/log.md), [Mixtura](../apps/mixtura/docs/log.md), [Culina](../apps/culina/docs/log.md). The native apps have no Household to open and are unchanged.

## 2026-12-07 (issue 50)

- **Update**: shared navigation and settings pieces (steps 4 and 7 of the [shared shell](decisions/shared-shell.md)): the frame's navigation (bar below 720 px, rail from 720 px, the current entry in the accent, bold, with a filled pill) in Mixtura and Culina; the language and theme as the frame's segmented buttons with one wording (Follow device / Light / Dark, Wie das Gerät / Hell / Dunkel) in all four web apps; one `--header-h` (56 px) set by the frame. D2 and D3 of [design](design.md), decided by the owner, are recorded there and the three rows of the differences are gone. [Frame](../packages/host/docs/frame.md), the logs of [Mixtura](../apps/mixtura/docs/log.md), [Culina](../apps/culina/docs/log.md), [Emptio](../apps/emptio/docs/log.md), [Household](../apps/domus/docs/log.md). The native apps keep GNOME's "Follow System" (`packages/gjs/src/texts.ts`).
- **Update**: [reviews](reviews.md) has the entry for the review of pull request 151; a tap on the pressed segmented button no longer reloads the page.

## 2026-12-06

- **Update**: the owner chose (a) for D5: Culina draws "Erase everything on this device" in `--danger`, and nothing else; the question moved to "Decided by the owner" and the row of the difference is gone from [design](design.md). [Culina's log](../apps/culina/docs/log.md).
- **Update**: CI is faster (`.github/workflows/ci.yml`). Mixtura's browser scripts and its slow-device pass run in three jobs each instead of one (9.4 and 8.2 minutes were the longest jobs of a run on `main`); `culina-e2e`, `emptio-e2e` and `domus-e2e` start together with their app's check instead of after it, which was the longest path of a Culina pull request; a newer push to a pull request cancels its running checks; every job has a time limit of 30 minutes (one run had hung for six hours).
- **Update**: the toolkit's reusable release workflow (`.github/workflows/release.yml`, the three native apps) is pinned to v0.10.0 (`3cf8d3f`, before v0.8.1), the tag the app repositories use now.
- **Update**: Culina's web app is on the shared frame (issue 49, step 3 of the [shared shell](decisions/shared-shell.md)): header with the page's title, back in the header, the frame's toast and sync icon; the row of the difference is gone from [design](design.md). [Culina's log](../apps/culina/docs/log.md), [frame](../packages/host/docs/frame.md).

## 2026-12-04

- **Fix of a browser check** (`scripts/site-e2e.mjs`, issue 89): the wait for each app's cache in a fresh profile handed `page.waitForFunction` a predicate that returns a promise, which Playwright does not await, so it returned at once; it now polls `caches.keys()` from Node and fails with a sentence after 15 s. [Reviews](reviews.md) has the entry for pull request 127.

## 2026-12-03

- **Update**: [design](design.md): Emptio's radios and check boxes take the accent and Categories left the header for a link in Settings (issue 58); the row of the differences is gone.
- **Update**: the app icons are one family (issue 53, [design](design.md#icons)): the same rounded square, the app's accent, one white line glyph from the 24 px grid; Culina a pot (was a sheet with a bookmark), Emptio a checklist (was a sheet with ticks), Household a house on Blue (was an outline on cream). Mixtura's glass is unchanged. Looked at as SVG and PNG at 192, 48 and 32 px and as a circle mask in Chromium; no device, no launcher. The owner decides the look.
- **Update**: [design](design.md): the frame's toast leaves room under the last row and the sync icon of "on this device only" is no phone (issue 52); the difference row is gone. [Frame](../packages/host/docs/frame.md).

## 2026-12-02

- **Update**: [reviews](reviews.md) has the entry for the review of pull request 113 (Culina survey of free sources, issue 32).

## 2026-12-01

- **Update**: [owner checks](owner-checks.md#on-a-device): an agent ran on the phone what needs no account: the native Linux apps (Culina, Emptio, Mixtura from the shared Flatpak repository) start there with empty data directories; results in each app's native Linux page. The web-app installs, the screen reader and everything with accounts, books or names stay with the owner.

## 2026-11-30

- **Update**: [reviews](reviews.md) has the entry for Mixtura's drinks list (issue 60, pull request 86): two runs wrote it, a third reviewed it.
- **Update**: `npm run e2e:site` also checks that the Household page at the root shows every app's icon from the app's folder (`<app>/icons/icon.svg`, issue 59). [Deployment](deployment.md#what-sharing-an-address-means), [Household's screens](../apps/domus/docs/screens.md#home).
- **Update**: dev dependencies (pull request 79): `@types/node` 22.20.7, `typescript-eslint` 8.74.0, `vitest` 5.1.2. TypeScript stays at 6.0.3: typescript-eslint 8.74 allows TypeScript `>=4.8.4 <6.1.0`, so 7.0.2 made `npm ci` fail (ERESOLVE) in every CI job. Dependabot now skips TypeScript majors until typescript-eslint supports TypeScript 7.

## 2026-11-29

- **Creation**: the ruleset `.github/rulesets/main.json` (asked by the owner): pull requests only, no deletion or force push of `main`, no bypass, and the required checks `CI OK` and `culina / Changelog`, `mixtura / Changelog`, `emptio / Changelog`. `CI OK` is a new job at the end of `ci.yml` that needs every CI job except the release and deploy jobs and fails when one failed or was cancelled; a skipped job counts as passed. It exists because the jobs run only for the parts a change touches, and a skipped matrix job (`culina-flatpak (${{ matrix.arch }})`) never reports the name a ruleset would list.

## 2026-11-28

- **Creation**: [design](design.md), the design of the household apps as one family (what was only in Mixtura's and Culina's own design documents, and nothing for Emptio and Household), from a review of the four web apps by an agent (Chromium, 390 × 844 and 1280 × 820, light and dark; no device, no screen reader, no person). Its findings are issue 48 with twelve sub-issues (49 to 60); five questions for the owner (D1 to D5) are in the document.
- **Update**: the `AGENTS.md` files are shorter (about 4800 words to 3100): the rules every part had (own local data, parts apart, pure engines with vectors, derive don't store, sources and licences, screen sizes, the checks before committing, e2e after a screen change) stand once in the root file, which also points to the design; each part keeps only its own. No rule was dropped; the native apps' files are unchanged.
- **Update**: the native apps are released from nexumia-de/domus ([move](move-to-nexumia-de.md)): the 5 old tags and releases copied from suitably/domus, phosh-apps' `apps.txt` reads the new place, and `culina-v0.2.0`, `mixtura-v0.2.0` and `emptio-v0.3.0` released (pull requests 45 to 47). The release pull requests and tags were made by hand: the secret `RELEASE_TOKEN` is set but may not write to this repository (HTTP 403), and the session's token may not start a workflow.

## 2026-11-24

- **Creation**: a fourth shared package, [the list package](../packages/list/docs/index.md) (`packages/list`, `@nexumia-de/list`; the name is provisional and the owner's to choose): the household's shopping list as every app writes it (the entry, its record in the collection `list`, rules 4 and 5, the usual items), pure, moved out of Emptio without a change of behaviour, because Culina now puts what a dish lacks on the list ([Culina's roadmap, goal 11](../apps/culina/docs/roadmap.md)). Wired: `npm run check:list` in `npm run check`, the CI job `list-check` (a change under `packages/list` runs Culina and Emptio too), and `npm run boundaries` now also fails when a pure package (`packages/model`, `packages/list`) imports a host package in its `src/`.

## 2026-11-23

- **Update**: Culina's visible name is Cook's Workbench (owner; [Culina's log](../apps/culina/docs/log.md)); the issue forms, Household's list of apps and Emptio's entry screen name it so. The owner also answered four of the five open points of Culina's building kit decision.
- **Update**: the addresses of this repository name nexumia-de/domus ([move](move-to-nexumia-de.md), the mapping table): `ISSUE_REPOSITORY` in `packages/host` (Report a Problem of every app opens its issues in the new place from the next build on), the About dialogs and the homepage and bugtracker of the three metainfo files, Culina's data notice, the browser check of the report, [feedback](feedback.md), and the `apps.txt` lines named in comments and documents. **Not changed**: the two screenshots of Emptio's metainfo (the release `emptio-v0.2.1` is not in the new place), and the logs, reviews and decisions that record what was. **Still not moved**: tags, releases, the open issues, the secrets; phosh-apps' `apps.txt` still names suitably/domus.
- **Update**: the [move to nexumia-de/domus](move-to-nexumia-de.md) has begun, by way B (copy), on the owner's word in the session ("move everything to nexumia-de, so that you can work in the repository properly"). Pushed from a session: `main` and the 24 other branches of suitably/domus, 25 in all, at the commits they had on 2026-11-23 (`main` at 393ac27). **Not moved**: the 5 tags (the session's git proxy refused the push of tags with 403), and with them the 5 releases and their files; the open issues and pull request 52; the four secrets; the mapping of the addresses that name suitably/domus (among them `ISSUE_REPOSITORY`, so reports from the apps still go to the old place). suitably/domus is unchanged and must stay readable until those are done.
- **Decision**: Culina's purpose, by the owner: [open the app and find what to cook, from a building kit](../apps/culina/docs/decisions/building-kit.md); the Culina line of the README and of `AGENTS.md` follows ([Culina's log](../apps/culina/docs/log.md)).

## 2026-11-22

- **Creation**: [move to nexumia-de/domus](move-to-nexumia-de.md), prepared on the owner's request (credentials tomorrow): nexumia-de/domus exists and is empty; two ways (A transfer, recommended as a judgement; B copy); every address of `suitably/domus` here and in the 22 readable repositories of nexumia-de, searched in clones since GitHub's code search returned nothing; "suitably" as developer, copyright holder and Liberapay account stays. Found again: nexumia-de/culina, mixtura and emptio are not archived. Blocked: `docs.github.com` (403 from the proxy). Nothing moved.

- **Creation**: [Report a problem from the apps](feedback.md), the toolkit's in-app issue reports (owner, 2026-11-22): every app, native and web, has **Report a Problem…** next to About (Household on its home page); with the user's own classic `public_repo` token the issue is created in `suitably/domus`, otherwise GitHub's issue form opens filled in. Shared code in `packages/host` (report, request, texts, the web dialog) and `packages/gjs` (keyring on libsecret, the libadwaita dialog); the native About dialogs link the filled-in bug form. New issue forms `bug.yml` and `feature.yml` with an `app` field. Checks: host tests, the three native smoke checks, Emptio's screen and browser checks, the full `npm run check`.

- **Update**: screenshots of the native apps ([CI for the native apps](development.md#ci-for-the-native-apps)). Emptio, Mixtura and Culina had none in the store because their `release.toml` declared no shots, their metainfo had no `<screenshots>`, and `native-flatpak` (unlike the toolkit's `flatpak.yml`) took none. Now each declares its main page with its recorded data; the x86_64 Flatpak job takes the shots with phosh-toolkit's `release.py`, composes the AppStream data with `--no-net`, and `native-release` attaches them; a changelog fragment per app lets the next release write `<screenshots>`. Found on the way and fixed in phosh-toolkit (`screenshot.sh` took a long list for the window, so Mixtura's and Culina's shots opened their first row); `toolkit-ref` is v0.7.2, the tag with that fix. Checked here with GJS 1.80 in Broadway with the toolkit's scripts on the apps' `gjs` bundles (12 shots, looked at); not checked: the shots from the Flatpak, which only CI builds. Also decided by the owner: the native apps do not share their spaces ([decision](decisions/native-linux-gjs.md)).

- **Decision**: [triage of every open issue](decisions/issue-triage-2026-11-22.md), by an agent on the owner's instruction that none stays open and nothing is asked: 3 issues of this repository and 61 of the old repositories nexumia-de/culina, emptio and mixtura, which the import of 2026-11-19 superseded. Built: Culina's correction of a dish's characters (issue 27) and Mixtura's label in name for the variant link. Checked as far as the network allows: Culina's [name check](../apps/culina/docs/name-check.md). Everything that needs a device, an account, a book or a legal check is in [what only the owner can do](owner-checks.md). Not verified: nobody reviewed the decisions; three subagents started for the reading stopped at a usage limit and contributed nothing.

## 2026-11-21 (evening)

- **Decision**: by the owner: one shared app shell ([decision](decisions/shared-shell.md)). Why every app had its own (separate repositories until 2026-11-19, the sharing rule applied to logic only, no check), what is shared from now on, the plan in five steps (Emptio done in pull request 19; Mixtura, Culina, shared navigation and settings, native apps). Open after this session: pull requests 18 (Culina native) and 19 (Emptio frame) wait for CI, which stopped running (Actions minutes of the private repository, presumably); the owner makes the repository public or raises the limit.

## 2026-11-21 (Culina)

- **Creation**: Culina's native Linux app (`apps/culina/packages/linux`, app id `de.nexumia.Culina`, visible name Cook's Notebook, release 0.1.0), the third native app, roadmap goal 11. The web app exports a screen-free `@culina/app/core`; `packages/gjs` gained `language` (the device's language for web code that reads `navigator.languages` at load) and `texts` (English and German texts the native apps share); the licence texts of Ajv and fast-deep-equal moved from Mixtura's `data/licenses/` to `packages/gjs/licenses/`. CI: `culina-linux-check`, `culina-flatpak` (x86_64, aarch64) and `culina-release` on a tag `culina-v*`; a change to `packages/gjs` now runs Culina too. [Culina's native app](../apps/culina/docs/native-linux.md), [gjs](../packages/gjs/docs/platform.md).

## 2026-11-21 (later)

- **Open** (handoff, the lead session ended): Culina's native app is built by an agent on the branch `culina-native` (pushed regularly, `WIP:` commits unfinished); still to do: review it, add a `culina` job to `.github/workflows/release.yml`, a `docs/reviews.md` entry, a pull request. The owner: make `suitably/domus` public (phosh-apps cannot read a private repository's releases; every publish run fails until then), the secret `RELEASE_TOKEN`, the tag `mixtura-v0.1.0`, then the line `suitably/domus mixtura-v*` in phosh-apps' `apps.txt`. The proposal of a Culina finder "what do I feel like" (base, then characters such as tomatoey or creamy computed from the ingredients, not tagged by hand) is written: [dish characters](../apps/culina/docs/dish-characters.md).

- **Update**: releases of the native apps are automatic ([release workflow](../.github/workflows/release.yml)), as the owner asked: the toolkit's reusable `release.yml` (v0.6.0, `tag-prefix`) runs once per app; fragments in an app's `changelog.d/` become a pull request "Release <app>-v<version>", and merging it tags `<app>-v<version>`. Needs the secret `RELEASE_TOKEN`. Checked locally: `release.py tag` gives `emptio-v0.1.0` and `mixtura-v0.1.0`, and the changelog check asks no Emptio fragment for a Mixtura change; the workflow itself has not run.

- **Creation**: Mixtura's native Linux app (`apps/mixtura/packages/linux`, app id `de.nexumia.Mixtura`, release 0.1.0), the second native app, roadmap goal 11. The platform pieces moved out of Emptio into the new shared package `packages/gjs` (`@nexumia-de/gjs`, with its tests, `npm run check:gjs`, root `check` and the boundaries unchanged); the sync status words moved to the host package. CI: `mixtura-linux-check`, `mixtura-flatpak` (x86_64, aarch64) and `mixtura-release` on a tag `mixtura-v*`, and `gjs-check`; Emptio's three jobs keep their names and now use the same composite actions (`.github/actions/`). Verified in real GJS 1.80 and Broadway here (smoke checks of both apps, 18 screen checks and a wide screenshot of Mixtura, 17 of Emptio); not verified: the Flatpak build, a phone, a real storage. [Decision](decisions/native-linux-gjs.md), [Mixtura's native app](../apps/mixtura/docs/native-linux.md), [gjs](../packages/gjs/docs/platform.md).

## 2026-11-21

- **Decision**: by the owner: Emptio, Mixtura and Culina all go into the shared Flatpak repository `flatpak.nexumia.de`. Each native app releases with a tag `<app>-v<version>`; Emptio's release job is built (`emptio-release`), phosh-apps reads `suitably/domus emptio-v*` (nexumia-de/phosh-apps pull request). Mixtura and Culina have no native app yet. [Decision](decisions/native-linux-gjs.md), [Emptio's releases](../apps/emptio/docs/native-linux.md#releases).

## 2026-11-20

- **Update**: goal 8, Culina's stock on spaces: the collection `stock` of a space, shared with Mixtura; old items are moved once; the export no longer holds stock. How the two catalogues meet is written down as a proposal (a table with the shared catalogue package, not built). [Roadmap](roadmap.md), [decision](../apps/culina/docs/decisions/stock-in-spaces.md). The work of this day by several agents is in the [review record](reviews.md).

- **Decision**: by the owner: native Linux apps for Phosh as libadwaita screens in GJS, Emptio first, inside this repository ([decision](decisions/native-linux-gjs.md), [roadmap](roadmap.md) goal 11). Emptio's is built (`apps/emptio/packages/linux`); CI has `emptio-linux-check` and `emptio-flatpak`. No Flatpak was built and no phone was used.
- **Update**: goal 7, Emptio on spaces. The shopping list exists as an app under `/emptio/` (`scripts/site.mjs`, the Household home page lists it, `site-e2e.mjs` takes an app without a database of its own); CI has `emptio-e2e`, a change to the host package or the model now also runs Culina's and Emptio's checks, the deploy waits for `emptio-check` and asks the address for `/emptio/`. The host package took over what two apps need: the loops of an app (from Mixtura), the choice of the shown space, a store on files, a service worker, and the browser harness with the fake of GitHub's API (from the Household app). [Roadmap](roadmap.md), [behaviour](../apps/emptio/docs/behaviour.md).

- **Creation**: rules for fixes and for work by several agents in [AGENTS.md](../AGENTS.md) (a fix names the commit its test fails on and the controls; a document per class of defect; the review record), the [review record](reviews.md) with its first entry, and the first ordering table, [sync orderings](../packages/host/docs/sync-orderings.md). Taken from a study of another agent-built project.
- **Update**: goal 6, Mixtura on spaces. Stock is the collection `stock` of a space in the shared database; Mixtura's own sync (places, storages, passphrases, invites, the Sync page) is removed and its names are the shared ones. The host package has a space on this device only (`device.ts`: `ensureSpace`, `isDeviceOnly`), which the Household app lists and can connect to a storage (`#/spaces/<id>/connect`). The earlier sync model (place document, envelope, units, passphrase cipher) left `packages/model` and `packages/host`. CI lost `mixtura-webdav`; `scripts/site-e2e.mjs` checks that a space Mixtura made shows in the Household app. Nothing was run against a real storage. [Roadmap](roadmap.md), [decision](../apps/mixtura/docs/decisions/stock-in-spaces.md).

## 2026-11-19

- **Creation**: goal 5, the Household app (`apps/domus`, `@domus/app`) replaces the static root page: spaces, GitHub and WebDAV storages, invite with QR code, join, change access, every failure in words, English and German. The site's root now comes from its build (`scripts/site.mjs`, `build-site.mjs`: every root file gets the baseline headers and `no-cache`), `scripts/site-e2e.mjs` also checks that the root app loads, lists both apps, has no manifest and no service worker; root `check` includes `check:domus`; CI has `domus-check`, `domus-e2e` and a path filter for it (a change to the host package or the model runs it, a change to it runs `site-check`). `adapterFor` in the host package takes an optional `apiBase`. Not installable; nothing run against the real GitHub. [Roadmap](roadmap.md), [screens](../apps/domus/docs/screens.md).
- **Creation**: goal 4, the GitHub storage adapter in the host package, tested against a fake of the API only. [Roadmap](roadmap.md).
- **Creation**: goal 3, spaces, in the model (rules and formats with vectors) and in the host package (key derivation, sealing, invite link, the shared database `domus`, the sync cycle, the loop). No app uses them yet. [Roadmap](roadmap.md).
- **Update**: goal 2 of the [roadmap](roadmap.md) is done in part: `packages/host` (`@nexumia-de/hospes`) holds the sync cipher and the WebDAV adapter taken out of Mixtura, which uses them from there. Mixtura's store, cycle, scheduler, bindings and invites were not moved; they are rebuilt for spaces in goal 3.
- **Update**: [decision](decisions/one-origin-spaces-storages.md#storages): setting up GitHub from the app is three guided steps with filled-in links, not one click, and why. The owner created the private repository for their data.
- **Update**: the owner installed the apps from `domus.nexumia.de` and they are separate apps; goal 1 of the [roadmap](roadmap.md) is done.
- **Update**: `domus.nexumia.de` is live (first `site-deploy`). The apps' own deploys are replaced by `forward-old-addresses`: `mixtura.nexumia.de` and `culina.nexumia.de` redirect to the app's folder. [Deployment](deployment.md).
- **Creation**: goal 1, one address. `npm run build:site` puts the root page (`apps/domus`), Mixtura and Culina under one address with one `_headers` file; `npm run e2e:site` checks that the apps stay apart; CI jobs `site-check` and `site-deploy` to `domus.nexumia.de`. Mixtura's service worker no longer deletes the caches of other apps. [Deployment](deployment.md).
- **Decision**: by the owner: GitHub (a private repository with a token) is the owner's storage and comes first; an invite may carry the storage access; removal markers go after 90 days; Dropbox, Google Drive and OneDrive are left to others. In [the decision](decisions/one-origin-spaces-storages.md) and the [roadmap](roadmap.md).
- **Decision**: by the owner: one address `domus.nexumia.de`, sync on spaces, the storages on offer, nothing to carry over. [Decision](decisions/one-origin-spaces-storages.md) with the agent's choices; the order of work in the [roadmap](roadmap.md).
- **Creation**: the repository. materia, Mixtura, Culina and Emptio imported with their histories (323 commits) into `packages/model` and `apps/`; one npm workspace and lockfile; `npm run check` from the root; the boundaries check; one CI workflow. [Decision](decisions/one-repository.md), [development](development.md).
