import { RotateCcw } from "lucide-react";
import type { Team } from "../types/pickems";

type TeamSetupPanelProps = {
  teams: Team[];
  onTeamsChange: (teams: Team[]) => void;
  onResetTeams: () => void;
};

const recordOptions = [0, 1, 2, 3];

export function TeamSetupPanel({ teams, onTeamsChange, onResetTeams }: TeamSetupPanelProps) {
  function updateTeam(teamId: string, patch: Partial<Team>) {
    onTeamsChange(
      teams.map((team) => {
        if (team.id !== teamId) return team;
        const nextTeam = { ...team, ...patch };

        if (nextTeam.wins === 3 && nextTeam.losses === 3) {
          nextTeam.losses = team.losses === 3 ? 2 : nextTeam.losses;
          nextTeam.wins = team.wins === 3 ? 2 : nextTeam.wins;
        }

        return nextTeam;
      }),
    );
  }

  return (
    <section className="panel team-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Stage Setup</p>
          <h2>Teams</h2>
        </div>
        <button className="icon-text-button" type="button" onClick={onResetTeams}>
          <RotateCcw size={16} />
          Reset
        </button>
      </div>

      <div className="team-grid team-grid-header" aria-hidden="true">
        <span>Team</span>
        <span>Rating</span>
        <span>W</span>
        <span>L</span>
        <span>Previous opponents</span>
      </div>

      <div className="team-list">
        {teams.map((team) => (
          <div className="team-grid team-row" key={team.id}>
            <input
              aria-label={`${team.name || "Team slot"} name`}
              value={team.name}
              placeholder="Team name"
              onChange={(event) => updateTeam(team.id, { name: event.target.value })}
            />
            <input
              aria-label={`${team.name || "Team slot"} rating`}
              type="number"
              value={team.rating}
              min={500}
              max={2500}
              step={5}
              onChange={(event) => updateTeam(team.id, { rating: Number(event.target.value) })}
            />
            <select
              aria-label={`${team.name || "Team slot"} wins`}
              value={team.wins}
              onChange={(event) => updateTeam(team.id, { wins: Number(event.target.value) })}
            >
              {recordOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <select
              aria-label={`${team.name || "Team slot"} losses`}
              value={team.losses}
              onChange={(event) => updateTeam(team.id, { losses: Number(event.target.value) })}
            >
              {recordOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <select
              aria-label={`${team.name || "Team slot"} previous opponents`}
              multiple
              value={team.previousOpponents}
              onChange={(event) =>
                updateTeam(team.id, {
                  previousOpponents: Array.from(event.target.selectedOptions, (option) => option.value),
                })
              }
            >
              {teams
                .filter((opponent) => opponent.id !== team.id)
                .map((opponent) => (
                  <option key={opponent.id} value={opponent.id}>
                    {opponent.name || opponent.id}
                  </option>
                ))}
            </select>
          </div>
        ))}
      </div>
    </section>
  );
}
