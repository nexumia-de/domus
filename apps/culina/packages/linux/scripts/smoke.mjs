// `npm run smoke -w @culina/linux`: the shared smoke check in GJS (packages/gjs),
// on the collection `stock` that Culina shares with Mixtura and Emptio in a space, then "What it can
// become" worked off in GJS (become-check.mjs).
import { runSmoke } from '@nexumia-de/gjs/tooling/smoke';
import { becomeCheck } from './become-check.mjs';

const shared = await runSmoke({ collection: 'stock' });
process.exit((await becomeCheck()) || shared);
