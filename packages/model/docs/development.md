---
type: Guide
title: Development
description: Setup, commands, layout, the purity rule and its three guards, vectors, how the apps use the package from this repository, changing it, and CI.
tags: [development, tooling, ci]
generated: { by: claude-code/2.1.327, at: 2026-11-18 }
---

# Development

## Setup

Node 22 (`.nvmrc`). The rules import phosh-toolkit's core rules by a
relative path, so check out
[phosh-toolkit](https://github.com/nexumia-de/phosh-toolkit) beside
this repository.

```sh
npm ci
```

```sh
npm run check
```

`npm run check` is format, lint, typecheck, tests and build; run it
before every commit. One test file: `npx vitest run test/<file>`.

## Layout

| Path                         | What                                                                 |
| ---------------------------- | -------------------------------------------------------------------- |
| `src/index.ts`               | The public entry, an explicit list ([modules](modules.md))           |
| `src/<folder>/`              | One folder per module                                                |
| `test/`                      | Vitest; tests import the package only from `../src/index`            |
| `vectors/`                   | Test vectors as JSON, one case per file, with a schema per folder    |
| `build.mjs`                  | Bundle, declarations and the bundle check; runs as `prepare`         |
| `check-dist.mjs`             | What the built bundle must not contain                               |
| `scripts/consumer-check.mjs` | Packs the checkout, installs it into an empty project and imports it |

## Purity

The package has no clock, no randomness, no host API and no logging.
Three guards:

1. ESLint rules on `src/**/*.ts` (`eslint.config.js`).
2. `test/purity.test.ts` lints fixtures that must fail, so the rules
   cannot be removed silently.
3. `build.mjs` fails when `dist/materia.mjs` contains an import, the use
   of a DOM or browser global (`window.`, `document.`, `fetch(`, ...), a
   Node-only name, `Date`, `performance`, `crypto` or `Math.random`
   (`check-dist.mjs`, tested by `test/check-dist.test.ts`). The same word
   as a property or inside a string passes (`result.document`). Strings
   and comments are not stripped, so a false positive means rewording the
   source.

## Adding a rule

Write the vector first (`vectors/<folder>/<case>.json`), then the code,
and run the vector through the public entry. A new export goes into
`src/index.ts` and the pinned list in `test/public-api.test.ts`, and
gets an entry in the log (`log.d/`).

## How the apps use it

From this repository, without a registry or a git tag
([decision](../../../docs/decisions/one-repository.md)). A part that
needs the model names its exact version:

```json
"@nexumia-de/materia": "0.3.0"
```

`npm ci` at the root links `node_modules/@nexumia-de/materia` to
`packages/model` and runs `prepare` (`node build.mjs`), which builds
`dist/`; `dist/` is never committed. A test in the engines of Mixtura
and Culina fails when the package does not resolve to this folder.

## Changing it

There are no releases and no tags: a change is in every app with the
commit that makes it. A change of the public entry that breaks an app is
fixed in that app in the same commit; `scripts/check.sh` at the root
shows it.

`version` in `package.json` therefore does not have to be raised. If it
is, change it in every `package.json` that names the package and in the
lockfile in the same commit: with another version npm looks for the
package in the registry, and `npm ci` fails with a 404.

## CI

`.github/workflows/ci.yml` at the root, when a pull request touches this
folder or a file that belongs to no part, and on every push to `main`:

| Job                  | What                                                                                                                               |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `model-check`        | `scripts/check.sh model`                                                                                                           |
| `model-pack-install` | `scripts/check.sh model pack` (`scripts/consumer-check.mjs`): pack with `prepare`, install into an empty project, import the entry |

The checks of every part that uses the model run too. The ruleset
requires them through the job `CI OK`
([root development](../../../docs/development.md#open-points)).
Dependabot covers the whole workspace from the root.
