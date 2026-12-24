// A step of interact.mjs: what a drink lacks goes on the shopping list from its page, twice is one
// entry each, Undo takes it off. Checked in the collection `list` of the data files.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { sleep } from '@nexumia-de/gjs/tooling/interact-lib';

/** The names on the list, over every space of the folder: they are the shown space's alone. */
const listed = (dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.list.json'))
    .flatMap((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')).records)
    .filter((r) => !r.deleted)
    .map((r) => r.value.name)
    .sort();

/**
 * `at` is where to tap at 360x720: `drink` a row of the drinks whose drink lacks `lacks`, `put` the
 * button on its page, `undo` the toast's button on that page (it has no bottom bar).
 */
export async function putWhatItLacks({ dir, session, shot, check, defects, lacks, at }) {
  const s = session(dir);
  try {
    await s.start();
    await s.click(...at.drink);
    await s.shot(shot('lacks-1-drink'));
    check(listed(dir).length === 0, 'opening a drink puts nothing on the shopping list');
    await s.click(...at.put);
    await sleep(500);
    await s.shot(shot('lacks-2-put'));
    const once = listed(dir);
    check(
      JSON.stringify(once) === JSON.stringify([...lacks].sort()),
      'the button puts everything the drink lacks on the shopping list',
      once.join(', '),
    );
    await s.click(...at.put);
    await sleep(500);
    await s.shot(shot('lacks-3-twice'));
    check(
      JSON.stringify(listed(dir)) === JSON.stringify(once),
      'a second tap adds nothing: one entry each',
      listed(dir).join(', '),
    );
    await s.click(...at.undo);
    await sleep(600);
    await s.shot(shot('lacks-4-undone'));
    check(
      listed(dir).length === 0,
      'Undo, also after the second tap, takes them off',
      listed(dir).join(', '),
    );
    check(defects(s).length === 0, 'no error in the app log', defects(s).join(' | '));
  } finally {
    await s.stop();
  }
}
