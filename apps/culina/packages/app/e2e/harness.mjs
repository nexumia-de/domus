// Shared by the e2e scripts: build, chromium launch, page watchers, checks, waits.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

export const appDir = fileURLToPath(new URL('..', import.meta.url));
export const distDir = fileURLToPath(new URL('../dist/', import.meta.url));

export const buildApp = () =>
  execFileSync('node', ['build.mjs'], { cwd: appDir, stdio: 'inherit' });

// E2E_WIDE_FONT=1 runs Chromium with DejaVu Sans as the default sans-serif and system-ui font, as on the
// CI runner (ubuntu), so that a layout that only fits a narrow system font (Inter here) fails locally
// too. A fontconfig file in a temporary directory does it; no font is added to the repository.
const wideFontEnv = () => {
  const dir = mkdtempSync(join(tmpdir(), 'culina-fonts-'));
  const rule = (family) =>
    `<match target="pattern"><test name="family"><string>${family}</string></test>` +
    `<edit name="family" mode="prepend" binding="strong"><string>DejaVu Sans</string></edit></match>`;
  const file = join(dir, 'fonts.conf');
  writeFileSync(
    file,
    `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig>` +
      `<include ignore_missing="yes">/etc/fonts/fonts.conf</include>` +
      ['sans-serif', 'system-ui', 'Inter'].map(rule).join('') +
      `</fontconfig>`,
  );
  const env = { ...process.env, FONTCONFIG_FILE: file };
  const found = execFileSync('fc-match', ['sans-serif'], { env, encoding: 'utf8' });
  if (!found.includes('DejaVu'))
    throw new Error(`E2E_WIDE_FONT: DejaVu Sans not installed (${found.trim()})`);
  return env;
};

export const launch = () =>
  chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
    ...(process.env.E2E_WIDE_FONT ? { env: wideFontEnv() } : {}),
  });

/**
 * Collects problems of one context: console errors, page errors, CSP
 * violations, and requests to any origin except `origin`.
 */
export const watch = (context, origin) => {
  const problems = [];
  const page = (p) => {
    p.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
    p.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    p.on('load', () => {});
  };
  context.on('page', page);
  context.on('request', (r) => {
    const u = new URL(r.url());
    if (u.protocol.startsWith('http') && u.origin !== origin)
      problems.push(`foreign request: ${r.url()}`);
  });
  void context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`),
    );
  });
  return problems;
};

let failures = 0;
export const check = (ok, what) => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
export const failureCount = () => failures;

/**
 * Reads `read()` from Node every 25 ms until `wanted(value)` is true and returns that value; fails
 * with a sentence naming `what` after 200 tries (`tries` for a slower wait). page.waitForFunction
 * does not await a predicate that returns a promise (a promise is truthy), so a wait on the
 * database or the caches written that way returns at once.
 */
export const until = async (what, read, wanted, tries = 200) => {
  for (let i = 0; i < tries; i++) {
    const value = await read();
    if (wanted(value)) return value;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error(`${what} did not come`);
};

/** Opens the sheet of Cook's list (filter and order, issue 102) when it is closed. */
export const openSheet = async (page) => {
  const sheet = page.locator('dialog.filter-sheet');
  if (!(await sheet.evaluate((d) => d.open))) await page.locator('.dish-filter-open').click();
};

/** Closes the sheet of Cook's list with its last button, when it is open. */
export const closeSheet = async (page) => {
  const sheet = page.locator('dialog.filter-sheet');
  if ((await sheet.count()) > 0 && (await sheet.evaluate((d) => d.open)))
    await page.locator('.filter-sheet-show').click();
};

/** Does `work` with the sheet of Cook's list open and closes it again. */
export const inSheet = async (page, work) => {
  await openSheet(page);
  await work();
  await closeSheet(page);
};

/**
 * Leaves "Get ready" of the cooking mode for step 1: clicks "Start cooking" where the screen shows
 * it, and waits for the first step; a screen already at a step is left as it is.
 */
export const startCooking = async (page) => {
  const start = page.locator('.cook-ready-start');
  const step = page.locator('.cook-step, .cook-step-heading').first();
  await start.or(step).first().waitFor();
  if (await start.isVisible()) {
    await start.click();
    await page.locator('.cook-step').first().waitFor();
  }
};

/** Opens the closed "Learn: ..." line of the cooking step, where it is closed (the note is behind it). */
export const openLearn = async (page) => {
  const closed = page.locator('.cook-learn:not([open]) > summary');
  for (let i = await closed.count(); i > 0; i -= 1) await closed.first().click();
};
