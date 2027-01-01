// The gate around the deploy of domus.nexumia.de (docs/deployment.md#checks-around-the-deploy).
//
//   node scripts/check-deploy.mjs dist                            before: the build is whole
//   node scripts/check-deploy.mjs dist https://domus.nexumia.de   after: the address serves this build
//
// The file names are not hashed, so "serves this build" compares the bytes of the scripts,
// stylesheets, icons, manifests and service workers. Of a page only the title and the references
// are compared, because Cloudflare may add to HTML.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { apps } from './site.mjs';

/** The root page and every app's, as paths under the address. */
export const pages = ['', ...apps.map((app) => `${app.name}/`)];

/** The title and the local files a page names. */
export function readPage(html) {
  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1].trim() ?? '';
  const refs = [...html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((ref) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref));
  return { title, refs };
}

/** What is wrong with the built site in `dir`; empty when nothing is. */
export function checkBuild(dir) {
  const problems = [];
  const filled = (path) => existsSync(join(dir, path)) && statSync(join(dir, path)).size > 0;
  if (!filled('_headers')) problems.push('_headers is missing or empty');
  for (const page of pages) {
    const index = `${page}index.html`;
    if (!filled(index)) {
      problems.push(`${index} is missing or empty`);
      continue;
    }
    const { title, refs } = readPage(readFileSync(join(dir, index), 'utf8'));
    if (!title) problems.push(`${index} has no title`);
    if (!refs.some((ref) => ref.endsWith('.js'))) problems.push(`${index} loads no script`);
    for (const ref of refs) {
      if (!filled(join(page, ref))) problems.push(`${page}${ref}, named by ${index}, is missing`);
    }
    if (page && !filled(`${page}sw.js`)) problems.push(`${page}sw.js is missing or empty`);
  }
  return problems;
}

async function get(url) {
  const response = await fetch(url, {
    headers: { 'user-agent': 'domus-deploy-check', 'cache-control': 'no-cache' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`${url} answers ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

/** Where the address `base` differs from the build in `dir`; empty when it serves the build. */
export async function checkAddress(dir, base) {
  const problems = [];
  for (const page of pages) {
    try {
      const built = readPage(readFileSync(join(dir, page, 'index.html'), 'utf8'));
      const url = new URL(page, `${base.replace(/\/$/, '')}/`);
      const served = readPage((await get(url)).toString('utf8'));
      if (JSON.stringify(served) !== JSON.stringify(built)) {
        problems.push(`${url} is not the page that was built (title "${served.title}")`);
      }
      const files = [...built.refs, ...(page ? ['sw.js'] : [])];
      for (const file of files) {
        const body = await get(new URL(file, url));
        if (!body.equals(readFileSync(join(dir, page, file)))) {
          problems.push(`${new URL(file, url)} differs from the build`);
        }
      }
    } catch (error) {
      problems.push(`/${page}: ${error.message}`);
    }
  }
  return problems;
}

if (process.argv[1] === import.meta.filename) {
  const [dir, base] = process.argv.slice(2);
  if (!dir) {
    console.error('usage: node scripts/check-deploy.mjs <dist> [https://address]');
    process.exit(2);
  }
  let problems = checkBuild(dir);
  if (base && problems.length === 0) {
    // A new version needs a moment to reach every edge: up to a minute.
    const tries = Number(process.env.DEPLOY_CHECK_TRIES ?? 7);
    for (let attempt = 1; attempt <= tries; attempt++) {
      problems = await checkAddress(dir, base);
      if (problems.length === 0) break;
      if (attempt < tries) await sleep(10_000);
    }
  }
  for (const problem of problems) console.log(`::error::${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(base ? `${base} serves this build` : `${dir} is whole`);
}
