// A length of time in the words of the cooking mode: "45 min", "1 h 15 min", "30 s".
import { strings } from '../strings';

const t = strings.cooktools;

/** @param seconds - A length of time; whole minutes are shown, rounded up from 30 s. */
export const timeWords = (seconds: number): string => {
  if (seconds < 60) return t.secondsOnly(Math.round(seconds));
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return t.minutesOnly(minutes);
  return t.hoursMinutes(Math.floor(minutes / 60), minutes % 60);
};
