// The words of the way to the shopping list: the shared list package's, as Culina says them, and
// the button for several ingredients at once, which stands alone here (Culina's stands under a
// heading that names the list).
import { handOverTexts } from '@nexumia-de/list';
import { shoppingStringsDe } from '../de/strings-shopping';
import { appLang, inLang } from '../lang';

export const shoppingStringsEn = {
  offerAll: (n: number) => `Put ${n} on the shopping list`,
};

export const shoppingStrings = {
  ...handOverTexts[appLang],
  ...inLang(shoppingStringsEn, shoppingStringsDe),
};
