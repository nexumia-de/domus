// German texts of the cooking mode's tools; the keys and signatures of ../strings-cooktools.ts.
import type { cooktoolsStrings } from '../strings-cooktools';

export const cooktoolsStringsDe: typeof cooktoolsStrings = {
  readyTitle: 'Bereit machen',
  readyIntro: 'Alles bereitstellen und abhaken. Nichts wird gespeichert.',
  readyTime: (time: string): string => `Schritte mit Zeit: ${time}`,
  readyStart: 'Kochen starten',
  readyAgain: 'Zurück zu Bereit machen',
  readyNone: 'Dieses Gericht führt keine Zutaten auf.',
  tickLabel: (name: string): string => `Bereit: ${name}`,
  timerStart: (time: string): string => `Timer starten: ${time}`,
  timerPause: 'Pause',
  timerResume: 'Weiter',
  timerCancel: 'Timer abbrechen',
  timerLeft: (clock: string): string => `noch ${clock}`,
  timerPaused: (clock: string): string => `Pausiert, noch ${clock}`,
  timersLabel: 'Timer',
  timerChip: (step: number, clock: string): string => `Schritt ${step}: ${clock}`,
  timerChipDone: (step: number): string => `Schritt ${step}: fertig`,
  timerDone: (step: number): string => `Der Timer von Schritt ${step} ist abgelaufen.`,
  timerDoneIn: (dish: string, step: number): string =>
    `${dish}: Der Timer von Schritt ${step} ist abgelaufen.`,
  timerGo: 'Zum Schritt',
  timerDismiss: 'OK',
  hoursMinutes: (h: number, m: number): string => (m === 0 ? `${h} Std.` : `${h} Std. ${m} Min.`),
  minutesOnly: (m: number): string => `${m} Min.`,
  secondsOnly: (s: number): string => `${s} Sek.`,
  rescueButton: 'Stimmt etwas nicht?',
  rescueTitle: 'Stimmt etwas nicht?',
  rescueIntro: 'Tippe, was nicht stimmt. Nach jeder Änderung probieren.',
  learnSummary: (name: string): string => `Lernen: ${name}`,
};
