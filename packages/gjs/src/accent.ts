// The app's own accent colour for libadwaita: one colour per app, white text on it (the toolkit's
// rule; root docs/design.md lists the colours). libadwaita 1.5 reads GTK's named colours,
// 1.6 and newer the CSS variables, so both are set. Pure: no `gi://`, so Node tests import it.

/** The relative luminance of a `#rrggbb` colour (WCAG 2.2). */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The contrast of two `#rrggbb` colours, 1 to 21 (WCAG 2.2). */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/**
 * The stylesheet lines that make `colour` (`#rrggbb`) the app's accent, with white text on it.
 * Throws when the colour is not `#rrggbb` or white on it is below 4.5 : 1 (WCAG 1.4.3), so a
 * wrong colour stops the smoke check instead of shipping.
 */
export function accentCss(colour: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(colour)) throw new Error(`accent ${colour} is not #rrggbb`);
  const bg = colour.toLowerCase();
  const fg = '#ffffff';
  const ratio = contrast(bg, fg);
  if (ratio < 4.5) throw new Error(`white on accent ${bg} is ${ratio.toFixed(2)} : 1, below 4.5`);
  return [
    `@define-color accent_bg_color ${bg};`,
    `@define-color accent_fg_color ${fg};`,
    `* { --accent-bg-color: ${bg}; --accent-fg-color: ${fg}; }`,
    '',
  ].join('\n');
}
