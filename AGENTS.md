@../phosh-toolkit/agents/core.md

# Domus

The household apps and what they share, in one repository
([decision](docs/decisions/one-repository.md)). Knowledge of the whole:
[docs/index.md](docs/index.md). Each part has its own `AGENTS.md` and
`docs/`; they add to this file and do not repeat it.

| Folder           | What                                                                     |
| ---------------- | ------------------------------------------------------------------------ |
| `packages/model` | materia, the general model: pure, no domain, no host API                 |
| `packages/host`  | hospes, host code the apps share: spaces, sync, storages, the frame      |
| `packages/list`  | the list package (name provisional): the shopping list's entry, pure     |
| `packages/gjs`   | what the native Linux apps share                                         |
| `apps/mixtura`   | Mixtura (Drink Builder)                                                  |
| `apps/culina`    | Culina (Cook's Workbench)                                                |
| `apps/emptio`    | Emptio (Shopping List)                                                   |
| `apps/domus`     | Household (`@domus/app`), the app at the root of the address: sync setup |
| `scripts`        | checks and the site build that span the parts                            |

The apps are web apps (PWA); the GTK rules do not apply, except in an
app's native package `apps/<app>/packages/linux`
([decision](docs/decisions/native-linux-gjs.md)), whose `AGENTS.md`
imports them.

## Rules for every part

- **Own local data, offline first.** No server of ours, no account, no
  telemetry. Requests go only to a storage or connector the household
  set up; without one, none.
- **Parts stay apart.** An app imports nothing of another app, a shared
  package nothing of an app (`npm run boundaries`). Code moves to a
  shared package when a second app needs it, never in advance and never
  as a copy, and its users change in the same commit; a bug in it is
  fixed there. A shared package's public entry is a contract: a changed
  export gets an entry in its `docs/log.d/`.
- **One shell.** Header, navigation, settings, sync display, toasts and
  banners are shared ([decision](docs/decisions/shared-shell.md)); an
  app builds none of its own.
- **One design.** Tokens only, one accent per app, the frame, the copy
  rules and the checklist of [docs/design.md](docs/design.md); an app's
  own `docs/design.md` adds to it.
- **Engines and models are pure**: no clock, no randomness, no host API;
  every rule has a test vector run through the public entry.
- **Derive, don't store**: only what a person entered is stored.
- **Sources and licences.** Every data set, ratio, recipe and pairing
  names its source and licence; what the project wrote itself says so.
- **Screens** work at 360 × 720 with touch and at desktop size, light
  and dark, English and German.

## Fixes and reviews

From a study of another agent-built project on 2026-11-20
([reviews](docs/reviews.md#where-these-rules-come-from)).

- **A fix proves its test.** Its commit message names the test, the
  commit on which that test fails (run it there) and the neighbouring
  cases that passed before and after. A test that passes without the fix
  is said to be such or removed.
- **Ordering defects** (a change during a sync, two tabs, a storage that
  fails half way) get a row in their part's ordering table, first
  [sync orderings](packages/host/docs/sync-orderings.md); one without a
  test is listed as not pinned.
- **Say what a test does not prove** next to the claim: a fake storage,
  an injected clock, no real device.
- **Work by several agents** gets an entry in
  [docs/reviews.md](docs/reviews.md) in the same pull request: who did
  what, who checked what (never their own part), the findings, the
  counts, what nobody verified.
- **What a check finds is fixed in the app**, never by bending the check.

## Before committing

1. `scripts/check.sh <part>` for the part you changed (`model`, `host`,
   `list`, `gjs`, `mixtura`, `culina`, `emptio`, `domus`), what its CI
   job runs, and `scripts/check.sh root`; `scripts/check.sh` alone (all
   of these) when you changed `packages/`, a root file or more than one
   part; after a change to a screen also `scripts/check.sh <app> e2e`.
   It installs what is missing ([checks](docs/development.md#checks)).
   A part's `AGENTS.md` names further checks.
2. The part's `docs/` in the same commit, with the log entry as a new
   file in its `docs/log.d/`; what concerns the whole repository goes
   into the root `docs/`.
