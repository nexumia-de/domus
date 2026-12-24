# materia

The general model behind [Mixtura](../../apps/mixtura)
(a workbench for mixed drinks) and
[Culina](../../apps/culina) (a cook's notebook):
ingredients in a tree with roles and substitutes, templates with role
slots and ratio matching, versioned specs with diffs and families, what
your stock allows, and shelf life. Pure TypeScript functions, no runtime
dependency, no domain rules.

## Use

The package is not on a registry and has no version tags. The parts of
this repository name its version and get it from the npm workspace; its
`prepare` script builds it on `npm ci`
([how](docs/development.md#how-the-apps-use-it)):

```json
{
  "dependencies": {
    "@nexumia-de/materia": "0.3.0"
  }
}
```

```ts
import { buildTree, makeableSpecs } from '@nexumia-de/materia';
```

What is in it: [docs/modules.md](docs/modules.md). How to work on it:
[docs/development.md](docs/development.md).

## Licence

AGPL-3.0-or-later, see [LICENSE](../../LICENSE).
