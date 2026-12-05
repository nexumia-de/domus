// What the app says about when an ingredient goes into the pan: the stage in words, a second
// stage for a stew where it differs, and the table's short hint. Nothing for an ingredient the
// table has no stage for: never a guess. Pure: the words and the language come in.
import { addStageOf } from '@culina/engine';
import type { AddStageTable, Lang } from '@culina/engine';
import type { stagesStrings } from '../strings-classics';
import { ADD_STAGE_TABLE, ADD_STAGE_NOTES } from './table';

export interface StageText {
  /** "At the start, with the onions", with "in a stew: …" after it where a stew differs. */
  text: string;
  /** The table's hint for the entry, in the language; absent when it has none. */
  note?: string;
}

const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * @param parentOf - the id of the ingredient above an ingredient, undefined at the top.
 * @returns undefined when the table has no stage for the ingredient or what it stands for.
 */
export const stageText = (
  id: string,
  parentOf: (id: string) => string | undefined,
  texts: typeof stagesStrings,
  lang: Lang,
  table: AddStageTable = ADD_STAGE_TABLE,
): StageText | undefined => {
  const found = addStageOf(id, table, parentOf);
  if (found === undefined) return undefined;
  const words = texts.words[found.stage];
  const note = ADD_STAGE_NOTES.get(found.entry)?.[lang];
  return {
    text:
      found.stew === undefined
        ? words
        : `${words}; ${texts.stew(lowerFirst(texts.words[found.stew]))}`,
    ...(note === undefined ? {} : { note }),
  };
};
