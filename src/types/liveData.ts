import type { MatchType } from "./pickems";

export type LiveDataSource = "grid" | "pandascore" | "ggscore";

export type LiveProviderStatus = {
  source: LiveDataSource;
  configured: boolean;
  status: "ok" | "skipped" | "error";
  message: string;
  fetchedAt: string;
};

export type ConsensusTeam = {
  sourceTeamId: string;
  name: string;
  normalizedName: string;
};

export type ConsensusMatch = {
  id: string;
  sources: LiveDataSource[];
  confidence: number;
  name: string;
  eventName: string;
  stageName: string;
  stageType: "swiss" | "playoff";
  roundName: string;
  beginAt: string | null;
  status: "running" | "upcoming" | "completed" | "unknown";
  matchType: MatchType | "bo5" | "unknown";
  teamA: ConsensusTeam;
  teamB: ConsensusTeam;
  scoreA: number | null;
  scoreB: number | null;
  winnerName: string | null;
};

export type ConsensusEvent = {
  id: string;
  name: string;
  matchCount: number;
  completedMatchCount: number;
  upcomingMatchCount: number;
  runningMatchCount: number;
  firstMatchAt: string | null;
  lastMatchAt: string | null;
};

export type ConsensusStage = {
  id: string;
  eventId: string;
  eventName: string;
  name: string;
  stageType: "swiss" | "playoff";
  order: number;
  matchCount: number;
  completedMatchCount: number;
  upcomingMatchCount: number;
  runningMatchCount: number;
  firstMatchAt: string | null;
  lastMatchAt: string | null;
};

export type LiveDataResponse = {
  fetchedAt: string;
  sourceWeights: Record<LiveDataSource, number>;
  providerStatus: LiveProviderStatus[];
  events: ConsensusEvent[];
  stages: ConsensusStage[];
  matches: ConsensusMatch[];
};
