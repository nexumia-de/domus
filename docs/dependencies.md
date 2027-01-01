---
type: Reference
title: Dependencies
description: Every direct dependency of the repository with licence and pin - npm packages, deploy tool, GitHub Actions, the toolkit - and where each part says what it uses them for.
tags: [dependencies, licences]
generated: { by: claude-code, at: 2027-01-01 }
---

# Dependencies

The repository is AGPL-3.0-or-later ([LICENSE](../LICENSE)). Versions
are not repeated here, because only the pins are kept up to date
(issue 290): the root [`package.json`](../package.json), the
`package.json` of each part and `package-lock.json` for npm. Licences of
npm packages are the `license` field `package-lock.json` records from
each package's own metadata.

What each part uses them for: [materia](../packages/model/docs/dependencies.md),
[gjs](../packages/gjs/docs/dependencies.md),
[Culina](../apps/culina/docs/dependencies.md),
[Emptio](../apps/emptio/docs/dependencies.md),
[Mixtura](../apps/mixtura/docs/dependencies.md). Data sets, recipes and
their licences are listed there too.

## In the built apps

| Package            | Licence | Where                 | Pinned in                               |
| ------------------ | ------- | --------------------- | --------------------------------------- |
| `@noble/ciphers`   | MIT     | the native apps       | [gjs](../packages/gjs/package.json)     |
| `@noble/hashes`    | MIT     | the native apps       | [gjs](../packages/gjs/package.json)     |
| `qrcode-generator` | MIT     | Household (invite QR) | [Household](../apps/domus/package.json) |

Mixtura and Culina also bundle the run-time helpers of the validators
`ajv` generates (`ajv`, `fast-deep-equal`, both MIT); the licence texts
the native apps ship are in `packages/gjs/licenses/`.

The shared packages `@nexumia-de/materia`, `@nexumia-de/hospes`,
`@nexumia-de/list` and `@nexumia-de/gjs` are parts of this repository
under its licence.

## Development only (`npm ci`)

Pinned in the root [`package.json`](../package.json), `fake-indexeddb` in
the parts that test with it.

| Package             | Licence    |
| ------------------- | ---------- |
| `@eslint/js`        | MIT        |
| `@types/node`       | MIT        |
| `ajv`               | MIT        |
| `esbuild`           | MIT        |
| `eslint`            | MIT        |
| `fake-indexeddb`    | Apache-2.0 |
| `globals`           | MIT        |
| `playwright`        | Apache-2.0 |
| `prettier`          | MIT        |
| `typescript`        | Apache-2.0 |
| `typescript-eslint` | MIT        |
| `vitest`            | MIT        |

Indirect packages are pinned in `package-lock.json`; their recorded
licences are MIT, Apache-2.0, ISC, BSD-2-Clause, BSD-3-Clause,
BlueOak-1.0.0 (`minimatch`, `@isaacs/nonrecursive-glob-match`) and
MPL-2.0 (`lightningcss`). The lockfile marks every one of them as a
development package.

## Deploy, CI and builds

| Dependency                      | Licence                       | Pinned in                                         |
| ------------------------------- | ----------------------------- | ------------------------------------------------- |
| `wrangler`                      | MIT OR Apache-2.0 [^wrangler] | [tools/wrangler](../tools/wrangler/package.json)  |
| `actions/checkout`              | not verified                  | [`ci.yml`](../.github/workflows/ci.yml)           |
| `actions/setup-node`            | not verified                  | [`ci.yml`](../.github/workflows/ci.yml)           |
| `actions/upload-artifact`       | not verified                  | [the composite actions](../.github/actions)       |
| `actions/download-artifact`     | not verified                  | [the composite actions](../.github/actions)       |
| `nexumia-de/phosh-toolkit`      | GPL-3.0-or-later              | [`release.yml`](../.github/workflows/release.yml) |
| GNOME runtime and SDK (Flatpak) | not bundled; not verified     | the apps' Flatpak manifests                       |

phosh-toolkit is used in CI only: its release workflow, and `release.py`
and `screenshot.sh` for the screenshots, at the one commit `release.yml`
pins.

Dependabot skips releases younger than three days by default. Third-party
actions keep that wait; [`dependabot.yml`](../.github/dependabot.yml)
excludes phosh-toolkit from it, because the toolkit is our own and is
tagged more often than that (issue 345;
[why](https://github.com/nexumia-de/phosh-toolkit/blob/main/docs/dependency-updates.md#dependabots-waiting-time)).
Not verified: a Dependabot run with this exception.

[^wrangler]:
    The `license` field of the published package, read from an
    install; `tools/wrangler` has no lockfile, so what wrangler itself
    depends on is not pinned or listed.
