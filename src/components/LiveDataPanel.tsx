import { DownloadCloud, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { fetchLiveData } from "../services/liveData";
import type { ConsensusMatch, LiveDataResponse } from "../types/liveData";
import type { KnownMatchup, MatchType, Team } from "../types/pickems";

type LiveDataPanelProps = {
  teams: Team[];
  onTeamsChange: (teams: Team[]) => void;
  onMatchupsChange: (matchups: KnownMatchup[]) => void;
  onResultsClear: () => void;
};

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function toMatchType(matchType: ConsensusMatch["matchType"]): MatchType {
  return matchType === "bo3" ? "bo3" : "bo1";
}

function formatSourceStatus(response: LiveDataResponse | null): string {
  if (!response) return "No API data loaded yet.";

  return (response.providerStatus ?? []).map((status) => `${status.source}: ${status.status}`).join(" | ");
}

function makeEventId(eventName: string): string {
  return normalizeName(eventName || "Unknown event");
}

function makeStageId(eventName: string, stageName: string): string {
  return `${makeEventId(eventName)}:${normalizeName(stageName || "Unknown stage")}`;
}

function isFinishedMatch(match: ConsensusMatch): boolean {
  if (match.status !== "completed") return false;
  if (!match.teamA.name || !match.teamB.name || match.teamA.name === "TBD" || match.teamB.name === "TBD") return false;

  return Boolean(match.winnerName) || (match.scoreA !== null && match.scoreB !== null && match.scoreA !== match.scoreB);
}

function getWinnerName(match: ConsensusMatch): string | null {
  if (match.winnerName) return match.winnerName;
  if (match.scoreA !== null && match.scoreB !== null && match.scoreA !== match.scoreB) {
    return match.scoreA > match.scoreB ? match.teamA.name : match.teamB.name;
  }

  return null;
}

function getTeamNamesFromMatches(matches: ConsensusMatch[]): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  for (const match of matches) {
    for (const name of [match.teamA.name, match.teamB.name]) {
      if (!name || name === "TBD") continue;
      if (!seen.has(name)) {
        seen.add(name);
        names.push(name);
      }
    }
  }

  return names;
}

function calculateSwissRecords(matches: ConsensusMatch[]): Map<string, { wins: number; losses: number; previousOpponents: Set<string> }> {
  const records = new Map<string, { wins: number; losses: number; previousOpponents: Set<string> }>();

  for (const name of getTeamNamesFromMatches(matches)) {
    records.set(name, { wins: 0, losses: 0, previousOpponents: new Set<string>() });
  }

  for (const match of matches.filter(isFinishedMatch)) {
    const winnerName = getWinnerName(match);
    if (!winnerName) continue;

    const loserName = winnerName === match.teamA.name ? match.teamB.name : match.teamA.name;
    const winnerRecord = records.get(winnerName);
    const loserRecord = records.get(loserName);

    if (!winnerRecord || !loserRecord) continue;
    if (winnerRecord.wins < 3 && winnerRecord.losses < 3) winnerRecord.wins += 1;
    if (loserRecord.wins < 3 && loserRecord.losses < 3) loserRecord.losses += 1;
  }

  return records;
}

function getStageParticipantNames(
  selectedStageId: string,
  selectedStageMatches: ConsensusMatch[],
  allMatches: ConsensusMatch[],
  stages: LiveDataResponse["stages"],
): string[] {
  const selectedStage = stages.find((stage) => stage.id === selectedStageId);
  const names = getTeamNamesFromMatches(selectedStageMatches);

  if (!selectedStage || names.length >= 16 || selectedStage.order <= 1) {
    return names.slice(0, 16);
  }

  const previousStages = stages
    .filter((stage) => stage.eventId === selectedStage.eventId && stage.order < selectedStage.order && stage.stageType === "swiss")
    .sort((a, b) => b.order - a.order);

  for (const previousStage of previousStages) {
    const previousMatches = allMatches.filter(
      (match) => makeStageId(match.eventName || "Unknown event", match.stageName || "Unknown stage") === previousStage.id,
    );
    const previousRecords = calculateSwissRecords(previousMatches);
    const advancers = [...previousRecords.entries()]
      .filter(([, record]) => record.wins >= 3)
      .map(([name]) => name);

    for (const name of advancers) {
      if (!names.includes(name)) {
        names.push(name);
      }
    }

    if (names.length >= 16) break;
  }

  return names.slice(0, 16);
}

function deriveStageState(matches: ConsensusMatch[], currentTeams: Team[], participantNames: string[]): { teams: Team[]; matchups: KnownMatchup[] } {
  const selectedNames = participantNames.slice(0, 16);
  const nameToSlotId = new Map(selectedNames.map((name, index) => [name, currentTeams[index]?.id ?? `slot-${index + 1}`]));
  const records = new Map(
    selectedNames.map((name) => [
      name,
      {
        wins: 0,
        losses: 0,
        previousOpponents: new Set<string>(),
      },
    ]),
  );

  for (const match of matches.filter(isFinishedMatch)) {
    const winnerName = getWinnerName(match);
    if (!winnerName) continue;

    const loserName = winnerName === match.teamA.name ? match.teamB.name : match.teamA.name;
    const winnerRecord = records.get(winnerName);
    const loserRecord = records.get(loserName);
    const winnerId = nameToSlotId.get(winnerName);
    const loserId = nameToSlotId.get(loserName);

    if (!winnerRecord || !loserRecord || !winnerId || !loserId) continue;
    if (winnerRecord.wins < 3 && winnerRecord.losses < 3) winnerRecord.wins += 1;
    if (loserRecord.wins < 3 && loserRecord.losses < 3) loserRecord.losses += 1;
    winnerRecord.previousOpponents.add(loserId);
    loserRecord.previousOpponents.add(winnerId);
  }

  const nextTeams = currentTeams.map((team, index) => {
    const name = selectedNames[index] ?? "";
    const record = name ? records.get(name) : null;

    return {
      ...team,
      name,
      rating: team.rating || 1500,
      wins: record?.wins ?? 0,
      losses: record?.losses ?? 0,
      previousOpponents: record ? [...record.previousOpponents] : [],
    };
  });

  const importedMatchups = matches
    .filter((match) => match.status !== "completed")
    .map((match) => {
      const teamAId = nameToSlotId.get(match.teamA.name);
      const teamBId = nameToSlotId.get(match.teamB.name);

      if (!teamAId || !teamBId || teamAId === teamBId) return null;

      return {
        id: `live-${match.id}`,
        teamAId,
        teamBId,
        matchType: toMatchType(match.matchType),
      };
    })
    .filter((matchup): matchup is KnownMatchup => Boolean(matchup));

  return { teams: nextTeams, matchups: importedMatchups };
}

export function LiveDataPanel({ teams, onTeamsChange, onMatchupsChange, onResultsClear }: LiveDataPanelProps) {
  const [eventQuery, setEventQuery] = useState("");
  const [response, setResponse] = useState<LiveDataResponse | null>(null);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [selectedStageId, setSelectedStageId] = useState("");
  const [selectedMatchIds, setSelectedMatchIds] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const teamByNormalizedName = useMemo(() => new Map(teams.map((team) => [normalizeName(team.name), team])), [teams]);
  const liveEvents = response?.events ?? [];
  const liveStages = response?.stages ?? [];
  const liveMatches = response?.matches ?? [];

  async function handleFetch() {
    setIsLoading(true);
    setError("");

    try {
      const nextResponse = await fetchLiveData(eventQuery);
      setResponse(nextResponse);
      const nextEvents = nextResponse.events ?? [];
      const nextStages = nextResponse.stages ?? [];
      const nextMatches = nextResponse.matches ?? [];
      const firstEventId = nextEvents[0]?.id ?? "";
      const firstStageId = nextStages.find((stage) => stage.eventId === firstEventId)?.id ?? "";
      setSelectedEventId(firstEventId);
      setSelectedStageId(firstStageId);
      const stageMatches = firstStageId
        ? nextMatches.filter((match) => makeStageId(match.eventName || "Unknown event", match.stageName || "Unknown stage") === firstStageId)
        : nextMatches;
      setSelectedMatchIds(stageMatches.filter((match) => match.status !== "completed").slice(0, 8).map((match) => match.id));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setIsLoading(false);
    }
  }

  function findTeamId(consensusTeamName: string): string | null {
    return teamByNormalizedName.get(normalizeName(consensusTeamName))?.id ?? null;
  }

  function importSelectedMatchups() {
    if (!response) return;

    const selectedMatches = liveMatches.filter((match) => selectedMatchIds.includes(match.id));
    const importedMatchups: KnownMatchup[] = selectedMatches
      .map((match) => {
        const teamAId = findTeamId(match.teamA.name);
        const teamBId = findTeamId(match.teamB.name);

        if (!teamAId || !teamBId || teamAId === teamBId) return null;

        return {
          id: `live-${match.id}`,
          teamAId,
          teamBId,
          matchType: toMatchType(match.matchType),
        };
      })
      .filter((matchup): matchup is KnownMatchup => Boolean(matchup));

    onMatchupsChange(importedMatchups);
  }

  function importTeamsFromMatches() {
    if (!response) return;

    const matches = getSelectedStageMatches();
    const participantNames = getStageParticipantNames(selectedStageId, matches, liveMatches, liveStages);
    const state = deriveStageState(matches, teams, participantNames);
    onTeamsChange(state.teams);
    onMatchupsChange(state.matchups);
    onResultsClear();
  }

  function getSelectedEventMatches(): ConsensusMatch[] {
    if (!response) return [];
    if (!selectedEventId) return liveMatches;

    return liveMatches.filter((match) => makeEventId(match.eventName || "Unknown event") === selectedEventId);
  }

  function getSelectedStageMatches(): ConsensusMatch[] {
    const eventMatches = getSelectedEventMatches();
    if (!selectedStageId) return eventMatches;

    return eventMatches.filter((match) => makeStageId(match.eventName || "Unknown event", match.stageName || "Unknown stage") === selectedStageId);
  }

  const selectedEventStages = liveStages.filter((stage) => stage.eventId === selectedEventId);
  const selectedStage = selectedEventStages.find((stage) => stage.id === selectedStageId) ?? null;
  const selectedStageMatches = getSelectedStageMatches();
  const completedStageMatches = selectedStageMatches.filter(isFinishedMatch);
  const participantNames = response ? getStageParticipantNames(selectedStageId, selectedStageMatches, liveMatches, liveStages) : [];

  return (
    <section className="panel live-data-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">External Feeds</p>
          <h2>Live API Data</h2>
        </div>
        <button className="icon-text-button" type="button" onClick={handleFetch} disabled={isLoading}>
          <RefreshCw size={16} />
          {isLoading ? "Fetching..." : "Fetch"}
        </button>
      </div>

      <div className="live-data-controls">
        <input
          value={eventQuery}
          placeholder="Optional event search, e.g. Major, Cologne, Austin"
          onChange={(event) => setEventQuery(event.target.value)}
        />
        <select
          value={selectedEventId}
          disabled={!liveEvents.length}
          onChange={(event) => {
            setSelectedEventId(event.target.value);
            const nextStageId = liveStages.find((stage) => stage.eventId === event.target.value)?.id ?? "";
            setSelectedStageId(nextStageId);
            const stageMatches =
              liveMatches.filter(
                (match) => makeStageId(match.eventName || "Unknown event", match.stageName || "Unknown stage") === nextStageId,
              );
            setSelectedMatchIds(stageMatches.filter((match) => match.status !== "completed").slice(0, 8).map((match) => match.id));
          }}
        >
          {liveEvents.length ? (
            liveEvents.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name} ({event.matchCount})
              </option>
            ))
          ) : (
            <option value="">Fetch events first</option>
          )}
        </select>
        <select
          value={selectedStageId}
          disabled={!selectedEventStages.length}
          onChange={(event) => {
            setSelectedStageId(event.target.value);
            const stageMatches = liveMatches.filter(
              (match) => makeStageId(match.eventName || "Unknown event", match.stageName || "Unknown stage") === event.target.value,
            );
            setSelectedMatchIds(stageMatches.filter((match) => match.status !== "completed").slice(0, 8).map((match) => match.id));
          }}
        >
          {selectedEventStages.length ? (
            selectedEventStages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name} ({stage.completedMatchCount}/{stage.matchCount})
              </option>
            ))
          ) : (
            <option value="">Select event first</option>
          )}
        </select>
        <div className="live-actions">
          <button className="icon-text-button" type="button" onClick={importTeamsFromMatches} disabled={!selectedStageMatches.length}>
            <DownloadCloud size={16} />
            Import stage
          </button>
          <button className="icon-text-button" type="button" onClick={importSelectedMatchups} disabled={!selectedMatchIds.length}>
            <DownloadCloud size={16} />
            Import matchups
          </button>
        </div>
      </div>

      <p className="source-status">{formatSourceStatus(response)}</p>
      {selectedStage ? (
        <p className="source-status">
          Selected {selectedStage.stageType === "playoff" ? "playoff bracket" : "Swiss stage"} | completed matches used for records:{" "}
          {completedStageMatches.length} | detected teams: {participantNames.length}
        </p>
      ) : null}
      {selectedStage?.stageType === "playoff" ? (
        <p className="error-state">
          This stage looks like playoffs. The current simulator is Swiss-only, so imported teams/matchups are useful for tracking the bracket but not
          for Swiss Pick'em probabilities.
        </p>
      ) : null}
      {error ? <p className="error-state">{error}</p> : null}

      {completedStageMatches.length ? (
        <div className="previous-match-block">
          <h3>Completed matches used for records</h3>
          <div className="previous-match-list">
            {completedStageMatches.map((match) => (
              <div className="previous-match-row" key={match.id}>
                <strong>
                  {match.teamA.name} {match.scoreA ?? "-"}:{match.scoreB ?? "-"} {match.teamB.name}
                </strong>
                <span>
                  Winner: {getWinnerName(match) ?? "Unknown"} | {match.roundName || match.stageName}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {selectedStageMatches.length ? (
        <div className="live-match-list">
          {selectedStageMatches.slice(0, 24).map((match) => (
            <label className="live-match-row" key={match.id}>
              <input
                type="checkbox"
                checked={selectedMatchIds.includes(match.id)}
                onChange={(event) => {
                  setSelectedMatchIds((current) =>
                    event.target.checked ? [...current, match.id] : current.filter((matchId) => matchId !== match.id),
                  );
                }}
              />
              <span>
                <strong>
                  {match.teamA.name} vs {match.teamB.name}
                </strong>
                <small>
                  {match.status} | {match.matchType} | {match.scoreA ?? "-"}:{match.scoreB ?? "-"} | confidence{" "}
                  {Math.round(match.confidence * 100)}%
                </small>
              </span>
            </label>
          ))}
        </div>
      ) : null}
    </section>
  );
}
