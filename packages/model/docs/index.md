---
type: Index
title: materia knowledge bundle
description: Entry to the knowledge of materia, the general model shared by Mixtura and Culina.
tags: [index]
generated: { by: claude-code/2.1.327, at: 2026-11-18 }
---

# materia

The general model shared by Mixtura and Culina, as one npm package used
from this repository. Rules for agents: [AGENTS.md](../AGENTS.md).
Shared knowledge of all nexumia-de repositories is in phosh-toolkit's
`docs/`.

# Reference

- [Modules](modules.md) - What the package holds, its public entry, what a domain passes in, and what stays in the apps.
- [Dependencies](dependencies.md) - Every dependency with licence and use, and where its version is pinned; none at run time.

- [Sync](sync.md) - The pure parts of sync: record merge rules, the storage adapter port, and for spaces the never-backwards stamp, pruning, the collection document and the plan of one cycle, the sealed file and the invite, with its limits.

# Development

- [Development](development.md) - Setup, commands, layout, the purity rule and its three guards, vectors, how the apps use the package, changing it, CI.

# History

- [Log](log.md) - What changed and when. Entries since 2026-12-23 are files in `log.d/`.
