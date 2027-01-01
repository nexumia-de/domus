---
type: Reference
title: Dependencies
description: Every direct dependency of the repository with version and licence - npm packages, deploy tool, GitHub Actions, the toolkit - and where each part says what it uses them for.
tags: [dependencies, licences]
generated: { by: claude-code, at: 2027-01-01 }
---

# Dependencies

The repository is AGPL-3.0-or-later ([LICENSE](../LICENSE)). Versions
are those of 2027-01-01; the manifests and `package-lock.json` are what
counts after a Dependabot update. Licences of npm packages are the
`license` field `package-lock.json` records from each package's own
metadata.

What each part uses them for: [materia](../packages/model/docs/dependencies.md),
[gjs](../packages/gjs/docs/dependencies.md),
[Culina](../apps/culina/docs/dependencies.md),
[Emptio](../apps/emptio/docs/dependencies.md),
[Mixtura](../apps/mixtura/docs/dependencies.md). Data sets, recipes and
their licences are listed there too.

## In the built apps

| Package            | Version | Licence | Where                 |
| ------------------ | ------- | ------- | --------------------- |
| `@noble/ciphers`   | 2.5.0   | MIT     | the native apps       |
| `@noble/hashes`    | 2.5.1   | MIT     | the native apps       |
| `qrcode-generator` | 2.0.4   | MIT     | Household (invite QR) |

Mixtura and Culina also bundle the run-time helpers of the validators
`ajv` generates (`ajv`, `fast-deep-equal`, both MIT); the licence texts
the native apps ship are in `packages/gjs/licenses/`.

The shared packages are parts of this repository under its licence:
`@nexumia-de/materia` 0.3.0, `@nexumia-de/hospes` 0.1.0,
`@nexumia-de/list` 0.1.0, `@nexumia-de/gjs` 0.1.0.

## Development only (`npm ci`)

| Package             | Version | Licence    |
| ------------------- | ------- | ---------- |
| `@eslint/js`        | 10.0.1  | MIT        |
| `@types/node`       | 22.20.8 | MIT        |
| `ajv`               | 8.20.0  | MIT        |
| `esbuild`           | 0.28.2  | MIT        |
| `eslint`            | 10.17.0 | MIT        |
| `fake-indexeddb`    | 6.2.9   | Apache-2.0 |
| `globals`           | 17.15.1 | MIT        |
| `playwright`        | 1.66.1  | Apache-2.0 |
| `prettier`          | 3.10.3  | MIT        |
| `typescript`        | 6.0.3   | Apache-2.0 |
| `typescript-eslint` | 8.77.0  | MIT        |
| `vitest`            | 5.1.2   | MIT        |

Indirect packages are pinned in `package-lock.json`; their recorded
licences are MIT, Apache-2.0, ISC, BSD-2-Clause, BSD-3-Clause,
BlueOak-1.0.0 (`minimatch`, `@isaacs/nonrecursive-glob-match`) and
MPL-2.0 (`lightningcss`). The lockfile marks every one of them as a
development package.

## Deploy, CI and builds

| Dependency                      | Version | Licence                       |
| ------------------------------- | ------- | ----------------------------- |
| `wrangler` (`tools/wrangler`)   | 4.176.0 | MIT OR Apache-2.0 [^wrangler] |
| `actions/checkout`              | v7.0.1  | not verified                  |
| `actions/setup-node`            | v7.2.0  | not verified                  |
| `actions/upload-artifact`       | v7.0.2  | not verified                  |
| `actions/download-artifact`     | v8.0.2  | not verified                  |
| `nexumia-de/phosh-toolkit`      | v0.27.0 | GPL-3.0-or-later              |
| GNOME runtime and SDK (Flatpak) | 51      | not bundled; not verified     |

phosh-toolkit is used in CI only (its release workflow, and `release.py`
and `screenshot.sh` for the screenshots), at the one commit
[`release.yml`](../.github/workflows/release.yml) pins.

[^wrangler]:
    The `license` field of the published package, read from an
    install of 4.176.0; `tools/wrangler` has no lockfile, so what
    wrangler itself depends on is not pinned or listed.
