// The danger colour is for erasing what Undo cannot bring back and nothing else (root
// docs/design.md, D5): amounts, ratios and stock keep "no alarm colour" (docs/design.md).
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { srcUrl } from './css';

const files = (dir: string): string[] =>
  readdirSync(srcUrl(dir), { recursive: true, encoding: 'utf8' }).map((name) => `${dir}${name}`);
const using = (paths: readonly string[], pattern: RegExp): string[] =>
  paths.filter((path) =>
    /\.(ts|css)$/.test(path) ? pattern.test(readFileSync(srcUrl(path), 'utf8')) : false,
  );

test('only the erase buttons of Settings carry the class danger', () => {
  expect(using(files(''), /['" ]danger['" ]/)).toEqual(['screens/settings-data.ts']);
  const source = readFileSync(srcUrl('screens/settings-data.ts'), 'utf8');
  expect(source.match(/'btn danger[^']*'/g)).toEqual(["'btn danger'", "'btn danger primary'"]);
});

test('only the .btn.danger rules read --danger', () => {
  const sheets = files('styles/').filter((path) => path !== 'styles/tokens.css');
  expect(using(sheets, /var\(--(on-)?danger\)/)).toEqual(['styles/editor.css']);
  const css = readFileSync(srcUrl('styles/editor.css'), 'utf8');
  const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].filter((m) =>
    /--(on-)?danger/.test(m[2] ?? ''),
  );
  expect(rules.map((m) => (m[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').trim())).toEqual([
    '.btn.danger',
    '.btn.danger.primary',
  ]);
});
