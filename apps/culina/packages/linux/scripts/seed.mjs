// `node scripts/seed.mjs <folder> [en|de] [staples]`: writes the recorded stock of a small kitchen
// into a folder for CULINA_DATA_DIR (checks and screenshots); `staples` marks some of it as
// always there (`STAPLES` in seed-entry.ts).
import { runSeed } from '@nexumia-de/gjs/tooling/seed';

await runSeed(`${import.meta.dirname}/seed-entry.ts`);
