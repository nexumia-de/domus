# Household (Domus)

The app at the root of `domus.nexumia.de` where sync is set up once for
all apps: create a space, connect a storage, invite, join by link or QR
code. Knowledge of this part: [docs/index.md](docs/index.md); the
[root rules](../../AGENTS.md) apply.

## Rules

- **Only the shared packages** (`@nexumia-de/hospes`,
  `@nexumia-de/materia`). What a screen needs and they lack is added
  there, small and tested.
- **No manifest and no service worker yet**: a page at `/` would have a
  scope over the apps' folders, not tested on the owner's devices
  ([deployment](../../docs/deployment.md)). `test/build.test.ts` and
  `npm run e2e:site` keep it so.
- **The GitHub API address is a constant of the build** (`src/env.ts`,
  `build.mjs`), never a parameter, setting or part of an invite, so a
  token cannot be sent to another host.
- **A token is a secret**: a password field, then a variable until the
  space is stored; never in an address, `localStorage`, a log or page
  text. No `console` (lint).
- **An invite carries the storage access only when the box is ticked**,
  and the screen says what that gives. The secret is always in it.
- **Every failure has a sentence in both languages** (`Failure` in
  `src/logic/failures.ts`, checked against both string files); never a
  raw code alone.
- **Logic apart from screens**: flows, wording, the state of a cycle and
  the invite are in `src/logic/`, tested without a browser.
- Phone first: 320 to 360 px. `npm run e2e:site` when the root files or
  the site build changed.
