// The add-stage table (data/add-stages.json): when an ingredient goes into a pan or pot. The
// project's own judgement, written by an AI model and read once more by another agent
// (docs/add-stages.md); part of the bundle, nothing is fetched.
import type { AddStage, AddStageTable } from '@culina/engine';
import file from '../../data/add-stages.json';

/** One entry as the file has it; `why` stands where there is no stage. */
export interface AddStageRow {
  id: string;
  /** The catalogue's English name, a reading aid of the file. */
  name: string;
  stage?: AddStage;
  stew?: AddStage;
  note?: { en: string; de: string };
  why?: string;
}

export const ADD_STAGE_ROWS: readonly AddStageRow[] = file.entries as readonly AddStageRow[];

/** The shipped table as the engine reads it. */
export const ADD_STAGE_TABLE: AddStageTable = new Map(
  ADD_STAGE_ROWS.map((row) => [
    row.id,
    {
      ...(row.stage === undefined ? {} : { stage: row.stage }),
      ...(row.stew === undefined ? {} : { stew: row.stew }),
    },
  ]),
);

/** The short hint of an entry, in both languages. */
export const ADD_STAGE_NOTES: ReadonlyMap<string, { en: string; de: string }> = new Map(
  ADD_STAGE_ROWS.flatMap((row) => (row.note === undefined ? [] : [[row.id, row.note] as const])),
);
