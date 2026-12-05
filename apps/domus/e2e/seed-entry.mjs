// Bundled by run.mjs for the page: what an app does before sync is set up, so the browser checks
// have a space on this device only (the Household app itself never makes one). It writes to the
// shared database with the host package's own code, as Mixtura does.
import {
  addPerson,
  createIdbStore,
  ensureSpace,
  localChange,
  readPersons,
} from '@nexumia-de/hospes';

const withStore = async (work) => {
  const store = createIdbStore();
  try {
    return await work(store);
  } finally {
    store.close();
  }
};

/** A space on this device only with one record in the collection `stock`; returns its id. */
export const deviceOnlySpace = (name) =>
  withStore(async (store) => {
    const [space] = await ensureSpace(store, name);
    await localChange(
      store,
      space.id,
      'stock',
      () => new Date().toISOString(),
      () => ({
        put: [{ key: 'gin', value: { amount: 700 } }],
      }),
    );
    return space.id;
  });

/** The stored space without its secret, and the keys an app keeps in `stock`. */
export const look = (id) =>
  withStore(async (store) => {
    const space = await store.getSpace(id);
    const stock = await store.readCollection(id, 'stock');
    return {
      storage: space?.storage,
      name: space?.name,
      stock: stock.records.filter((r) => r.deleted !== true).map((r) => r.key),
    };
  });

const now = () => new Date().toISOString();

/**
 * A space on this device only in which the device rated two drinks as "Me", the way Mixtura does;
 * returns its id.
 */
export const deviceRatings = (name) =>
  withStore(async (store) => {
    const [space] = await ensureSpace(store, name);
    const me = await addPerson(space.id, 'Me', { store, now });
    await localChange(store, space.id, 'ratings', now, () => ({
      put: [
        { key: `${me.id}/negroni`, value: { rating: 'favourite' } },
        { key: `${me.id}/daiquiri`, value: { rating: 'good' } },
      ],
    }));
    return space.id;
  });

/** Rates a drink as the person of that name in the space. */
export const rate = (id, personName, drink, rating) =>
  withStore(async (store) => {
    const person = (await readPersons(store, id)).find((p) => p.name === personName);
    await localChange(store, id, 'ratings', now, () => ({
      put: [{ key: `${person.id}/${drink}`, value: { rating } }],
    }));
  });

/** The ratings of a space as `{ "<person name>/<drink>": rating }`; a person that is gone shows as its id. */
export const ratings = (id) =>
  withStore(async (store) => {
    const names = new Map((await readPersons(store, id)).map((p) => [p.id, p.name]));
    const { records } = await store.readCollection(id, 'ratings');
    return Object.fromEntries(
      records
        .filter((r) => r.deleted !== true)
        .map((r) => {
          const [person, ...drink] = r.key.split('/');
          return [`${names.get(person) ?? person}/${drink.join('/')}`, r.value.rating];
        }),
    );
  });
