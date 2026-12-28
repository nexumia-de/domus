// Fixed texts of the variant suggestions on the spec screen (#37). They say
// what changes and never claim the result tastes the same or is balanced.
import { variantStringsDe } from '../../de/strings-variants';
import { inLang } from '../../lang';

export const variantStringsEn = {
  title: 'Variants',
  intro: (template: string) =>
    `Starting points that follow the ${template} template with another kind of base.`,
  start: (name: string) => `Start a Riff as ${name}`,
  /** Begins with the visible text of the link, so that it can be spoken by voice (WCAG 2.5.3). */
  startAria: (name: string, drink: string) =>
    `Start a Riff as ${name}, from ${drink}: opens the editor with the variant's slots`,
  replaces: (names: string, note: string | undefined) =>
    note
      ? `Replaces ${names} with a base of your choice: ${note}.`
      : `Replaces ${names} with a base of your choice.`,
  replacesNothing: 'The base slot is left open for you to fill.',
  keeps: (names: string) => `Carries over ${names}.`,
  caveat:
    'A different drink: the taste and the balance change. The figures are worked out again once you have chosen.',
  evidence: (kind: string) => `Slot ratios of the variant: ${kind}.`,
  none: 'This drink matches a template that has no variant here.',
  alcoholNone: 'without alcohol',
  alcoholLow: 'low ABV',
  /** In the editor, above the lines of a riff that started as a variant. */
  editorNote: (name: string) =>
    `Started as ${name}: the base is open for you to choose. The balance shows once it is filled.`,
};

export const variantStrings = inLang(variantStringsEn, variantStringsDe);
