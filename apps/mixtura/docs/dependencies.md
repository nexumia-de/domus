---
type: Reference
title: Dependencies
description: Every dependency of Mixtura with licence and use, and where its version is pinned - the shared packages materia and hospes of the repository, development tools, what ships in the app, GitHub Actions and data; the QR encoder and the Docker images of the WebDAV test tools were removed on 2026-11-20.
tags: [dependencies, licences]
generated: { by: claude-code/2.1.326, at: 2026-11-17 }
---

# Dependencies

Versions are not repeated here, because only the pinned ones are kept up
to date: the root [`package.json`](../../../package.json) pins the tools
exactly for every part,
[`packages/app/package.json`](../packages/app/package.json) and
[`packages/engine/package.json`](../packages/engine/package.json) what
only Mixtura needs,
[`packages/gjs/package.json`](../../../packages/gjs/package.json) the
crypto libraries of the native app, the lockfile the rest. Licences read
from each package's `package.json` in `node_modules`. Mixtura itself is
AGPL-3.0-or-later ([LICENSE](../../../LICENSE)). Nothing third-party is
bundled into the engine, and the app ships no packages of its own except
the two small run-time helpers that Ajv's generated validators import
(see below). All third-party dependencies are development only and MIT
or Apache-2.0, compatible with it.

## Shared code

| Package               | Licence           | Use                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@nexumia-de/materia` | AGPL-3.0-or-later | The general model shared with Culina (ingredient tree, templates, specs, shelf life, the pure rules of sync); `packages/model` of this repository, a dependency of `@mixtura/engine`, bundled into `dist/engine.mjs`; no dependency of its own                                                                                                                                                                                                   |
| `@nexumia-de/hospes`  | AGPL-3.0-or-later | The host code the apps share; `packages/host` of this repository, a dependency of `@mixtura/app`, bundled into `main.js`. Mixtura uses: the store of spaces and their collections (`createIdbStore`, `localChange`), the space on this device only (`ensureSpace`, `isDeviceOnly`), the cycle (`syncCollection`, `deriveSpace`), the loop (`createSyncLoop`), the adapter of a storage (`adapterFor`), and the base64 helpers for the share link |

Both are workspaces of the repository with the same licence and owner as
Mixtura; the version in `package.json` names the workspace, there is no tag
to wait for ([decision](decisions/shared-model.md),
[one repository](../../../docs/decisions/one-repository.md)). Until
2026-11-19 materia was a git dependency built by its `prepare` script.
hospes depends on materia only. Until 2026-11-20 Mixtura used the cipher
and the WebDAV adapter of hospes directly in a sync of its own; now it
uses spaces, the cycle and the loop, and no cipher or adapter by name.

## Development only

| Package             | Licence    | Use                                                                                                                                           |
| ------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `esbuild`           | MIT        | Bundling engine and app                                                                                                                       |
| `typescript`        | Apache-2.0 | Type checking                                                                                                                                 |
| `vitest`            | MIT        | Tests                                                                                                                                         |
| `eslint`            | MIT        | Lint                                                                                                                                          |
| `@eslint/js`        | MIT        | Lint rules                                                                                                                                    |
| `typescript-eslint` | MIT        | Lint for TypeScript                                                                                                                           |
| `globals`           | MIT        | Lint globals for scripts                                                                                                                      |
| `prettier`          | MIT        | Formatting                                                                                                                                    |
| `@types/node`       | MIT        | Types for tests and build scripts                                                                                                             |
| `ajv`               | MIT        | Compiles the schemas to validators at build time (app `compile-schemas.mjs`); validates the examples in tests and the seed converter's output |
| `fake-indexeddb`    | Apache-2.0 | In-memory IndexedDB for the store tests (app, tests only, no dependencies)                                                                    |
| `playwright`        | Apache-2.0 | End-to-end walk of the built app, icon rendering                                                                                              |

`ajv` (engine, tests only, not shipped) brings `fast-deep-equal` (MIT),
`fast-uri` (BSD-3-Clause), `json-schema-traverse` (MIT) and
`require-from-string` (MIT); all read from their `package.json` and
licence files in `node_modules` and compatible with AGPL-3.0-or-later.

## Deploy time only

Not in `package.json` and not installed in the workspace: the deploy job
runs it with `npx` at the version in
[`tools/wrangler/package.json`](../../../tools/wrangler/package.json)
(the one place it is pinned; Dependabot updates it).

| Package    | Licence           | Use                                                                                                                                             |
| ---------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `wrangler` | MIT OR Apache-2.0 | Deploys `packages/app/dist` to Cloudflare Workers static assets (`wrangler.jsonc`, [deployment](deployment.md)); nothing of it ships in the app |

Licence read from `package.json` of the published 4.158.0 package, read
again for 4.171.0 on 2026-12-07, 4.176.0 on 2026-12-22 and 4.177.0 on 2027-01-01
(`"license": "MIT OR Apache-2.0"`); the package has no licence file, the texts
are `LICENSE-MIT` and `LICENSE-APACHE` in the root of `cloudflare/workers-sdk`
(read on `main`). It is a tool that runs in CI and ships no code into the
app, so it does not touch the app's AGPL-3.0-or-later licence. Its own
dependencies (`workerd`, `miniflare`, `esbuild` and others) were not listed.

## Shipped in the app

| Package                           | Licence | Use                                                                                                                                                                                                            |
| --------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ajv` (generated validators only) | MIT     | The validators that check every store write ([store](store.md)) are generated at build time; the bundle holds them plus Ajv's `equal` and `ucs2length` helpers (with `fast-deep-equal`, MIT), not the compiler |

## Shipped in the native app

The native Linux app ([native Linux app](native-linux.md)) bundles what the web app does (the validators with Ajv's two helpers, the drinks and ingredients of the seed) and, besides, from the shared package [gjs](../../../packages/gjs/docs/dependencies.md):

| Package          | Licence | Use                                      |
| ---------------- | ------- | ---------------------------------------- |
| `@noble/ciphers` | MIT     | AES-256-GCM, where GJS has no Web Crypto |
| `@noble/hashes`  | MIT     | HKDF-SHA-256 for the same                |

The licence texts of the two libraries (in `packages/gjs/licenses/`), of Ajv and fast-deep-equal (MIT; `packages/linux/data/licenses/`) and of Bar Assistant's data (MIT, from `packages/engine/data/seed/LICENSE-bar-assistant.txt`) are installed by the Flatpak manifest under `/app/share/licenses/de.nexumia.Mixtura/<module>/`; the build job fails without them. The app runs on GJS, GTK 4, libadwaita and libsoup 3 of the GNOME runtime (LGPL), which it uses and does not ship.

The QR encoder `qrcode-generator` (2.0.4, MIT) drew the QR code of an invite
link. It was removed on 2026-11-20 with Mixtura's own sync; invites are the
Household app's.

The compiler, `fast-uri`, `json-schema-traverse` and `require-from-string`
are development only. The JSON Schemas name URLs as identifiers; they are
never requested. `main.js` went from 404,545 bytes (127,947 gzip) with
the run-time compiler to 356,585 (96,032 gzip) with generated validators;
hand-written validators were rejected (they would drift from the
schemas).

## Removed: test and user server

Until 2026-11-20 the Docker images `httpd` 2.4.71, `nginx` 1.30.6 and
`caddy` 2.11.9 were pinned for `tools/webdav-server` and
`tools/webdav-front` (a WebDAV server for the integration test and for
users, and two reverse proxies that add CORS). Both folders, their
Dependabot entries and the CI job were removed with Mixtura's own sync
([stock in spaces](decisions/stock-in-spaces.md#what-is-lost)); they are in
the history. What was measured with them is in the
[spike](webdav-spike.md) and in the
[WebDAV adapter](../../../packages/host/docs/webdav.md) of the host
package.

## GitHub Actions

| Action                      | Use                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------- |
| `actions/checkout`          | Checkout in every job, the deploy jobs too                                            |
| `actions/setup-node`        | Node and npm cache in CI, the deploy jobs too                                         |
| `actions/upload-artifact`   | Hands the native bundle to the Flatpak job and the Flatpak bundles to the release job |
| `actions/download-artifact` | The native app's Flatpak and release jobs take those bundles                          |

All are pinned to a commit SHA, with the release as comment, in
[`ci.yml`](../../../.github/workflows/ci.yml) and the composite actions
of `.github/actions/`. No action deploys: the job `site-deploy` runs
wrangler with `npx` ([the deploy job](deployment.md#the-deploy-job)).

## Data

| Data                         | Source                                                                        | Licence | Use                                                                                                                                                                                                                                                         |
| ---------------------------- | ----------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seed recipes and ingredients | Bar Assistant public data, commit `5a504d4`, Copyright (c) 2026 Bar Assistant | MIT     | `packages/engine/data/seed/` made by `scripts/seed/`; names, tags, ingredients, amounts, units, method and glass only; images and texts not used; licence text shipped as `LICENSE-bar-assistant.txt`; attribution in [seed data](seed-data.md#attribution) |

## Data

- Bar Assistant public data (MIT), converted into `packages/engine/data/seed/`; attribution in [seed data](seed-data.md#attribution).
- Mixtura's own data (`packages/engine/data/mixtura/`, `data/template-variants/`, `data/alcohol-thresholds.json`): written for this project from [non-alcoholic](non-alcoholic.md), AGPL-3.0-or-later, no third-party data and no dependency; its notice is appended to the About text of the seed. No data from TheCocktailDB or FlavorDB.
