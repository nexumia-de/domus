// The web app and the shipped content write sentences with a period, as their pages set them in
// paragraphs. On a native page the same text is a row, a title or a toast, and one sentence stands
// there without its period (the toolkit's page composition rule P8). It is taken off where a page
// draws the text, once it is joined: a period between two sentences stays. Pure.
import { hasTrailingPeriod } from '@nexumia-de/gjs/periods';

export const withoutPeriod = (text: string): string =>
  hasTrailingPeriod(text) ? text.slice(0, -1) : text;
