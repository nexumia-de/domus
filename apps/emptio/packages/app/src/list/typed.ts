// What the add field and the amount beside it say together, the same in the web app and the native
// one (docs/behaviour.md#the-list).
import { splitAmount, type TypedEntry } from '@emptio/engine';

export interface AmountField {
  text: string;
  /** A person wrote or cleared it; otherwise it shows the amount read from the add field. */
  own: boolean;
}

/**
 * The entry that Add makes. The amount in front of the name is read into the amount field until a
 * person changes that: another amount there replaces the one read, and an emptied field says that
 * it was no amount, so the name stays as typed.
 */
export function typedEntry(
  typed: string,
  field: AmountField,
  entries: readonly { name: string }[],
): TypedEntry {
  const amount = field.text.trim();
  if (field.own && amount === '') return { name: typed.trim() };
  const read = splitAmount(
    typed,
    entries.map((entry) => entry.name),
  );
  return field.own ? { name: read.name, amount } : read;
}
