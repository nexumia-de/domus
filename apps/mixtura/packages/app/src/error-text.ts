// Why a write failed, in the app's language: the store's own words are English, German words come
// from the kind of the error (store/errors.ts).
import { strings } from './strings';
import { toStoreError } from './store';

export function reasonOf(error: unknown): string {
  const known = toStoreError(error);
  return strings.storage.failure(known.kind, known.message, known.details.join(', '));
}
