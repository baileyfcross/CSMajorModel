import { getPossibleOutcomes } from "./outcomes";
import type { PickemRecommendations, TeamSimulationResult } from "../types/pickems";

export function getThreeZeroValue(result: TeamSimulationResult): number {
  return result.prob3_0 - result.probAdvance * 0.15;
}

export function getSuggestedPickSlot(result: TeamSimulationResult): string {
  const possible = getPossibleOutcomes(result.currentWins, result.currentLosses);
  const threeZeroValue = getThreeZeroValue(result);
  const safeAdvanceValue = result.probAdvance;
  const zeroThreeValue = result.prob0_3;

  if (possible.includes("3-0") && result.prob3_0 >= 0.18 && threeZeroValue >= 0.04) {
    return "3-0 candidate";
  }

  if (possible.includes("0-3") && zeroThreeValue >= 0.22 && zeroThreeValue > safeAdvanceValue) {
    return "0-3 candidate";
  }

  if (safeAdvanceValue >= 0.62) {
    return "Safe advance";
  }

  return "Risky / avoid";
}

export function buildRecommendations(results: TeamSimulationResult[]): PickemRecommendations {
  const canThreeZero = results.filter((result) =>
    getPossibleOutcomes(result.currentWins, result.currentLosses).includes("3-0"),
  );
  const canZeroThree = results.filter((result) =>
    getPossibleOutcomes(result.currentWins, result.currentLosses).includes("0-3"),
  );

  const bestThreeZero = [...canThreeZero]
    .sort((a, b) => getThreeZeroValue(b) - getThreeZeroValue(a) || b.prob3_0 - a.prob3_0)
    .slice(0, 2);
  const excludedSafeIds = new Set(bestThreeZero.map((result) => result.teamId));
  const safeAdvance = results
    .filter((result) => !excludedSafeIds.has(result.teamId) && result.probAdvance > 0)
    .sort((a, b) => b.probAdvance - a.probAdvance)
    .slice(0, 6);
  const bestZeroThree = [...canZeroThree].sort((a, b) => b.prob0_3 - a.prob0_3).slice(0, 2);
  const usedIds = new Set(
    [...bestThreeZero, ...safeAdvance, ...bestZeroThree].map((result) => result.teamId),
  );
  const riskyAvoid = results
    .filter((result) => !usedIds.has(result.teamId))
    .sort((a, b) => {
      const aClarity = Math.max(a.prob3_0, a.probAdvance, a.prob0_3);
      const bClarity = Math.max(b.prob3_0, b.probAdvance, b.prob0_3);

      return aClarity - bClarity;
    })
    .slice(0, 5);

  return { bestThreeZero, safeAdvance, bestZeroThree, riskyAvoid };
}
