// The pairing data of the native app: the web app's two files (FlavorDB, CC BY-NC-SA 3.0, and its
// links to the catalogue), compiled in as text and read with the web app's own readers the first
// time something asks, not at start; and "Goes with" of a dish, the web app's `goesWith` on them.
// No `gi://` here, so Node tests run it.
import {
  AFFINITIES,
  goesWith,
  pairingLinesOf,
  preparePairings,
  readLinks,
  readPairings,
  type GoesWith,
  type IngredientRecord,
  type LoadedPairings,
  type PairingNames,
} from '@culina/app/core';

export interface Flavour {
  /**
   * The pairing data, read once (it takes a moment: the pages ask after they are drawn); undefined
   * when a file is not what it should be.
   */
  loaded(): LoadedPairings | undefined;
  /** Whether `loaded` was asked already; until then the rankings use the kitchen table alone. */
  isRead(): boolean;
  /** The pairing data if it was read, else undefined: never reads. */
  peek(): LoadedPairings | undefined;
  /** The catalogue's groups and names, as the rankings read them. */
  names(): PairingNames;
  /** "Goes with" for the lines of a dish as the dish page shows them. */
  goesWith(lines: readonly { ingredient?: string; name: string }[]): GoesWith;
}

export function createFlavour(options: {
  /** The text of the web app's `flavour-pairings.json`. */
  pairings: string;
  /** The text of the web app's `flavour-links.json`. */
  links: string;
  catalogue: () => ReadonlyMap<string, IngredientRecord>;
  nameOf: (id: string) => string;
}): Flavour {
  let read: { loaded: LoadedPairings | undefined } | undefined;
  const parse = (text: string): unknown => {
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  };
  const loaded = (): LoadedPairings | undefined => {
    if (read === undefined) {
      const data = readPairings(parse(options.pairings));
      const links = readLinks(parse(options.links));
      read = {
        loaded:
          data === undefined || links === undefined ? undefined : preparePairings(data, links),
      };
    }
    return read.loaded;
  };
  const names = (): PairingNames => ({
    parentOf: (id) => options.catalogue().get(id)?.parentId,
    nameOf: options.nameOf,
  });
  return {
    loaded,
    isRead: () => read !== undefined,
    peek: () => read?.loaded,
    names,
    goesWith: (lines) => goesWith(pairingLinesOf(lines), AFFINITIES, loaded(), names()),
  };
}
