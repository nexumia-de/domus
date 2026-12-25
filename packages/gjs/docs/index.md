---
type: Index
title: gjs knowledge bundle
description: Entry to the knowledge of gjs, the package the native Linux apps share - the pieces GJS lacks, joining a space by link, the build and the check tooling.
tags: [index]
generated: { by: claude-code, at: 2026-11-21 }
---

# gjs

The code and tooling shared by the native Linux apps, as one workspace
package used from this repository. Rules for agents:
[AGENTS.md](../AGENTS.md).

# Reference

- [Platform pieces](platform.md) - What GJS lacks and how each piece is filled (Web Crypto subset, random bytes, `fetch`, files, `structuredClone`), joining a space by link, the preferences file, the style, the file list of the package, which GJS drops callbacks during a garbage collection, and what each check proves.
- [Tooling](tooling.md) - The shared build, the smoke check in real GJS, the recorded-data runner and the Broadway session that the apps' screen checks use; what an app passes in.
- [Dependencies](dependencies.md) - The two runtime libraries with their licences, the development tools, and where the versions are pinned.

# History

- [Log](log.md) - What changed and when. Entries since 2026-12-23 are files in `log.d/`.
