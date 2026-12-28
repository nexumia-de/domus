// For the apps' browser checks: is a word of the header's title broken without a hyphen, or cut off
// (docs/frame.md)? Read from the lines the browser drew, so it does not trust title-fit.ts.

/**
 * What is wrong with the title, or `undefined`. `wide` draws it a quarter larger first, as a
 * stand-in for a system font that runs wider than the one of this computer (DejaVu Sans is about a
 * fifth wider than Inter), and puts the size back afterwards.
 */
export const titleFault = async (page, { wide = false } = {}) => {
  const root = (size) =>
    page.evaluate(async (value) => {
      const { style } = document.documentElement;
      if (value === undefined) style.removeProperty('--fs-lg');
      else style.setProperty('--fs-lg', value);
      // The title is fitted in the frame after its size changed.
      for (let i = 0; i < 3; i += 1) await new Promise((done) => requestAnimationFrame(done));
    }, size);
  await root(wide ? '1.5625rem' : undefined);
  const fault = await page.evaluate(() => {
    const heading = document.querySelector('.fr-title');
    const node = heading.firstChild;
    const text = heading.textContent;
    if (heading.scrollWidth > heading.clientWidth) return `cut off: ${text}`;
    const style = getComputedStyle(heading);
    // Then the browser breaks inside a word only where it draws a hyphen.
    const hyphenated = style.hyphens === 'auto' && style.overflowWrap === 'normal';
    let before;
    for (let i = 0; i < text.length; i += 1) {
      if (text[i] === '\u00ad') {
        before = undefined;
        continue;
      }
      const range = document.createRange();
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const { top } = range.getBoundingClientRect();
      const letter = /[\p{L}\p{M}'’]/u.test(text[i]);
      if (letter && before !== undefined && top > before + 1 && !hyphenated)
        return `broken without a hyphen: ${text.slice(0, i)}|${text.slice(i)}`;
      before = letter ? top : undefined;
    }
    return undefined;
  });
  await root(undefined);
  return fault;
};
