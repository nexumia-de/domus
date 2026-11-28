# hospes

`@nexumia-de/hospes`, the host code the apps share: spaces with their
sync cycle and the local database, the storage adapters (GitHub, WebDAV)
on `fetch`, and the frame ([frame](docs/frame.md)). Knowledge of this
part: [docs/index.md](docs/index.md); the [root rules](../../AGENTS.md)
apply.

## Rules

- **Host code two apps need**: what touches the browser (`fetch`, Web
  Crypto, IndexedDB, the online flag). Nothing of one app's domain,
  store, state or screens.
- **Every external effect is an injectable option** (`fetch`, `online`,
  `delay`, timers), so a test runs without a network and without
  waiting; no global is read where an option could carry it.
- **One database `domus`, shared by all apps**, for spaces and the
  shared collections; an app keeps what only it knows in its own
  database. A change of layout needs a new database version and a line
  in the log.
- **The package never chooses an address**; the caller gives it. No
  logging.
- **No runtime dependency** but materia. No build step: `src/index.ts`
  is the entry; also `./frame`, `./service-worker` and `./testing/*`
  (browser checks only, never bundled).
- Fixed vectors pin what is derived from a space's secret.
