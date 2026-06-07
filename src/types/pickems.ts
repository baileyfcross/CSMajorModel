export type MatchType = "bo1" | "bo3";

export type Team = {
  id: string;
  name: string;
  rating: number;
  wins: number;
  losses: number;
  previousOpponents: string[];
};

export type KnownMatchup = {
  id: string;
  teamAId: string;
  teamBId: string;
  matchType: MatchType;
};

export type FinalRecord = "3-0" | "3-1" | "3-2" | "0-3" | "1-3" | "2-3";

export type TeamSimulationResult = {
  teamId: string;
  teamName: string;
  currentWins: number;
  currentLosses: number;
  prob3_0: number;
  prob3_1: number;
  prob3_2: number;
  prob0_3: number;
  prob1_3: number;
  prob2_3: number;
  probAdvance: number;
  mostLikelyRecord: FinalRecord;
  mostLikelyProbability: number;
  suggestedPickSlot: string;
};

export type PickemRecommendations = {
  bestThreeZero: TeamSimulationResult[];
  safeAdvance: TeamSimulationResult[];
  bestZeroThree: TeamSimulationResult[];
  riskyAvoid: TeamSimulationResult[];
};

export type RecordPoolKey =
  | "0-0"
  | "1-0"
  | "0-1"
  | "2-0"
  | "1-1"
  | "0-2"
  | "3-0"
  | "2-1"
  | "1-2"
  | "0-3"
  | "3-1"
  | "2-2"
  | "1-3"
  | "3-2"
  | "2-3";
