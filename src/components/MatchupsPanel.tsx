import { Plus, Trash2 } from "lucide-react";
import type { KnownMatchup, MatchType, Team } from "../types/pickems";

type MatchupsPanelProps = {
  teams: Team[];
  matchups: KnownMatchup[];
  onMatchupsChange: (matchups: KnownMatchup[]) => void;
};

function createMatchup(teams: Team[]): KnownMatchup {
  return {
    id: crypto.randomUUID(),
    teamAId: teams[0]?.id ?? "",
    teamBId: teams[1]?.id ?? "",
    matchType: "bo1",
  };
}

export function MatchupsPanel({ teams, matchups, onMatchupsChange }: MatchupsPanelProps) {
  function updateMatchup(matchupId: string, patch: Partial<KnownMatchup>) {
    onMatchupsChange(matchups.map((matchup) => (matchup.id === matchupId ? { ...matchup, ...patch } : matchup)));
  }

  return (
    <section className="panel matchup-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Known Round</p>
          <h2>Matchups</h2>
        </div>
        <button className="icon-text-button" type="button" onClick={() => onMatchupsChange([...matchups, createMatchup(teams)])}>
          <Plus size={16} />
          Add
        </button>
      </div>

      <div className="matchup-list">
        {matchups.length === 0 ? (
          <p className="empty-state">No locked matchups. Generated Swiss pairings will be used immediately.</p>
        ) : (
          matchups.map((matchup) => (
            <div className="matchup-row" key={matchup.id}>
              <select value={matchup.teamAId} onChange={(event) => updateMatchup(matchup.id, { teamAId: event.target.value })}>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name || team.id}
                  </option>
                ))}
              </select>
              <span className="versus">vs</span>
              <select value={matchup.teamBId} onChange={(event) => updateMatchup(matchup.id, { teamBId: event.target.value })}>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name || team.id}
                  </option>
                ))}
              </select>
              <select
                className="match-type-select"
                value={matchup.matchType}
                onChange={(event) => updateMatchup(matchup.id, { matchType: event.target.value as MatchType })}
              >
                <option value="bo1">Bo1</option>
                <option value="bo3">Bo3</option>
              </select>
              <button
                className="icon-button danger"
                type="button"
                title="Remove matchup"
                onClick={() => onMatchupsChange(matchups.filter((candidate) => candidate.id !== matchup.id))}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
