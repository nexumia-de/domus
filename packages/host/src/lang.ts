// Which language an app shows: the choice kept on the device and the device's own languages. The
// same rule in every app (docs/design.md#copy). Pure: the app reads its storage and the navigator.

/** The languages every app has. */
export type Lang = 'en' | 'de';
export type LangChoice = 'device' | Lang;

/** In the order they are offered. */
export const LANG_CHOICES: readonly LangChoice[] = ['device', 'en', 'de'];

/** Anything that is not a known choice means Follow device. */
export const parseLangChoice = (value: unknown): LangChoice =>
  LANG_CHOICES.find((choice) => choice === value) ?? 'device';

/**
 * The language to show.
 *
 * @param choice - The stored choice.
 * @param device - The device's languages, most wanted first (`navigator.languages`).
 * @returns German when chosen or when the device's first language is German; otherwise English.
 */
export const resolveLang = (choice: LangChoice, device: readonly string[]): Lang => {
  if (choice !== 'device') return choice;
  const first = device[0]?.toLowerCase() ?? 'en';
  return first === 'de' || first.startsWith('de-') ? 'de' : 'en';
};
