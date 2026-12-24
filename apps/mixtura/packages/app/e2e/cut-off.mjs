/* global document, getComputedStyle, innerWidth -- in the function the page runs */
// What does not fit on a page: `findings` for reflow.mjs and german.mjs, `barFaults` for reflow.mjs.

/** Sideways scrolling, and titles and navigation labels cut off. */
export const findings = () => {
  const out = [];
  const root = document.scrollingElement;
  if (root.scrollWidth > root.clientWidth) out.push(`page ${root.scrollWidth}>${root.clientWidth}`);
  for (const el of document.querySelectorAll('.pane-scroll, .sheet-scroll, .fr-nav, body')) {
    if (el.scrollWidth > el.clientWidth + 1)
      out.push(`${el.tagName}.${el.className} ${el.scrollWidth}>${el.clientWidth}`);
  }
  const wide = [...document.querySelectorAll('body *')].filter((el) => {
    const r = el.getBoundingClientRect();
    const box = el.closest('.pane-scroll, .sheet-scroll')?.getBoundingClientRect();
    const edge = box ? box.right : innerWidth;
    return r.width > 0 && r.right > edge + 1 && getComputedStyle(el).position !== 'fixed';
  });
  for (const el of wide.slice(0, 4))
    out.push(`${el.tagName}.${el.className} right=${Math.round(el.getBoundingClientRect().right)}`);
  const cut = [
    ...document.querySelectorAll(
      'h1, h2, h3, .fr-nav *, button, [role="tab"], label, .row-title, .row-sub, .line-ingredient-name, .tag',
    ),
  ]
    .filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || el.children.length > 0 || !el.textContent.trim()) return false;
      const s = getComputedStyle(el);
      const clips = s.overflow !== 'visible' || s.overflowX !== 'visible';
      return (
        (clips && el.scrollWidth > el.clientWidth + 1) ||
        (clips && el.scrollHeight > el.clientHeight + 1)
      );
    })
    .slice(0, 6);
  for (const el of cut)
    out.push(`cut off ${el.tagName}.${el.className} "${el.textContent.trim().slice(0, 30)}"`);
  return out;
};

/**
 * The labels of the action bar with a word that is broken at any letter, without a hyphen: it does
 * not fit its button once only spaces and the browser's hyphens may break it. `wide` draws them a
 * quarter larger first, as `titleFault` of the host package does, for a wider system font.
 */
export const barFaults = (wide) => {
  const { style } = document.documentElement;
  if (wide) style.setProperty('--fs-sm', '1.09375rem');
  const out = [];
  for (const el of document.querySelectorAll('.actionbar .btn')) {
    el.style.overflowWrap = 'normal';
    const label = document.createRange();
    label.selectNodeContents(el);
    const s = getComputedStyle(el);
    const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const needs = label.getBoundingClientRect().width;
    if (needs > room + 0.5)
      out.push(
        `"${el.textContent.trim()}" broken without a hyphen: ${Math.ceil(needs)}>${Math.floor(room)}`,
      );
    el.style.removeProperty('overflow-wrap');
  }
  style.removeProperty('--fs-sm');
  return out;
};
