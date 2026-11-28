# materia

`@nexumia-de/materia`, the general model the apps share: the ingredient
tree, templates with role slots, versioned specs, stock and shelf life,
and the pure rules of sync. Knowledge of this part:
[docs/index.md](docs/index.md); the [root rules](../../AGENTS.md) apply.

## Rules

- **Nothing of one domain.** No units, no drink rules (ABV, dilution),
  no kitchen rules (yields, baker's percentages); what a domain brings
  comes in as a parameter. Examples in vectors may name drinks or food;
  rules may not.
- **Pure, no logging**; time comes in as input. The lint rule,
  `test/purity.test.ts` and the check of the built bundle keep it so.
- **No runtime dependency.** `prepare` builds `dist/` on install; the
  apps bundle it.
- Test vectors are in `vectors/`, run through `src/index.ts` only.

## Before committing

`npm run check` from the root: every app uses this package.
