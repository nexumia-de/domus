---
type: Reference
title: Dependencies
description: Every dependency of materia with licence and use, and where its version is pinned; the package has no runtime dependency.
tags: [dependencies, licences]
generated: { by: claude-code/2.1.327, at: 2026-11-18 }
---

# Dependencies

materia is AGPL-3.0-or-later ([LICENSE](../../../LICENSE)). It has **no
runtime dependency**: `dist/materia.mjs` is one file without imports,
and the apps bundle it. Versions are not repeated here, because only the
pinned ones are kept up to date: the root
[`package.json`](../../../package.json) pins the tools exactly for every
part, the lockfile the rest. Licences read from each package's
`package.json` in `node_modules`.

## Development only

| Package             | Licence    | Use                                           |
| ------------------- | ---------- | --------------------------------------------- |
| `esbuild`           | MIT        | Bundles `dist/materia.mjs` (in `prepare`)     |
| `typescript`        | Apache-2.0 | Type checking and declarations (in `prepare`) |
| `vitest`            | MIT        | Tests                                         |
| `eslint`            | MIT        | Lint, the purity rule                         |
| `@eslint/js`        | MIT        | Lint rules                                    |
| `typescript-eslint` | MIT        | Lint for TypeScript                           |
| `globals`           | MIT        | Lint globals for scripts                      |
| `prettier`          | MIT        | Formatting                                    |
| `@types/node`       | MIT        | Types for tests and build scripts             |

`npm ci` at the root installs these packages and runs `prepare`; none of
them ends up in an app.

## GitHub Actions

| Action               | Use                      |
| -------------------- | ------------------------ |
| `actions/checkout`   | Checkout in CI           |
| `actions/setup-node` | Node and npm cache in CI |

Both are pinned to a commit SHA, with the release as comment, in
[`ci.yml`](../../../.github/workflows/ci.yml).

## Data

None. The vectors in `vectors/` were written for Mixtura and for this
package; they are AGPL-3.0-or-later like the code.
