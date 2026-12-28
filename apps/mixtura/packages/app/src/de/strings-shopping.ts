// German texts of the way to the shopping list; the keys and arguments of ../shopping/strings.ts.
import type { Texts } from '../lang';
import type { shoppingStringsEn } from '../shopping/strings';

export const shoppingStringsDe: Texts<typeof shoppingStringsEn> = {
  offerAll: (n) => `${n} auf die Einkaufsliste`,
};
