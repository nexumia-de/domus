---
type: Reference
title: Dependencies
description: Every dependency of Emptio with licence and use, and where its version is pinned; at run time two MIT crypto libraries in the native app only.
tags: [dependencies, licences]
generated: { by: claude-code/2.1.327, at: 2026-11-18 }
---

# Dependencies

Versions are not repeated here, because only the pinned ones are kept up
to date: the root [`package.json`](../../../package.json) pins the tools
exactly for every part,
[`packages/gjs/package.json`](../../../packages/gjs/package.json) the
runtime libraries, the lockfile the rest. Licences read from each
package's `package.json` in `node_modules`. Emptio itself is
AGPL-3.0-or-later ([LICENSE](../../../LICENSE)); all dependencies are
MIT or Apache-2.0, compatible with it.

## Runtime

| Package          | Licence | Use                                                                                               |
| ---------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `@noble/ciphers` | MIT     | AES-256-GCM for the native app, where GJS has no Web Crypto ([native Linux app](native-linux.md)) |
| `@noble/hashes`  | MIT     | HKDF-SHA-256 for the same                                                                         |

Both are bundled into the native app only; they are a dependency of the
shared package `packages/gjs` now
([dependencies](../../../packages/gjs/docs/dependencies.md)), whose
`licenses/` holds their texts, installed by the Flatpak manifest. The web app has no runtime dependency outside this repository
(hospes and materia). The native app runs on GJS, GTK 4, libadwaita and
libsoup 3 of the GNOME runtime (LGPL), which it uses and does not ship.

## Development only

| Package             | Licence    | Use                       |
| ------------------- | ---------- | ------------------------- |
| `typescript`        | Apache-2.0 | Type checking             |
| `vitest`            | MIT        | Tests                     |
| `eslint`            | MIT        | Lint, and the purity test |
| `@eslint/js`        | MIT        | Lint rules                |
| `typescript-eslint` | MIT        | Lint for TypeScript       |
| `globals`           | MIT        | Lint globals for scripts  |
| `prettier`          | MIT        | Formatting                |
| `@types/node`       | MIT        | Types for Node in tests   |

`npm ci` reports 13 advisories (7 moderate, 6 high) in the development
tree on 2026-11-18; none of these packages ships in the app. They are
left to the weekly update pull requests.
