import { makeConsensusKey } from "./normalizers.mjs";

function chooseByWeight(values, sourceWeights) {
  const scored = new Map();

  for (const value of values) {
    if (value.value === undefined || value.value === null || value.value === "") continue;
    const key = String(value.value);
    const current = scored.get(key) ?? { value: value.value, score: 0, sources: [] };
    current.score += sourceWeights[value.source] ?? 0.5;
    current.sources.push(value.source);
    scored.set(key, current);
  }

  return [...scored.values()].sort((a, b) => b.score - a.score)[0]?.value ?? null;
}

function mergeMatch(group, sourceWeights) {
  const matches = group.matches;
  const sources = [...new Set(matches.map((match) => match.source))];
  const values = (field) => matches.map((match) => ({ source: match.source, value: match[field] }));
  const bestByWeight = [...matches].sort((a, b) => (sourceWeights[b.source] ?? 0.5) - (sourceWeights[a.source] ?? 0.5))[0];

  return {
    id: group.key,
    sources,
    confidence: Number(
      Math.min(
        1,
        sources.reduce((total, source) => total + (sourceWeights[source] ?? 0.5), 0) / 2,
      ).toFixed(2),
    ),
    name: chooseByWeight(values("name"), sourceWeights) || bestByWeight.name,
    eventName: chooseByWeight(values("eventName"), sourceWeights) || bestByWeight.eventName,
    stageName: chooseByWeight(values("stageName"), sourceWeights) || bestByWeight.stageName || "Unknown stage",
    stageType: chooseByWeight(values("stageType"), sourceWeights) || bestByWeight.stageType || "swiss",
    roundName: chooseByWeight(values("roundName"), sourceWeights) || bestByWeight.roundName || "",
    beginAt: chooseByWeight(values("beginAt"), sourceWeights) || bestByWeight.beginAt,
    status: chooseByWeight(values("status"), sourceWeights) || bestByWeight.status,
    matchType: chooseByWeight(values("matchType"), sourceWeights) || bestByWeight.matchType,
    teamA: bestByWeight.teamA,
    teamB: bestByWeight.teamB,
    scoreA: chooseByWeight(values("scoreA"), sourceWeights),
    scoreB: chooseByWeight(values("scoreB"), sourceWeights),
    winnerName: chooseByWeight(values("winnerName"), sourceWeights),
    providerMatches: matches.map((match) => ({
      source: match.source,
      sourceMatchId: match.sourceMatchId,
      name: match.name,
      stageName: match.stageName,
      roundName: match.roundName,
      status: match.status,
      beginAt: match.beginAt,
    })),
  };
}

function makeEventId(eventName) {
  return String(eventName || "Unknown event")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function makeStageId(eventName, stageName) {
  return `${makeEventId(eventName)}:${String(stageName || "Unknown stage")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

function getStageOrder(stageName, fallbackIndex) {
  const value = String(stageName || "").toLowerCase();
  const explicitNumber = value.match(/stage\s*(\d+)/)?.[1];

  if (explicitNumber) return Number(explicitNumber);
  if (value.includes("opening") || value.includes("challenger")) return 1;
  if (value.includes("elimination")) return 3;
  if (value.includes("playoff") || value.includes("quarter") || value.includes("semi") || value.includes("final")) return 4;
  if (value.includes("swiss")) return 2;

  return fallbackIndex;
}

export function buildEvents(matches) {
  const events = new Map();

  for (const match of matches) {
    const eventName = match.eventName || "Unknown event";
    const id = makeEventId(eventName);
    const event = events.get(id) ?? {
      id,
      name: eventName,
      matchCount: 0,
      completedMatchCount: 0,
      upcomingMatchCount: 0,
      runningMatchCount: 0,
      firstMatchAt: null,
      lastMatchAt: null,
    };

    event.matchCount += 1;
    if (match.status === "completed") event.completedMatchCount += 1;
    if (match.status === "upcoming") event.upcomingMatchCount += 1;
    if (match.status === "running") event.runningMatchCount += 1;

    if (match.beginAt) {
      if (!event.firstMatchAt || Date.parse(match.beginAt) < Date.parse(event.firstMatchAt)) {
        event.firstMatchAt = match.beginAt;
      }

      if (!event.lastMatchAt || Date.parse(match.beginAt) > Date.parse(event.lastMatchAt)) {
        event.lastMatchAt = match.beginAt;
      }
    }

    events.set(id, event);
  }

  return [...events.values()].sort((a, b) => b.matchCount - a.matchCount || a.name.localeCompare(b.name));
}

export function buildStages(matches) {
  const stages = new Map();

  for (const match of matches) {
    const eventName = match.eventName || "Unknown event";
    const stageName = match.stageName || "Unknown stage";
    const id = makeStageId(eventName, stageName);
    const stage = stages.get(id) ?? {
      id,
      eventId: makeEventId(eventName),
      eventName,
      name: stageName,
      stageType: match.stageType || "swiss",
      order: 99,
      matchCount: 0,
      completedMatchCount: 0,
      upcomingMatchCount: 0,
      runningMatchCount: 0,
      firstMatchAt: null,
      lastMatchAt: null,
    };

    stage.matchCount += 1;
    stage.stageType = stage.stageType === "playoff" || match.stageType === "playoff" ? "playoff" : "swiss";
    if (match.status === "completed") stage.completedMatchCount += 1;
    if (match.status === "upcoming") stage.upcomingMatchCount += 1;
    if (match.status === "running") stage.runningMatchCount += 1;

    if (match.beginAt) {
      if (!stage.firstMatchAt || Date.parse(match.beginAt) < Date.parse(stage.firstMatchAt)) {
        stage.firstMatchAt = match.beginAt;
      }

      if (!stage.lastMatchAt || Date.parse(match.beginAt) > Date.parse(stage.lastMatchAt)) {
        stage.lastMatchAt = match.beginAt;
      }
    }

    stages.set(id, stage);
  }

  return [...stages.values()]
    .map((stage, index) => ({ ...stage, order: getStageOrder(stage.name, index + 1) }))
    .sort((a, b) => a.eventName.localeCompare(b.eventName) || a.order - b.order || a.name.localeCompare(b.name));
}

export function buildConsensus(providerResults, sourceWeights) {
  const groups = new Map();

  for (const providerResult of providerResults) {
    const providerMatches = Array.isArray(providerResult?.matches) ? providerResult.matches : [];

    for (const match of providerMatches) {
      if (!match?.teamA?.normalizedName || !match?.teamB?.normalizedName) continue;

      const key = makeConsensusKey(match);
      const group = groups.get(key) ?? { key, matches: [] };
      group.matches.push(match);
      groups.set(key, group);
    }
  }

  const matches = [...groups.values()].flatMap((group) => {
    try {
      return [mergeMatch(group, sourceWeights)];
    } catch {
      return [];
    }
  });

  return matches.sort((a, b) => {
    const aTime = a.beginAt ? Date.parse(a.beginAt) : Number.MAX_SAFE_INTEGER;
    const bTime = b.beginAt ? Date.parse(b.beginAt) : Number.MAX_SAFE_INTEGER;

    return aTime - bTime;
  });
}
