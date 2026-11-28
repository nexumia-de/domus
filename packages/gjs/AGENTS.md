# gjs

`@nexumia-de/gjs`, what the native Linux apps (GTK 4 and libadwaita on
GJS) share: the pieces GJS lacks, joining a space by link, the texts, the
build and the check tooling
([decision](../../docs/decisions/native-linux-gjs.md)). Knowledge of this
part: [docs/index.md](docs/index.md); the [root rules](../../AGENTS.md)
apply. A library: the GTK rules apply to the apps that use it.

## Rules

- **Only what two native apps need**; no app name is written here.
  What an app needs to differ is a parameter (app id, data folder
  variable, the smoke check's collection).
- **Behind the interface the host package takes** (`crypto`, `fetch`,
  `Files`), nothing more. No Web Crypto beyond the subset the host calls:
  `subtle.ts` throws for anything else, and a new call gets a test
  against Node's Web Crypto.
- **`gi://` files run in GJS only.** Tests import the pure files by path;
  what needs GJS is proved by `src/smoke.ts` through `tooling/smoke.mjs`.
- **Dependencies pinned exactly**, licences read from the files, listed
  in [dependencies](docs/dependencies.md); the crypto libraries' licence
  texts live once in `licenses/`.

## Before committing

`npm run check:gjs`, then `npm run smoke -w @<app>/linux` and
`npm run check:<app>` for `emptio`, `mixtura` and `culina` (GJS needed
for the smoke checks).
