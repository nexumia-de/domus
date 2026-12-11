// One word for one thing across the apps (docs/design.md#words): reads the
// glossary table there and fails when a string file still uses a spelling the
// table lists under "Not in English" or "Not in German". Only string literals
// are read, not keys or comments; German is a file under `de/`, a file named
// `*-de.ts`, or a top-level `const` whose name ends in `De`.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const glossaryFile = join(root, 'docs', 'design.md');
const skip = new Set(['node_modules', 'dist', 'coverage', 'test', 'e2e', '.git']);
const stringFile = /(strings|texts|i18n)[^/]*\.ts$/;

/** The phrases not to use, per language, from the table under the heading `# Words`. */
export function readGlossary(markdown) {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line) => line.trim() === '# Words');
  if (start < 0) throw new Error('docs/design.md has no heading "# Words"');
  const rows = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('#')) break;
    if (line.startsWith('|')) rows.push(line.split('|').slice(1, -1));
    else if (rows.length > 0) break;
  }
  const header = rows[0].map((cell) => cell.trim());
  const col = (name) => {
    const at = header.indexOf(name);
    if (at < 0) throw new Error(`the glossary table has no column "${name}"`);
    return at;
  };
  const [en, de, notEn, notDe] = ['English', 'German', 'Not in English', 'Not in German'].map(col);
  const quoted = (cell) => [...cell.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const banned = { en: [], de: [] };
  for (const row of rows.slice(2)) {
    for (const phrase of quoted(row[notEn])) banned.en.push({ phrase, use: row[en].trim() });
    for (const phrase of quoted(row[notDe])) banned.de.push({ phrase, use: row[de].trim() });
  }
  return banned;
}

/** A phrase as a whole-word, case-insensitive pattern; a space in it matches any white space. */
function pattern(phrase) {
  const body = phrase
    .split(/\s+/)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'iu');
}

/** The language of every line of a string file: 'de' or 'en'. */
export function languages(path, text) {
  const lines = text.split('\n');
  if (path.split(/[\\/]/).includes('de') || /-de\.ts$/.test(path)) return lines.map(() => 'de');
  let lang = 'en';
  return lines.map((line) => {
    const declared = /^(?:export\s+)?(?:const|let)\s+(\w+)/.exec(line);
    if (declared) lang = declared[1].endsWith('De') ? 'de' : 'en';
    else if (/^(?:export\s+)?(?:function|interface|type|class)\b/.test(line)) lang = 'en';
    return lang;
  });
}

/**
 * Every string literal of `code`: where it starts and ends and its words. The `${…}` parts of a
 * template literal are read as code, so the strings in them (a ternary's plural, a nested
 * template) are literals of their own; comments are skipped.
 */
export function literals(code) {
  const found = [];
  const quoted = (i) => {
    const quote = code[i];
    let j = i + 1;
    while (j < code.length && code[j] !== quote && code[j] !== '\n') j += code[j] === '\\' ? 2 : 1;
    found.push({ start: i, end: j + 1, words: code.slice(i + 1, j) });
    return j + 1;
  };
  const template = (i) => {
    let j = i + 1;
    let words = '';
    while (j < code.length && code[j] !== '`') {
      if (code[j] === '\\') {
        words += code.slice(j, j + 2);
        j += 2;
      } else if (code.startsWith('${', j)) {
        words += ' ';
        j = scan(j + 2, true);
      } else {
        words += code[j];
        j += 1;
      }
    }
    found.push({ start: i, end: j + 1, words });
    return j + 1;
  };
  // Reads code from `i`; inside `${…}` it returns after the `}` that closes it.
  const scan = (i, inside) => {
    let depth = 0;
    while (i < code.length) {
      const c = code[i];
      if (code.startsWith('//', i)) {
        const end = code.indexOf('\n', i);
        i = end < 0 ? code.length : end;
      } else if (code.startsWith('/*', i)) {
        const end = code.indexOf('*/', i + 2);
        i = end < 0 ? code.length : end + 2;
      } else if (c === "'" || c === '"') i = quoted(i);
      else if (c === '`') i = template(i);
      else if (c === '{') {
        depth += 1;
        i += 1;
      } else if (c === '}' && inside && depth === 0) return i + 1;
      else {
        if (c === '}') depth -= 1;
        i += 1;
      }
    }
    return i;
  };
  scan(0, false);
  return found.sort((a, b) => a.start - b.start);
}

/** Every use of a banned phrase inside a string literal of `text`. */
export function findWords(path, text, banned) {
  const langOf = languages(path, text);
  const found = [];
  for (const { start, end, words } of literals(text)) {
    const isKey =
      /[{,]\s*$/.test(text.slice(Math.max(0, start - 200), start)) &&
      /^\s*:/.test(text.slice(end, end + 20));
    if (isKey) continue;
    const line = text.slice(0, start).split('\n').length;
    for (const { phrase, use } of banned[langOf[line - 1]]) {
      if (pattern(phrase).test(words)) found.push({ line, phrase, use });
    }
  }
  return found;
}

function* files(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (stringFile.test(name) && !name.includes('.test.')) yield path;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename) {
  const banned = readGlossary(readFileSync(glossaryFile, 'utf8'));
  const found = [];
  let read = 0;
  for (const top of ['apps', 'packages']) {
    for (const file of files(join(root, top))) {
      if (!relative(root, file).split(sep).includes('src')) continue;
      read += 1;
      for (const f of findWords(relative(root, file), readFileSync(file, 'utf8'), banned)) {
        found.push(`${relative(root, file)}:${f.line}: "${f.phrase}", the word is "${f.use}"`);
      }
    }
  }
  if (found.length > 0) {
    console.error(found.join('\n'));
    console.error(
      `\n${found.length} text(s) use another word than the glossary (docs/design.md#words).`,
    );
    process.exit(1);
  }
  const count = banned.en.length + banned.de.length;
  console.log(
    `words: ${read} string files use none of the ${count} spellings the glossary rules out`,
  );
}
