// Keeps the parts of this repository apart (docs/decisions/one-repository.md):
// an app imports nothing of another app, and a shared package imports nothing
// of an app; a pure part (materia, the list package, an app's engine) imports no
// host package either. Reads every import and export specifier of the source
// files.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const skip = new Set(['node_modules', 'dist', 'coverage', '.git']);
const sourceFile = /\.(ts|mts|js|mjs)$/;
const specifier = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)(['"])([^'"\n]+)\1/g;

/** The part a path belongs to: `apps/<name>` or `packages/<name>`, else null. */
export function partOf(path) {
  const [kind, name] = relative(root, path).split(sep);
  return (kind === 'apps' || kind === 'packages') && name ? `${kind}/${name}` : null;
}

/** Package scopes that belong to one app, taken from the folder names. */
function appScopes() {
  return readdirSync(join(root, 'apps')).map((name) => ({ part: `apps/${name}`, scope: name }));
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (sourceFile.test(name)) yield path;
  }
}

const PURE_PACKAGES = new Set(['packages/model', 'packages/list']);
const HOST_PACKAGES = ['@nexumia-de/hospes', '@nexumia-de/gjs'];

/**
 * The pure part a path belongs to: a pure shared package or an app's engine
 * (`apps/<name>/packages/engine`), else null. Its `src/` uses no host API, so
 * no host package either.
 */
export function purePartOf(path) {
  const part = partOf(path);
  if (PURE_PACKAGES.has(part)) return part;
  const [kind, , packages, name] = relative(root, path).split(sep);
  return kind === 'apps' && packages === 'packages' && name === 'engine'
    ? `${part}/packages/engine`
    : null;
}

/** Why `spec`, imported by `file`, crosses a boundary; null if it does not. */
export function problem(file, spec, scopes) {
  const part = partOf(file);
  const pure = purePartOf(file);
  // Only the source of a pure part is pure: its tests may use the host.
  const pureSource = pure !== null && relative(join(root, pure), file).startsWith(`src${sep}`);
  if (spec.startsWith('.')) {
    const target = resolve(dirname(file), spec);
    if (partOf(target) !== part) return `leaves ${part} by a relative path`;
    if (pureSource && purePartOf(target) !== pure) {
      return `is pure and leaves ${pure} by a relative path`;
    }
    return null;
  }
  if (pureSource && HOST_PACKAGES.some((h) => spec === h || spec.startsWith(`${h}/`))) {
    return `is pure and imports the host package ${spec}`;
  }
  for (const { part: app, scope } of scopes) {
    const named = spec === scope || spec.startsWith(`@${scope}/`) || spec.startsWith(`${scope}/`);
    if (!named) continue;
    if (app !== part) return `imports ${app}`;
    // The app's other packages use the host packages, so they are no way round.
    const itself = spec === `@${scope}/engine` || spec.startsWith(`@${scope}/engine/`);
    if (pureSource && !itself) return `is pure and imports ${spec} of its own app`;
  }
  return null;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const scopes = appScopes();
  const found = [];
  for (const top of ['apps', 'packages']) {
    for (const file of files(join(root, top))) {
      if (!partOf(file)) continue;
      for (const match of readFileSync(file, 'utf8').matchAll(specifier)) {
        const why = problem(file, match[2], scopes);
        if (why) found.push(`${relative(root, file)}: '${match[2]}' ${why}`);
      }
    }
  }
  if (found.length > 0) {
    console.error(found.join('\n'));
    console.error(`\n${found.length} import(s) cross a boundary.`);
    process.exit(1);
  }
  console.log(
    'boundaries: no app imports another app, no shared package imports an app, no pure part imports a host package',
  );
}
