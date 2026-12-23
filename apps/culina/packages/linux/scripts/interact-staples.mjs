// The steps of interact.mjs for "Your staples" (issue 143): from "Without shopping" in the filter to
// the page that sets them up, a tick taken away, one found by the search, Save, then Stock and "Your
// staples" with "It's gone", Undo and "It's there again". Every step is read back from the data files.
import { sleep } from '@nexumia-de/gjs/tooling/interact-lib';

// Coordinates at 360x720, from the screenshots (70 to 78, as of 2026-12-23).
const FILTER_ROW = [180, 85];
const SET_UP_ROW = [180, 480];
const FIRST_TICK = [180, 192];
const SEARCH = [120, 690];
const FIRST_FOUND = [180, 88];
const SAVE = [320, 690];
const STOCK_BUTTON = [270, 686];
const STAPLES_ROW = [180, 140];
const FIRST_ACTION = [300, 160];
const UNDO = [268, 618];

const SALT = 'fdc-173468';
const TOFU = 'fdc-172475';

/** `session()` starts the app on `dir`, an empty folder; `records(dir)` reads its stock. */
export async function staplesSteps({ dir, session, records, shot, check, defects }) {
  const staples = () =>
    records(dir).filter((r) => !r.deleted && r.value?.present === true && r.value.always === true);
  const out = () =>
    records(dir).filter((r) => r.value?.present === false && r.value.always === true);
  const s = session();
  try {
    await s.start();
    await s.click(...FILTER_ROW);
    await s.shot(shot('70-filter-needs-staples'));
    await s.click(...SET_UP_ROW);
    await sleep(600);
    await s.shot(shot('71-staples-setup'));
    check(records(dir).length === 0, 'looking at the preselection writes nothing');
    await s.click(...FIRST_TICK);
    await s.click(...SEARCH);
    await s.type('tofu');
    await sleep(1200);
    await s.shot(shot('72-staples-search'));
    await s.click(...FIRST_FOUND);
    await sleep(600);
    await s.shot(shot('73-staples-added'));
    check(records(dir).length === 0, 'the ticks are a draft until Save');
    await s.click(...SAVE);
    await sleep(600);
    const saved = staples().map((r) => r.key);
    check(
      saved.length === 31 && saved.includes(TOFU) && !saved.includes(SALT),
      'Save writes the preselection without the salt and with the tofu, always there',
      `${saved.length}`,
    );
    await s.shot(shot('74-staples-saved'));
    await s.click(...UNDO);
    await sleep(600);
    check(staples().length === 0, 'Undo takes the whole save back');

    await s.click(...STOCK_BUTTON);
    await sleep(600);
    await s.shot(shot('75-stock-no-staples'));
    await s.click(...STAPLES_ROW);
    await sleep(600);
    await s.click(...SAVE);
    await sleep(600);
    check(staples().length === 31, 'from Stock: Save writes the 31 of the preselection');
    await s.shot(shot('76-stock-with-staples'));
    // Until the toast is gone: a page opened while one shows logs a GTK critical, on every page of the
    // native apps (issue 268).
    await sleep(9000);
    await s.click(...STAPLES_ROW);
    await sleep(600);
    await s.shot(shot('77-your-staples'));
    await s.click(...FIRST_ACTION);
    await sleep(600);
    await s.shot(shot('78-staple-gone'));
    check(
      staples().length === 30 && typeof out()[0]?.value.goneAt === 'string',
      'It’s gone: out, still a staple, with the time',
    );
    await s.click(...UNDO);
    await sleep(600);
    check(staples().length === 31 && out().length === 0, 'Undo brings it back');
    await s.click(...FIRST_ACTION);
    await sleep(600);
    await s.click(...FIRST_ACTION);
    await sleep(600);
    check(staples().length === 31 && out().length === 0, 'It’s there again brings it back by hand');
    check(defects(s).length === 0, 'no error in the app log (staples)', defects(s).join(' | '));
  } finally {
    await s.stop();
  }
}
