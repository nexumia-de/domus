// The deploy gate against a small made-up site and a local server; nothing here asks the real
// address or Cloudflare.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { checkAddress, checkBuild, pages, waitForAddress } from './check-deploy.mjs';

const folders = [];
after(() => folders.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function site() {
  const dir = mkdtempSync(join(tmpdir(), 'domus-deploy-'));
  folders.push(dir);
  writeFileSync(join(dir, '_headers'), '/\n');
  for (const page of pages) {
    mkdirSync(join(dir, page), { recursive: true });
    writeFileSync(
      join(dir, page, 'index.html'),
      `<title>App ${page}</title><link rel="stylesheet" href="app.css"><script src="main.js"></script>`,
    );
    writeFileSync(join(dir, page, 'app.css'), 'body{}');
    writeFileSync(join(dir, page, 'main.js'), `// ${page}`);
    if (page) writeFileSync(join(dir, page, 'sw.js'), '// worker');
  }
  return dir;
}

/** Serves the folder `dir`, as the address would. */
async function serve(dir, run) {
  const server = createServer((request, response) => {
    const path = request.url.endsWith('/') ? `${request.url}index.html` : request.url;
    try {
      response.end(readFileSync(join(dir, path)));
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    return await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

test('a whole build passes', () => {
  assert.deepEqual(checkBuild(site()), []);
});

test('a missing script, an empty page and a missing worker are named', () => {
  const dir = site();
  rmSync(join(dir, 'main.js'));
  writeFileSync(join(dir, 'culina/index.html'), '');
  rmSync(join(dir, 'emptio/sw.js'));
  assert.deepEqual(checkBuild(dir), [
    'main.js, named by index.html, is missing',
    'culina/index.html is missing or empty',
    'emptio/sw.js is missing or empty',
  ]);
});

test('the address that serves the build passes', async () => {
  const dir = site();
  assert.deepEqual(await serve(dir, (base) => checkAddress(dir, base)), []);
});

test('an older script and a missing app at the address are named', async () => {
  const dir = site();
  const live = site();
  writeFileSync(join(live, 'mixtura/main.js'), '// old');
  rmSync(join(live, 'emptio'), { recursive: true });
  const problems = await serve(live, (base) => checkAddress(dir, base));
  assert.equal(problems.length, 2);
  assert.match(problems[0], /mixtura\/main\.js differs from the build$/);
  assert.match(problems[1], /emptio\/ answers 404$/);
});

test("Cloudflare's own scripts in a served page are ignored", async () => {
  const dir = site();
  const live = site();
  for (const page of pages) {
    const index = join(live, page, 'index.html');
    writeFileSync(
      index,
      `${readFileSync(index, 'utf8')}<script data-cfasync="false" src="/cdn-cgi/scripts/x/email-decode.min.js"></script><script src="/cdn-cgi/scripts/x/rocket-loader.min.js" defer></script>`,
    );
  }
  assert.deepEqual(await serve(live, (base) => checkAddress(dir, base)), []);
});

test('no try and no time left never count as success', async () => {
  const dir = site();
  const other = site();
  writeFileSync(join(other, 'main.js'), '// old');
  await serve(other, async (base) => {
    assert.equal((await waitForAddress(dir, base, { tries: 0 })).length, 1);
    assert.notDeepEqual(await waitForAddress(dir, base, { seconds: 0.05, pause: 1000 }), []);
  });
});
