// The lines an amount is drawn on in the bold column before the ingredient names (ui/lines.ts). The
// app breaks a long amount itself, so the column has one width in every row whatever GTK would give
// a wrapping label (issue 174), and a number is never parted from its unit: "¼ tsp" and "(0.6 ml)".

/** What a line holds at most, in characters; a single longer piece stays whole. */
const LINE = 12;

/** What stays together: something in brackets, a number with the word after it, a word. */
const PIECES = /\([^)]*\)|\p{N}\S*\s+[^\s(]+|\S+/gu;

export function amountLines(amount: string): string[] {
  if (amount.length <= LINE) return [amount];
  const lines: string[] = [];
  for (const piece of amount.match(PIECES) ?? []) {
    const last = lines.at(-1);
    if (last !== undefined && `${last} ${piece}`.length <= LINE) {
      lines[lines.length - 1] = `${last} ${piece}`;
    } else lines.push(piece);
  }
  return lines;
}
