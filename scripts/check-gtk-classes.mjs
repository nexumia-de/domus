// Fails on GTK style classes that libadwaita deprecated, in the sources of the native
// Linux apps (apps/<app>/packages/linux/src) and of packages/gjs/src: their
// replacements are in DEPRECATED. The toolkit's design rules name them
// (phosh-toolkit docs/design.md); issue 188 found `dim-label` in all three apps.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

/** Deprecated class -> its replacement (libadwaita 1.7). */
export const DEPRECATED = { 'dim-label': 'dimmed' };

/** The deprecated classes a source text names as a string, with their line numbers. */
export function findDeprecated(text) {
  const found = [];
  text.split('\n').forEach((line, index) => {
    for (const name of Object.keys(DEPRECATED)) {
      if (new RegExp(`(['"\`])${name}\\1`).test(line)) found.push({ line: index + 1, name });
    }
  });
  return found;
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(ts|mjs|js)$/.test(name)) yield path;
  }
}

function sourceDirs() {
  const dirs = [join(root, 'packages', 'gjs', 'src')];
  for (const app of readdirSync(join(root, 'apps'))) {
    const dir = join(root, 'apps', app, 'packages', 'linux', 'src');
    try {
      if (statSync(dir).isDirectory()) dirs.push(dir);
    } catch {
      // An app without a native package.
    }
  }
  return dirs;
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  let problems = 0;
  for (const dir of sourceDirs()) {
    for (const path of files(dir)) {
      for (const { line, name } of findDeprecated(readFileSync(path, 'utf8'))) {
        console.log(
          `${relative(root, path)}:${line}: '${name}' is deprecated, use '${DEPRECATED[name]}'`,
        );
        problems += 1;
      }
    }
  }
  if (problems > 0) process.exit(1);
  console.log('ok   no deprecated GTK style classes in the native sources');
}
