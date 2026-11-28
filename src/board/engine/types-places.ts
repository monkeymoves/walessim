/**
 * The board model: place visits (model/board/places/*.yaml, docs/design/v2-board.md section 9).
 * T1 and T2 reuse a v1 board whole; T3 is one hard choice. Split from types-content.ts.
 */
import type { gradeRhondda } from "../../engine/places";
import type { Condition, Effect } from "./types-content";
import type { BranchId, CouncilCode, Confidence, EventId, Grade, PlaceId, ProjectId, SourceId, Text } from "./types-model";

/** v1's Rhondda place board, as `gradeRhondda` takes it. Copied in at build from public/model.json. */
export type V1PlaceBoard = Parameters<typeof gradeRhondda>[0];

export interface PlaceOption {
  id: string;
  name: Text;
  gain: Text;
  loss: Text;
  branch?: BranchId;
  effects: Effect[];
  /** First match wins, judged on the visited council. */
  grades: { when: Condition[]; grade: Grade }[];
  default_grade: Grade;
}

/** A v1 curveball or card a T2 board's threads weigh, active on the board while `when` holds in the place's council. */
export interface PlaceReading {
  id: string;
  when: Condition[];
}

/** model/board/places/<id>.yaml. T1 and T2 reuse a v1 board whole; T3 is one hard choice. */
export interface PlaceDef {
  id: PlaceId;
  council: CouncilCode;
  template: "T1" | "T2" | "T3";
  name: Text;
  prompt: Text;
  why_hard: Text;
  offered_by: { projects?: ProjectId[]; events?: EventId[] };
  /** The project here whose effect the grade scales. */
  scales?: ProjectId;
  /** T1 and T2: which v1 board, and that board copied in at build. */
  v1_place?: "rhondda" | "bethesda";
  board?: V1PlaceBoard;
  /** T2: how the board reads v1's curveballs and cards a thread weighs, each named by its v1 id, as conditions in this council (places.ts). */
  reads?: { curveballs?: PlaceReading[]; cards?: PlaceReading[] };
  /** T3: two or three options. */
  options?: PlaceOption[];
  sources: SourceId[];
  confidence: Confidence;
}
