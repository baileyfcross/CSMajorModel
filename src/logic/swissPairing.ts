import { getDefaultMatchType } from "./probability";
import type { MatchType, Team } from "../types/pickems";

export type GeneratedPairing = {
  teamA: Team;
  teamB: Team;
  matchType: MatchType;
};

export function groupTeamsByRecord(teams: Team[]): Record<string, Team[]> {
  const groups: Record<string, Team[]> = {};

  for (const team of teams) {
    if (team.wins >= 3 || team.losses >= 3) continue;

    const key = `${team.wins}-${team.losses}`;

    if (!groups[key]) {
      groups[key] = [];
    }

    groups[key].push(team);
  }

  return groups;
}

export function generatePairingsForGroup(group: Team[]): [Team, Team][] {
  const sorted = [...group].sort((a, b) => b.rating - a.rating);
  const pairings: [Team, Team][] = [];

  while (sorted.length >= 2) {
    const teamA = sorted.shift()!;
    let opponentIndex = sorted.findIndex((teamB) => !teamA.previousOpponents.includes(teamB.id));

    if (opponentIndex === -1) {
      opponentIndex = sorted.length - 1;
    }

    const teamB = sorted.splice(opponentIndex, 1)[0];
    pairings.push([teamA, teamB]);
  }

  return pairings;
}

const POOL_ORDER = ["2-2", "2-1", "1-2", "2-0", "0-2", "1-1", "1-0", "0-1", "0-0"];

function recordDistance(teamA: Team, teamB: Team): number {
  return Math.abs(teamA.wins - teamB.wins) + Math.abs(teamA.losses - teamB.losses);
}

function toGeneratedPairing(teamA: Team, teamB: Team): GeneratedPairing {
  return {
    teamA,
    teamB,
    matchType: getDefaultMatchType(Math.max(teamA.wins, teamB.wins), Math.max(teamA.losses, teamB.losses)),
  };
}

export function generateSwissPairings(teams: Team[]): GeneratedPairing[] {
  const groups = groupTeamsByRecord(teams);
  const pairings: GeneratedPairing[] = [];
  const leftovers: Team[] = [];
  const keys = Object.keys(groups).sort((a, b) => {
    const aIndex = POOL_ORDER.indexOf(a);
    const bIndex = POOL_ORDER.indexOf(b);

    return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
  });

  for (const key of keys) {
    const sorted = [...groups[key]].sort((a, b) => b.rating - a.rating);

    if (sorted.length % 2 === 1) {
      leftovers.push(sorted.pop()!);
    }

    for (const [teamA, teamB] of generatePairingsForGroup(sorted)) {
      pairings.push(toGeneratedPairing(teamA, teamB));
    }
  }

  const remaining = leftovers.sort((a, b) => b.rating - a.rating);

  while (remaining.length >= 2) {
    const teamA = remaining.shift()!;
    let opponentIndex = remaining.findIndex(
      (teamB) => !teamA.previousOpponents.includes(teamB.id) && recordDistance(teamA, teamB) <= 2,
    );

    if (opponentIndex === -1) {
      opponentIndex = remaining
        .map((team, index) => ({ index, distance: recordDistance(teamA, team) }))
        .sort((a, b) => a.distance - b.distance || remaining[b.index].rating - remaining[a.index].rating)[0].index;
    }

    const teamB = remaining.splice(opponentIndex, 1)[0];
    pairings.push(toGeneratedPairing(teamA, teamB));
  }

  return pairings;
}
