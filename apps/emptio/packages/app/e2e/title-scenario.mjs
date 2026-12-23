// The header's titles at 320 px (issue 152): no word is broken without a hyphen, with this
// computer's system font and with a wider one ("Einstellungen" is wider than its column then).
// What it does not prove: a real phone, a browser other than Chromium.
import { titleFault } from '@nexumia-de/hospes/testing/title';
import { ok } from './driver.mjs';

export async function titleStage(run, { page }) {
  const { t, server } = run;
  // The desktop run has nothing of its own to add at 320 px.
  if (run.width >= 720) return;
  await page.setViewportSize({ width: 320, height: 720 });
  for (const [hash, title] of [
    ['#/', t.list.title],
    ['#/settings', t.settings.title],
    ['#/categories', t.categories.title],
    ['#/words', t.words.title],
  ]) {
    await page.goto(`${server.origin}/${hash}`);
    await page.getByRole('heading', { level: 1, name: title, exact: true }).waitFor();
    for (const wide of [false, true]) {
      const fault = await titleFault(page, { wide });
      const font = wide ? 'a wide font' : 'the system font';
      await ok(
        run,
        `title at 320 px, ${font}: "${title}" is not broken without a hyphen (${fault ?? 'fine'})`,
        () => fault === undefined,
      );
    }
  }
  await page.setViewportSize({ width: run.width, height: run.height });
}
