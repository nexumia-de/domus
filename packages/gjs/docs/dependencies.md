---
type: Reference
title: Dependencies
description: Every dependency of gjs with licence and use, and where its version is pinned; two MIT crypto libraries at run time, bundled into each native app.
tags: [dependencies, licences]
generated: { by: claude-code, at: 2026-11-21 }
---

# Dependencies

Versions are not repeated here, because only the pinned ones are kept up
to date: [`package.json`](../package.json) pins the runtime libraries
exactly, the root [`package.json`](../../../package.json) the tools, the
lockfile the rest. Licences read from each package's `package.json` and
`LICENSE` in `node_modules`. The package is AGPL-3.0-or-later
([LICENSE](../../../LICENSE)); all dependencies are MIT or Apache-2.0,
compatible with it.

## Runtime

| Package          | Licence | Use                                                    |
| ---------------- | ------- | ------------------------------------------------------ |
| `@noble/ciphers` | MIT     | AES-256-GCM, where GJS has no Web Crypto (`subtle.ts`) |
| `@noble/hashes`  | MIT     | HKDF-SHA-256 for the same                              |

Both are bundled into each native app; their licence texts are in
`licenses/` and each app's Flatpak manifest installs them under
`/app/share/licenses/<app id>/noble-ciphers` and `noble-hashes`. The
licence texts of Ajv and fast-deep-equal (the helpers of the generated
validators that Mixtura's and Culina's native apps bundle) are kept there
too. The
package also uses the repository's [hospes](../../host) and
[materia](../../model). The native apps run on GJS, GTK 4, libadwaita
and libsoup 3 of the GNOME runtime (LGPL), which they use and do not
ship.

## Development only

From the root, the same as in the other parts: `typescript`, `vitest`,
`eslint`, `@eslint/js`, `typescript-eslint`, `globals`, `prettier`,
`@types/node`, `esbuild` (MIT, the bundler) and `playwright`
(Apache-2.0, the screen checks).
