---
type: Guide
title: Development
description: The layout of the repository, the one npm workspace and its lockfile, the one check command (scripts/check.sh) from the root and per part, the boundaries and words checks, CI, how the four histories were imported, and what still points at the old repositories.
tags: [development, workspace, checks, ci, boundaries, import]
generated: { by: claude-code, at: 2026-11-19 }
sources:
  - id: decision
    title: 'Decision: one repository'
    url: decisions/one-repository.md
---

# Development

## Layout

| Folder           | Workspace names                                                            | Came from          |
| ---------------- | -------------------------------------------------------------------------- | ------------------ |
| `packages/model` | `@nexumia-de/materia`                                                      | nexumia-de/materia |
| `packages/host`  | `@nexumia-de/hospes`                                                       | new                |
| `packages/list`  | `@nexumia-de/list` (name provisional); the shopping list's entry and rules | new                |
| `packages/gjs`   | `@nexumia-de/gjs`; what the native Linux apps share                        | new                |
| `apps/mixtura`   | `mixtura`, `@mixtura/engine`, `@mixtura/app`, `@mixtura/linux`             | nexumia-de/mixtura |
| `apps/culina`    | `culina`, `@culina/engine`, `@culina/app`, `@culina/linux`                 | nexumia-de/culina  |
| `apps/emptio`    | `emptio`, `@emptio/engine`, `@emptio/app`, `@emptio/linux`                 | nexumia-de/emptio  |
| `apps/domus`     | `@domus/app`; Household, the app at the root of the address                | new                |
| `scripts`        | none; checks and the site build that span the parts                        | new                |

Each part keeps its own `docs/`, `AGENTS.md`, ESLint and Prettier
configuration and TypeScript base, as it had them
([decision](decisions/one-repository.md)).

## Install

Node 22.12 or later (`.nvmrc`). From the root:

```sh
npm ci
```

There is one `package-lock.json`; `apps/domus` is a workspace of its own
(`@domus/app`, its tooling files are its own, `qrcode-generator` is
its one dependency besides the two shared packages). The development dependencies are in
the root `package.json`; a part declares only what it alone needs.
`npm ci` also builds `packages/model/dist` (its `prepare` script), which
the engines of Mixtura and Culina import.

## Checks

```sh
scripts/check.sh
```

The one command for the checks, in a session and in CI: the jobs of
`.github/workflows/ci.yml` call it with their part, so the two cannot
drift apart. It stops at the first failure and prints `check: passed.` at
the end. `npm run check` is the same command.

| Command                             | CI job               | What                                                                             |
| ----------------------------------- | -------------------- | -------------------------------------------------------------------------------- |
| `scripts/check.sh`                  | none                 | `root` and every part, about three minutes                                       |
| `scripts/check.sh root`             | `root-checks`        | the checks that span the parts                                                   |
| `scripts/check.sh <part>`           | `<part>-check`       | one part: `model`, `host`, `list`, `gjs`, `mixtura`, `culina`, `emptio`, `domus` |
| `scripts/check.sh <app> e2e`        | `<app>-e2e`          | the browser checks of `mixtura`, `culina`, `emptio` or `domus`                   |
| `scripts/check.sh mixtura e2e:slow` | `mixtura-e2e-slow`   | the same on a slow device                                                        |
| `scripts/check.sh model pack`       | `model-pack-install` | packs the model and installs it into an empty project                            |
| `scripts/check.sh site`             | `site-check`         | builds the whole address and checks it ([deployment](deployment.md))             |

Arguments after `e2e` go to the browser script
(`scripts/check.sh mixtura e2e --shard=1/3`).

- **Install.** It runs `npm ci` when `node_modules` is missing or older
  than `package-lock.json`, and builds the model again when its source is
  newer than its build: the apps import the build, and CI always has a
  new one. Runs side by side do this one after the other.
- **Side by side** in one checkout run only different parts, and `model`
  (also `model pack`) alone: it deletes and rebuilds what the apps
  import, and `mixtura` then fails with type errors (seen on
  2026-12-24). Mixtura's check and browser checks build the same folders
  too. CI has a checkout per job.
- **Chromium** for the browser checks: the one in
  `PLAYWRIGHT_CHROMIUM_PATH`, Playwright's own, the one in `PLAYWRIGHT_BROWSERS_PATH` of a
  cloud session, otherwise `playwright install --with-deps` (needs root
  or `sudo`).
- **Not covered:** the native apps' jobs (`<app>-linux-check`,
  `<app>-flatpak`; the commands are in each native package's
  `AGENTS.md`), the `Changelog` checks and the deploy.
- `scripts/check.test.mjs` runs the script with stand-ins for npm and
  npx and compares its parts with `package.json` and `ci.yml`.

The npm scripts it runs, also to be used alone:

| Command                  | What                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run check:root`     | the six below, in this order                                                                                                         |
| `npm run format:check`   | Prettier on the root files (not `apps/`, not `packages/`)                                                                            |
| `npm run boundaries`     | no app imports another app, no shared package imports an app, no pure part (`model`, `list`, an app's engine) imports a host package |
| `npm run words`          | no text of an app or shared package uses a spelling the [glossary](design.md#words) rules out                                        |
| `npm run gtk-classes`    | no native source (`apps/<app>/packages/linux/src`, `packages/gjs/src`) uses a GTK style class libadwaita deprecated                  |
| `npm run check-command`  | the tests of `scripts/check.sh`                                                                                                      |
| `npm run deploy-scripts` | the tests of the [deploy checks](deployment.md#checks-around-the-deploy) and of `scripts/toolkit-commit.sh`                          |
| `npm run check:model`    | materia: format, lint, typecheck, tests, build                                                                                       |
| `npm run check:host`     | hospes: format, lint, typecheck, tests                                                                                               |
| `npm run check:list`     | the list package: format, lint, typecheck, tests                                                                                     |
| `npm run check:gjs`      | gjs: format, lint, typecheck, tests                                                                                                  |
| `npm run check:mixtura`  | Mixtura: format, lint, typecheck, tests, build (native app too)                                                                      |
| `npm run check:culina`   | Culina: format, lint, typecheck, tests                                                                                               |
| `npm run check:emptio`   | Emptio: format, lint, typecheck, tests                                                                                               |
| `npm run check:domus`    | Household: format, lint, typecheck, tests                                                                                            |

`npm run build:site` and `npm run e2e:site` build and check the whole
address ([deployment](deployment.md)). The browser checks of Household
are `npm run e2e -w @domus/app` (against a fake GitHub API on localhost,
[development](../apps/domus/docs/development.md#browser-checks)).

Other scripts of a part run with `-w`, for example
`npm run e2e -w mixtura` or `npm run build -w culina`. What they do is
in the part's own `docs/development.md`.

### CI run time

A browser job (`<app>-e2e`) starts together with its app's check, not
after it. Mixtura's browser scripts and its slow-device pass run as three
jobs each (`mixtura-e2e (1/3)` to `(3/3)`, the same for
`mixtura-e2e-slow`), split by `e2e/run.mjs --shard=I/N`
([Mixtura's development](../apps/mixtura/docs/development.md)). A newer
push to a pull request cancels the run of the older one, whose `CI OK`
then fails on the older commit only; runs on `main` and on tags are never
cancelled. Every job has a time limit (30 minutes, `CI OK` 5).

### CI for the native apps

`.github/workflows/ci.yml` has, for each native app, three jobs with the
same shape: `<app>-linux-check`, `<app>-flatpak` (x86_64 and aarch64) and
`<app>-release` (on a tag `<app>-v<version>`). Their steps are three
composite actions in `.github/actions/` (`native-linux-check`,
`native-flatpak`, `native-release`); a job only says which app and where
its files are. Adding a native app is three short jobs, a tag pattern in
`on.push.tags` and the app's own package. The jobs are not one matrix
because the path filter (`changes`) decides per app and a job's `if`
cannot read a matrix value, and because the job names (`emptio-linux-check`,
`emptio-flatpak (x86_64)`, `emptio-release`) stay as they were. A change
under `packages/gjs` runs both apps' checks.

**Screenshots.** The x86_64 run of `native-flatpak` takes the shots of the
app's `release.toml` (`[[screenshots.shot]]`) from the built Flatpak with
phosh-toolkit's `release.py screenshots` and `screenshot.sh`, checked out
at the commit [`release.yml`](../.github/workflows/release.yml) pins its
reusable release workflow to (`scripts/toolkit-commit.sh`; Dependabot
updates that one pin), and uploads them as the artifact
`<app id>-screenshots` (phone 360 x 720 and desktop 1000 x 700, light and
dark). The data is the app's recorded data: `native-linux-check` runs
`scripts/seed.mjs` into `dist/screenshot-data` and ships it with the bundle,
and the shot exposes it read-only to the sandbox (the apps write nothing
on start; checked by comparing the folder before and after). The build
composes the AppStream data with `--no-net`, so the screenshot URLs of a
tag release, which exist only after the build, are kept; the step fails
when the metainfo lists a shot that was not taken. `native-release`
attaches the shots to the GitHub Release. The metainfo's `<screenshots>`
is written by the release pull request (`release.py prepare`), so it
arrives with an app's next release, not before.
To look at the shots from a cloud session, the artifact download needs
the host `productionresultssa4.blob.core.windows.net` (GitHub's artifact
storage; added by the owner on 2026-11-22).

### Words

`scripts/check-words.mjs` reads the table under [words](design.md#words)
and every string file (`*strings*.ts`, `*texts*.ts`, `*i18n*.ts` under a
`src/` of `apps/` or `packages/`, not tests). It looks only inside string
literals and not at quoted object keys, so `makeable` as a name in code
and `'other-space'` as a key pass; the `${…}` parts of a template
literal are read as code, so a plural in a ternary there
(`` `${n === 1 ? 'Raum' : 'Räume'}` ``) and a nested template are read
too. `scripts/check-words.test.mjs` pins these cases and runs first. German is
a file under `de/`, a file `*-de.ts`, or the part of a file below a
top-level `const` whose name ends in `De` (`textsDe`, `sharedDe`); the
rest is English. A phrase matches as whole words, in any case. It does
not read Markdown, the e2e scripts or the shipped content (dishes,
drinks), and it cannot tell a word that names the same thing in another
way; the table holds only the spellings found so far. On `main` before
issue 100 it listed 53 texts; after it, none.

### GTK classes

`scripts/check-gtk-classes.mjs` reads the sources of the native apps and
of `packages/gjs/src` for a style class libadwaita deprecated, named as
a quoted string (`'dim-label'`, use `'dimmed'`). The table `DEPRECATED`
holds only the classes found so far; `scripts/check-gtk-classes.test.mjs`
runs first. On `main` before issue 188 it listed 14; after it, none. It
does not see a class built from parts, and it does not check where a
class is used (a `pill` in a bottom bar is the design review's job).

### Boundaries

`scripts/check-boundaries.mjs` reads every `import`, `export … from`,
`import()` and `require()` in the source files under `apps/` and
`packages/`. It fails when a relative path leaves the part
(`apps/<name>` or `packages/<name>`) or when a file names a package of
another app (`@<app>/…`; the scope of an app is its folder's name, so
`@domus/…` belongs to `apps/domus`, and `tools/wrangler`'s
`@domus/wrangler-pin` is not read because `tools/` is not scanned and
nothing imports it). It does not read Markdown, JSON or build
configuration, and it does not follow re-exports of installed packages.
It also fails when a file under `src/` of a pure part names a host
package (`@nexumia-de/hospes`, `@nexumia-de/gjs`) or leaves that part by
a relative path; its tests may. The pure parts are `packages/model` and
`packages/list` (since 2026-11-24) and every app's engine,
`apps/<app>/packages/engine` (since 2026-12-22). An engine's `src/` may
not name another package of its own app either (`@<app>/app`,
`@<app>/linux`), since those use the host packages.
`scripts/check-boundaries.test.mjs` runs first.

## How the histories were imported

On 2026-11-19, from the `main` branch of each repository, with
`git filter-repo`: every commit was rewritten so that its files lie in
the part's folder, and the four histories were joined by three merge
commits. Changed on the way:

- Commit ids differ from the old repositories.
- Issue and pull request numbers in commit messages were prefixed with
  the old repository (`#114` became `nexumia-de/mixtura#114`), so they
  do not point at numbers of this repository.
- Tags were renamed with the repository in front (`materia-v0.3.0`).
  They exist in the import but could not be pushed from the session
  that did it; see [open points](#open-points).
- Branches other than `main` were not imported.

After the import, in one change: the root workspace and lockfile, the
tests that asserted the git tag pin of materia now assert that the
package resolves to `packages/model`, Mixtura's engine build finds
TypeScript through Node's resolution instead of a fixed path, and the
per-repository licence files, lockfiles and `.nvmrc` were removed in
favour of the root ones.

## Open points

- The tags `materia-v0.2.0` and `materia-v0.3.0` are not on the remote.
  Nothing uses them, so nobody has to push them.
- Each part's own documents still describe some things as they were in
  its own repository (pinning by tag, the CI of that repository). The
  decision records were left as they were written; where they are
  replaced, [one repository](decisions/one-repository.md) says so.
- Deploy secrets have to be set up in this repository by the owner. The
  ruleset is `.github/rulesets/main.json`: it requires `CI OK` (the CI job
  that waits for every other CI job, which run only for the parts a change
  touches) and the three apps' `Changelog` checks, with no bypass.
