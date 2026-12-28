// German texts of the variants; the keys and arguments of ../screens/spec/variant-strings.ts.
import type { Texts } from '../lang';
import type { variantStringsEn } from '../screens/spec/variant-strings';

const EVIDENCE: Record<string, string> = {
  verified: 'an einer Quelle geprüft',
  secondary: 'aus zweiter Hand',
  derived: 'aus anderen Zahlen abgeleitet',
  assumption: 'Annahme, ungeprüft',
};

export const variantStringsDe: Texts<typeof variantStringsEn> = {
  title: 'Varianten',
  intro: (template) =>
    `Ausgangspunkte nach der Vorlage ${template} mit einer anderen Art von Basis.`,
  start: (name) => `Abwandeln: ${name}`,
  startAria: (name, drink) =>
    `Abwandeln: ${name}, ausgehend von ${drink}: öffnet den Editor mit den Plätzen der Variante`,
  replaces: (names, note) =>
    note
      ? `Ersetzt ${names} durch eine Basis deiner Wahl: ${note}.`
      : `Ersetzt ${names} durch eine Basis deiner Wahl.`,
  replacesNothing: 'Der Platz der Basis bleibt offen, du füllst ihn.',
  keeps: (names) => `Übernimmt ${names}.`,
  caveat:
    'Das ist ein anderer Drink: Geschmack und Balance ändern sich. Die Werte werden neu berechnet, sobald du gewählt hast.',
  evidence: (kind) => `Verhältnisse der Variante: ${EVIDENCE[kind] ?? 'Grundlage nicht genannt'}.`,
  none: 'Dieser Drink passt zu einer Vorlage, für die es hier keine Variante gibt.',
  alcoholNone: 'ohne Alkohol',
  alcoholLow: 'wenig Alkohol',
  editorNote: (name) =>
    `Begonnen als ${name}: Die Basis wählst du selbst. Die Balance erscheint, sobald sie gefüllt ist.`,
};
