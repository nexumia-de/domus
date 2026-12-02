// The hand-over module of the list (`hand-over.js`, build.mjs) as main.js loads it: by its name
// next to main.js, when the cook first needs the list's rules (the confirmation on a dish's page,
// "It's gone" on a staple). A module that does not load, or comes from another build than this
// main.js (the service worker updated the app while the page was open), is said in words.
import { strings } from '../../strings';

const w = strings.handOver;

declare const __BUILD_ID__: string | undefined;
/** The build of this main.js (build.mjs); 'dev' outside a build. */
const BUILD: string = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev';

type Chunk = typeof import('./confirm');
/** Next to main.js; a variable, so that the bundler leaves the import to the browser. */
const CHUNK_URL = './hand-over.js';
let chunk: Chunk | undefined;
let loading: Promise<Chunk> | undefined;

/** Why the module cannot be used: it did not load, or it is of another build. */
export class ChunkProblem extends Error {
  constructor(readonly text: string) {
    super(text);
  }
}

/** The module once it is loaded, else undefined. */
export const loadedChunk = (): Chunk | undefined => chunk;

export const loadChunk = (): Promise<Chunk> => {
  loading ??= (import(CHUNK_URL) as Promise<Chunk>).then(
    (m) => {
      if (m.BUILD !== BUILD) throw new ChunkProblem(w.updated);
      chunk = m;
      return m;
    },
    () => {
      throw new ChunkProblem(w.loadProblem);
    },
  );
  // A failed load is tried again on the next tap (a module of another build is not).
  loading.catch((e: unknown) => {
    if (!(e instanceof ChunkProblem) || e.text !== w.updated) loading = undefined;
  });
  return loading;
};
