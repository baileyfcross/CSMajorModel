import type { FinalRecord } from "../types/pickems";

export const FINAL_RECORDS: FinalRecord[] = ["3-0", "3-1", "3-2", "0-3", "1-3", "2-3"];

export function getPossibleOutcomes(wins: number, losses: number): FinalRecord[] {
  if (wins === 3 && losses === 0) return ["3-0"];
  if (wins === 3 && losses === 1) return ["3-1"];
  if (wins === 3 && losses === 2) return ["3-2"];
  if (wins === 0 && losses === 3) return ["0-3"];
  if (wins === 1 && losses === 3) return ["1-3"];
  if (wins === 2 && losses === 3) return ["2-3"];
  if (wins === 0 && losses === 0) return ["3-0", "3-1", "3-2", "0-3", "1-3", "2-3"];
  if (wins === 1 && losses === 0) return ["3-0", "3-1", "3-2", "1-3", "2-3"];
  if (wins === 0 && losses === 1) return ["3-1", "3-2", "0-3", "1-3", "2-3"];
  if (wins === 2 && losses === 0) return ["3-0", "3-1", "3-2", "2-3"];
  if (wins === 1 && losses === 1) return ["3-1", "3-2", "1-3", "2-3"];
  if (wins === 0 && losses === 2) return ["3-2", "0-3", "1-3"];
  if (wins === 2 && losses === 1) return ["3-1", "3-2", "2-3"];
  if (wins === 1 && losses === 2) return ["3-2", "1-3"];
  if (wins === 2 && losses === 2) return ["3-2", "2-3"];

  return [];
}

export function getFinalRecord(wins: number, losses: number): FinalRecord | null {
  if (wins === 3 && losses === 0) return "3-0";
  if (wins === 3 && losses === 1) return "3-1";
  if (wins === 3 && losses === 2) return "3-2";
  if (wins === 0 && losses === 3) return "0-3";
  if (wins === 1 && losses === 3) return "1-3";
  if (wins === 2 && losses === 3) return "2-3";

  return null;
}
