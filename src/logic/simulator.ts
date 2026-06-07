import { getSuggestedPickSlot } from "./recommendations";
import { FINAL_RECORDS, getFinalRecord, getPossibleOutcomes } from "./outcomes";
import { calculateBo1WinProbability, getDefaultMatchType, simulateMatch } from "./probability";
import { generateSwissPairings } from "./swissPairing";
import type { FinalRecord, KnownMatchup, Team, TeamSimulationResult } from "../types/pickems";

type MutableTeam = Team;
type FinalCounts = Record<FinalRecord, number>;

function cloneTeams(teams: Team[]): MutableTeam[] {
  return teams.map((team) => ({
    ...team,
    wins: clampRecordValue(team.wins),
    losses: clampRecordValue(team.losses),
    previousOpponents: [...new Set(team.previousOpponents)],
  }));
}

function clampRecordValue(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(3, Math.round(value)));
}

function createEmptyCounts(): FinalCounts {
  return {
    "3-0": 0,
    "3-1": 0,
    "3-2": 0,
    "0-3": 0,
    "1-3": 0,
    "2-3": 0,
  };
}

function applyMatchResult(teamA: MutableTeam, teamB: MutableTeam, winner: MutableTeam): void {
  const loser = winner.id === teamA.id ? teamB : teamA;

  winner.wins += 1;
  loser.losses += 1;

  if (!winner.previousOpponents.includes(loser.id)) {
    winner.previousOpponents.push(loser.id);
  }

  if (!loser.previousOpponents.includes(winner.id)) {
    loser.previousOpponents.push(winner.id);
  }
}

function applyKnownMatchups(
  teamsById: Map<string, MutableTeam>,
  knownMatchups: KnownMatchup[],
  rng: () => number,
): void {
  const usedTeams = new Set<string>();

  for (const matchup of knownMatchups) {
    const teamA = teamsById.get(matchup.teamAId);
    const teamB = teamsById.get(matchup.teamBId);

    if (!teamA || !teamB || teamA.id === teamB.id) continue;
    if (usedTeams.has(teamA.id) || usedTeams.has(teamB.id)) continue;
    if (teamA.wins >= 3 || teamA.losses >= 3 || teamB.wins >= 3 || teamB.losses >= 3) continue;

    const winner = simulateMatch(teamA, teamB, matchup.matchType, rng) as MutableTeam;
    applyMatchResult(teamA, teamB, winner);
    usedTeams.add(teamA.id);
    usedTeams.add(teamB.id);
  }
}

function getActiveTeams(teams: MutableTeam[]): MutableTeam[] {
  return teams.filter((team) => team.wins < 3 && team.losses < 3);
}

function finishStrandedTeam(team: MutableTeam, averageRating: number, rng: () => number): void {
  while (team.wins < 3 && team.losses < 3) {
    const matchType = getDefaultMatchType(team.wins, team.losses);
    const bo1Probability = calculateBo1WinProbability(team.rating, averageRating);
    const adjustedProbability =
      matchType === "bo3" ? bo1Probability * bo1Probability + 2 * bo1Probability * bo1Probability * (1 - bo1Probability) : bo1Probability;

    if (rng() < adjustedProbability) {
      team.wins += 1;
    } else {
      team.losses += 1;
    }
  }
}

function simulateTournamentOnce(teams: Team[], knownMatchups: KnownMatchup[], rng: () => number): Map<string, FinalRecord> {
  const simTeams = cloneTeams(teams);
  const teamsById = new Map(simTeams.map((team) => [team.id, team]));
  const averageRating = simTeams.reduce((sum, team) => sum + team.rating, 0) / Math.max(simTeams.length, 1);

  applyKnownMatchups(teamsById, knownMatchups, rng);

  let guard = 0;
  while (getActiveTeams(simTeams).length > 0 && guard < 8) {
    const pairings = generateSwissPairings(getActiveTeams(simTeams));

    if (pairings.length === 0) {
      for (const team of getActiveTeams(simTeams)) {
        finishStrandedTeam(team, averageRating, rng);
      }
      break;
    }

    for (const pairing of pairings) {
      const teamA = teamsById.get(pairing.teamA.id);
      const teamB = teamsById.get(pairing.teamB.id);

      if (!teamA || !teamB) continue;
      if (teamA.wins >= 3 || teamA.losses >= 3 || teamB.wins >= 3 || teamB.losses >= 3) continue;

      const winner = simulateMatch(teamA, teamB, pairing.matchType, rng) as MutableTeam;
      applyMatchResult(teamA, teamB, winner);
    }

    guard += 1;
  }

  for (const team of getActiveTeams(simTeams)) {
    finishStrandedTeam(team, averageRating, rng);
  }

  const finalRecords = new Map<string, FinalRecord>();

  for (const team of simTeams) {
    const finalRecord = getFinalRecord(team.wins, team.losses);

    if (finalRecord) {
      finalRecords.set(team.id, finalRecord);
    }
  }

  return finalRecords;
}

function probabilityFor(count: number, simulationCount: number): number {
  return simulationCount === 0 ? 0 : count / simulationCount;
}

function countTotal(counts: FinalCounts): number {
  return FINAL_RECORDS.reduce((total, record) => total + counts[record], 0);
}

function getMostLikelyRecord(counts: FinalCounts): { record: FinalRecord; count: number } {
  return FINAL_RECORDS.map((record) => ({ record, count: counts[record] })).sort((a, b) => b.count - a.count)[0];
}

export function runSwissSimulation(
  teams: Team[],
  knownMatchups: KnownMatchup[],
  simulationCount: number,
  rng: () => number = Math.random,
): TeamSimulationResult[] {
  const safeSimulationCount = Math.max(1, Math.round(simulationCount));
  const countsByTeamId = new Map<string, FinalCounts>();

  for (const team of teams) {
    countsByTeamId.set(team.id, createEmptyCounts());
  }

  for (let i = 0; i < safeSimulationCount; i += 1) {
    const finalRecords = simulateTournamentOnce(teams, knownMatchups, rng);

    for (const [teamId, finalRecord] of finalRecords) {
      countsByTeamId.get(teamId)![finalRecord] += 1;
    }
  }

  return teams.map((team) => {
    const counts = countsByTeamId.get(team.id) ?? createEmptyCounts();
    const possibleOutcomes = getPossibleOutcomes(team.wins, team.losses);
    const adjustedCounts = { ...counts };

    for (const record of FINAL_RECORDS) {
      if (!possibleOutcomes.includes(record)) {
        adjustedCounts[record] = 0;
      }
    }

    const probabilityDenominator = Math.max(1, countTotal(adjustedCounts));
    const mostLikely = getMostLikelyRecord(adjustedCounts);
    const result: TeamSimulationResult = {
      teamId: team.id,
      teamName: team.name,
      currentWins: team.wins,
      currentLosses: team.losses,
      prob3_0: probabilityFor(adjustedCounts["3-0"], probabilityDenominator),
      prob3_1: probabilityFor(adjustedCounts["3-1"], probabilityDenominator),
      prob3_2: probabilityFor(adjustedCounts["3-2"], probabilityDenominator),
      prob0_3: probabilityFor(adjustedCounts["0-3"], probabilityDenominator),
      prob1_3: probabilityFor(adjustedCounts["1-3"], probabilityDenominator),
      prob2_3: probabilityFor(adjustedCounts["2-3"], probabilityDenominator),
      probAdvance: 0,
      mostLikelyRecord: mostLikely.record,
      mostLikelyProbability: probabilityFor(mostLikely.count, probabilityDenominator),
      suggestedPickSlot: "",
    };

    result.probAdvance = result.prob3_0 + result.prob3_1 + result.prob3_2;
    result.suggestedPickSlot = getSuggestedPickSlot(result);

    return result;
  });
}
