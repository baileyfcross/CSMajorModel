function compact(value) {
  return typeof value === "string" ? value.trim() : "";
}

function normalizeName(value) {
  return compact(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function inferStatus(rawStatus, beginAt) {
  const status = compact(rawStatus).toLowerCase();

  if (["running", "live", "in_progress", "started"].includes(status)) return "running";
  if (["finished", "completed", "past", "ended"].includes(status)) return "completed";
  if (["not_started", "upcoming", "scheduled"].includes(status)) return "upcoming";

  if (beginAt && Number.isFinite(Date.parse(beginAt))) {
    return Date.parse(beginAt) > Date.now() ? "upcoming" : "unknown";
  }

  return "unknown";
}

function inferMatchType(rawValue) {
  const value = compact(String(rawValue ?? "")).toLowerCase();

  if (value.includes("5")) return "bo5";
  if (value.includes("3")) return "bo3";
  if (value.includes("1")) return "bo1";

  return "unknown";
}

function normalizeStageName(...values) {
  const combined = values.map(compact).filter(Boolean).join(" ");
  const lower = combined.toLowerCase();

  if (lower.includes("playoff") || lower.includes("quarter") || lower.includes("semi") || lower.includes("final")) return "Stage 4 - Playoffs";
  if (lower.includes("stage 3") || lower.includes("elimination stage")) return "Stage 3";
  if (lower.includes("stage 2") || lower.includes("opening stage")) return "Stage 2";
  if (lower.includes("stage 1") || lower.includes("challenger")) return "Stage 1";
  if (lower.includes("swiss")) return "Swiss Stage";

  return compact(values.find((value) => compact(value))) || "Unknown stage";
}

function inferStageType(stageName, roundName) {
  const value = `${stageName || ""} ${roundName || ""}`.toLowerCase();

  if (value.includes("playoff") || value.includes("quarter") || value.includes("semi") || value.includes("final")) {
    return "playoff";
  }

  return "swiss";
}

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function toNumber(value) {
  const numberValue = Number(value);

  return Number.isFinite(numberValue) ? numberValue : null;
}

function inferWinnerName(teamA, teamB, scoreA, scoreB, rawWinner) {
  const winnerName = compact(rawWinner?.name || rawWinner?.team?.name || rawWinner?.winner?.name || rawWinner);

  if (winnerName) return winnerName;
  if (scoreA !== null && scoreB !== null && scoreA !== scoreB) return scoreA > scoreB ? teamA.name : teamB.name;

  return null;
}

function normalizeTeam(source, rawTeam, fallbackName) {
  const name = compact(
    firstDefined(rawTeam?.name, rawTeam?.acronym, rawTeam?.title, rawTeam?.team?.name, fallbackName),
  );

  return {
    sourceTeamId: String(firstDefined(rawTeam?.id, rawTeam?.team_id, rawTeam?.slug, normalizeName(name)) ?? ""),
    name,
    normalizedName: normalizeName(name),
  };
}

export function normalizePandaScoreMatch(rawMatch) {
  const opponents = Array.isArray(rawMatch.opponents) ? rawMatch.opponents : [];
  const teamA = normalizeTeam("pandascore", opponents[0]?.opponent ?? rawMatch.team_a, "TBD");
  const teamB = normalizeTeam("pandascore", opponents[1]?.opponent ?? rawMatch.team_b, "TBD");
  const games = Array.isArray(rawMatch.games) ? rawMatch.games : [];
  const scoreA = games.filter((game) => game.winner?.id === opponents[0]?.opponent?.id).length || null;
  const scoreB = games.filter((game) => game.winner?.id === opponents[1]?.opponent?.id).length || null;
  const stageName = normalizeStageName(rawMatch.tournament?.name, rawMatch.name);
  const roundName = compact(firstDefined(rawMatch.round?.name, rawMatch.name));

  return {
    source: "pandascore",
    sourceMatchId: String(rawMatch.id ?? rawMatch.slug ?? `${teamA.normalizedName}-${teamB.normalizedName}`),
    name: compact(rawMatch.name) || `${teamA.name} vs ${teamB.name}`,
    eventName: compact(rawMatch.league?.name || rawMatch.serie?.full_name || rawMatch.tournament?.name),
    stageName,
    stageType: inferStageType(stageName, roundName),
    roundName,
    beginAt: firstDefined(rawMatch.begin_at, rawMatch.scheduled_at),
    status: inferStatus(rawMatch.status, firstDefined(rawMatch.begin_at, rawMatch.scheduled_at)),
    matchType: inferMatchType(firstDefined(rawMatch.number_of_games, rawMatch.match_type, rawMatch.name)),
    teamA,
    teamB,
    scoreA,
    scoreB,
    winnerName: inferWinnerName(teamA, teamB, scoreA, scoreB, rawMatch.winner),
    raw: rawMatch,
  };
}

export function normalizeGgScoreMatch(rawMatch) {
  const teamA = normalizeTeam("ggscore", firstDefined(rawMatch.team1, rawMatch.team_a, rawMatch.home_team), "TBD");
  const teamB = normalizeTeam("ggscore", firstDefined(rawMatch.team2, rawMatch.team_b, rawMatch.away_team), "TBD");
  const scoreA = toNumber(firstDefined(rawMatch.team1_score, rawMatch.score1, rawMatch.home_score, rawMatch.team_a_score));
  const scoreB = toNumber(firstDefined(rawMatch.team2_score, rawMatch.score2, rawMatch.away_score, rawMatch.team_b_score));
  const stageName = normalizeStageName(rawMatch.stage?.name, rawMatch.stage_name, rawMatch.round, rawMatch.name);
  const roundName = compact(firstDefined(rawMatch.round?.name, rawMatch.round_name, rawMatch.round, rawMatch.name));

  return {
    source: "ggscore",
    sourceMatchId: String(rawMatch.id ?? rawMatch.hltv_id ?? `${teamA.normalizedName}-${teamB.normalizedName}`),
    name: compact(rawMatch.name) || `${teamA.name} vs ${teamB.name}`,
    eventName: compact(firstDefined(rawMatch.event?.name, rawMatch.event?.title, rawMatch.event_name, rawMatch.tournament)),
    stageName,
    stageType: inferStageType(stageName, roundName),
    roundName,
    beginAt: firstDefined(rawMatch.played_at, rawMatch.starts_at, rawMatch.date, rawMatch.begin_at),
    status: inferStatus(rawMatch.status, firstDefined(rawMatch.played_at, rawMatch.starts_at, rawMatch.date, rawMatch.begin_at)),
    matchType: inferMatchType(firstDefined(rawMatch.match_kind, rawMatch.format, rawMatch.type)),
    teamA,
    teamB,
    scoreA,
    scoreB,
    winnerName: inferWinnerName(teamA, teamB, scoreA, scoreB, firstDefined(rawMatch.winner, rawMatch.winner_team)),
    raw: rawMatch,
  };
}

export function normalizeGridMatch(rawMatch) {
  const competitors = rawMatch.competitors || rawMatch.teams || rawMatch.participants || [];
  const teamA = normalizeTeam("grid", competitors[0] ?? rawMatch.teamA ?? rawMatch.team_a, "TBD");
  const teamB = normalizeTeam("grid", competitors[1] ?? rawMatch.teamB ?? rawMatch.team_b, "TBD");
  const scoreA = toNumber(firstDefined(rawMatch.scoreA, rawMatch.teamAScore, rawMatch.homeScore));
  const scoreB = toNumber(firstDefined(rawMatch.scoreB, rawMatch.teamBScore, rawMatch.awayScore));
  const stageName = normalizeStageName(rawMatch.stage?.name, rawMatch.stageName, rawMatch.round?.name, rawMatch.name);
  const roundName = compact(firstDefined(rawMatch.round?.name, rawMatch.roundName, rawMatch.name));

  return {
    source: "grid",
    sourceMatchId: String(rawMatch.id ?? rawMatch.seriesId ?? rawMatch.matchId ?? `${teamA.normalizedName}-${teamB.normalizedName}`),
    name: compact(rawMatch.name) || `${teamA.name} vs ${teamB.name}`,
    eventName: compact(rawMatch.tournament?.name || rawMatch.event?.name || rawMatch.competition?.name),
    stageName,
    stageType: inferStageType(stageName, roundName),
    roundName,
    beginAt: firstDefined(rawMatch.startTime, rawMatch.startDate, rawMatch.beginAt, rawMatch.scheduledAt),
    status: inferStatus(firstDefined(rawMatch.status, rawMatch.state), firstDefined(rawMatch.startTime, rawMatch.startDate)),
    matchType: inferMatchType(firstDefined(rawMatch.format, rawMatch.bestOf, rawMatch.matchType)),
    teamA,
    teamB,
    scoreA,
    scoreB,
    winnerName: inferWinnerName(teamA, teamB, scoreA, scoreB, firstDefined(rawMatch.winner, rawMatch.winnerTeam)),
    raw: rawMatch,
  };
}

export function makeConsensusKey(match) {
  const teams = [match.teamA.normalizedName, match.teamB.normalizedName].sort().join("-vs-");
  const event = normalizeName(match.eventName || "unknown-event");
  const stage = normalizeName(match.stageName || "unknown-stage");
  const day = match.beginAt && Number.isFinite(Date.parse(match.beginAt)) ? new Date(match.beginAt).toISOString().slice(0, 10) : "unknown-day";

  return `${event}:${stage}:${day}:${teams}`;
}
