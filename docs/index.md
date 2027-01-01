---
okf_version: '0.2'
---

# Domus knowledge bundle

[Open Knowledge Format](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md)
(OKF v0.2) bundle for what concerns the whole repository. Each part has
its own bundle. Change history is in [log.md](log.md); entries since
2026-12-23 are files in `log.d/`.

# Plan

- [Roadmap](roadmap.md) - The goals for the whole repository in order: one address, host package, spaces, GitHub storage, Domus screens (first version built), the apps on spaces (Mixtura done), sync server, further storages; what each needs from the owner.

# Decisions

- [One repository](decisions/one-repository.md) - Why the apps and the shared model are in one repository, what replaces version tags, what keeps the parts apart, what was not decided.
- [Native Linux apps in GJS](decisions/native-linux-gjs.md) - Native apps for Phosh as libadwaita screens in GJS that reuse the engines and sync, Emptio, Mixtura and Culina built, inside this repository, released into the shared Flatpak repository; the alternatives, the agent's choices, what is open.
- [One shared app shell](decisions/shared-shell.md) - Header, navigation, settings, sync display, toasts and banners live once in the host package (web) and in packages/gjs (native); why the apps had their own; the plan to move them over.
- [One address, spaces, storages](decisions/one-origin-spaces-storages.md) - All apps on domus.nexumia.de and separately installable; sync on spaces with one secret and one invite; GitHub first, then the household's sync server, WebDAV and S3; invites that may carry access; the agent's choices for each.
- [Triage of every open issue, 2026-11-22](decisions/issue-triage-2026-11-22.md) - By an agent on the owner's instruction that no issue stays open: the rules used and, for each of the 64 issues of this repository and the three old ones, what was decided and why.

# Reference

- [Design](design.md) - What the four apps share in look and use: principle, tokens and the four accents, type, layout, frame, controls, copy, icons; where they still differ (issue 48), the questions for the owner, the checklist for a screen.
- [What only the owner can do](owner-checks.md) - The checks that need a device, the owner's accounts, a book or a legal check, collected from the closed issues; none was run by an agent.
- [Deployment](deployment.md) - The one address domus.nexumia.de: layout of the site, headers per folder, the browser check that the apps stay apart, the deploy job, the owner's steps.
- [Report a problem from the apps](feedback.md) - The in-app Report a Problem dialog of every app: the shared code in hospes and gjs, the issue forms and their field ids, where the token is kept (keyring on Linux, localStorage in the browser), what is sent and what is checked.
- [Reviews](reviews.md) - The record of changes several agents made together: who did which part, who checked what, what the checks found, the counts, what nobody verified; first entry goal 6.
- [Move to nexumia-de/domus](move-to-nexumia-de.md) - Asked by the owner on 2026-11-22, begun on 2026-11-23 by copying: the branches are moved and the addresses in this repository name the new place; tags, releases, open issues, secrets and the other repositories are still to do. The two ways, the mapping of every address, the owner's steps.
- [Dependencies](dependencies.md) - Every direct dependency with licence and where it is pinned: npm, the deploy tool, GitHub Actions, the toolkit.
- [Development](development.md) - The layout, the one workspace, the one check command (`scripts/check.sh`) and what it does not cover, how the histories were imported, what still points at the old repositories.

# Parts

- [materia](../packages/model/docs/index.md) - The general model.
- [hospes](../packages/host/docs/index.md) - The host code the apps share: sync cipher, WebDAV adapter.
- [The list package](../packages/list/docs/index.md) - The household's shopping list as Emptio, Culina and Mixtura write it: the entry, rules 4 and 5, the orderings when two apps write it; pure, name provisional.
- [gjs](../packages/gjs/docs/index.md) - What the native Linux apps share: the pieces GJS lacks, joining by link, the build and check tooling.
- [Mixtura](../apps/mixtura/docs/index.md) - Drinks.
- [Culina](../apps/culina/docs/index.md) - Cooking.
- [Emptio](../apps/emptio/docs/index.md) - Shopping list.
- [Household](../apps/domus/docs/index.md) - The app at the root of the address: spaces, storages, invites, join.
