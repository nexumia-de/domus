// German texts of Try a Swap; the keys and arguments of ../screens/spec/swap-strings.ts.
import type { Texts } from '../lang';
import type { swapStringsEn } from '../screens/spec/swap-strings';
import { decimal } from '../written';

const num = (n: number): string => decimal(String(n), 'de');

export const swapStringsDe: Texts<typeof swapStringsEn> = {
  banner: 'Du probierst einen Tausch aus. Nichts wird gespeichert.',
  bannerEmpty: 'Du probierst einen Tausch aus. Ändere eine Zeile, um die Zahlen zu sehen.',
  bannerCount: (n) =>
    `Du probierst einen Tausch aus. ${n === 1 ? '1 Zeile ist' : `${n} Zeilen sind`} geändert. Nichts wird gespeichert.`,
  reset: 'Zurücksetzen',
  resetAria: 'Zurücksetzen: alle Zeilen wie im gespeicherten Drink',
  changed: (was) => `Geändert, vorher ${was}`,
  changeLineAria: (amount, name) => `${name} ändern, ${amount}`,
  sheetTitle: (name) => `${name} ändern`,
  closeSheet: 'Schließen',
  amount: 'Menge',
  smaller: 'Weniger',
  larger: 'Mehr',
  amountHint: 'Zum Beispiel 45 ml, 1½ oz oder 2 Dashes.',
  understood: (text) => `= ${text}`,
  notUnderstood: (text, reason) =>
    `Nicht verstanden: ${text}. ${reason} Versuch es mit 45 ml, 1½ oz oder 2 Dashes.`,
  notPoured: 'Das ist keine Menge zum Einschenken.',
  amountRange: (min, max) => `Gib eine Menge von ${num(min)} bis ${num(max)} ein.`,
  topNote: 'Zum Auffüllen gehört hier keine Menge. Gib sie in der Zeile an.',
  ingredient: 'Zutat',
  now: (name) => `Jetzt: ${name}`,
  saved: (name) => `Gespeichert: ${name}`,
  selected: 'Gewählt',
  groups: {
    classRole: 'Gleiche Art und Rolle',
    class: 'Gleiche Art',
    role: 'Gleiche Rolle',
    near: 'Verwandt',
  },
  showMore: (n) => `${n} weitere zeigen`,
  showFewer: 'Weniger zeigen',
  searchLabel: 'Alle Zutaten durchsuchen',
  noMatch: 'Keine Zutat passt.',
  noOffers: 'Nach Rolle oder Art passt hier nichts Bekanntes. Durchsuche alle Zutaten.',
  roleless: 'Diese Zutat hat in den Daten keine Rolle.',
  resetLine: 'Zeile zurücksetzen',
  done: 'Fertig',
  toastReset: 'Tausch zurückgesetzt',
  toastLineReset: (name) => `${name} zurückgesetzt`,
  toastDropped: 'Tausch verworfen',
  figureChange: (before, after, delta) =>
    `Vorher ${before} → jetzt ${after}${delta ? ` (${delta})` : ''}`,
  points: 'Punkte',
  noChange: 'unverändert',
  volumeWas: (ml) => `vorher ${Math.round(ml)} ml`,
  compact: 'Balance jetzt',
  templateNow: (name, was) => `Passt jetzt zur Vorlage ${name}. Vorher: ${was ?? 'keine Vorlage'}.`,
  templateNone: (was) => `Passt jetzt zu keiner Vorlage. Vorher: ${was}.`,
  tryAria: 'Tauschen: bei diesem Drink etwas ausprobieren',
};
