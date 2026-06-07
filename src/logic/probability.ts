import type { MatchType, Team } from "../types/pickems";

export function calculateBo1WinProbability(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

export function convertBo1ToBo3Probability(p: number): number {
  return p * p + 2 * p * p * (1 - p);
}

export function getDefaultMatchType(wins: number, losses: number): MatchType {
  if (wins === 2 || losses === 2) {
    return "bo3";
  }

  return "bo1";
}

export function getMatchWinProbability(teamA: Team, teamB: Team, matchType: MatchType): number {
  const bo1Probability = calculateBo1WinProbability(teamA.rating, teamB.rating);

  return matchType === "bo3" ? convertBo1ToBo3Probability(bo1Probability) : bo1Probability;
}

export function simulateMatch(
  teamA: Team,
  teamB: Team,
  matchType: MatchType,
  rng: () => number = Math.random,
): Team {
  return rng() < getMatchWinProbability(teamA, teamB, matchType) ? teamA : teamB;
}
