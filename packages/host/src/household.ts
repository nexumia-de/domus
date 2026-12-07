// Where the Household app is, seen from an app: at the root of the address, one folder above the
// app's own (docs/deployment.md in the root). Spaces, storages, invites and sync are set up there;
// the routes are Household's (apps/domus/src/router.ts).

/** The pages of one space in Household an app links to: the space, or Connect a storage. */
export type HouseholdPage = 'space' | 'connect';

/** The address of Household, of one space in it, or of that space's Connect a storage. */
export function householdHref(spaceId?: string, page: HouseholdPage = 'space'): string {
  if (spaceId === undefined) return '../';
  const space = `../#/spaces/${encodeURIComponent(spaceId)}`;
  return page === 'connect' ? `${space}/connect` : space;
}
