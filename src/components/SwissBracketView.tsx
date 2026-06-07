import type { RecordPoolKey, Team, TeamSimulationResult } from "../types/pickems";

type SwissBracketViewProps = {
  teams: Team[];
  results: TeamSimulationResult[];
};

const poolOrder: RecordPoolKey[] = [
  "0-0",
  "1-0",
  "0-1",
  "2-0",
  "1-1",
  "0-2",
  "3-0",
  "2-1",
  "1-2",
  "0-3",
  "3-1",
  "2-2",
  "1-3",
  "3-2",
  "2-3",
];

function initials(teamName: string): string {
  if (!teamName.trim()) return "--";

  return teamName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function percent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function SwissBracketView({ teams, results }: SwissBracketViewProps) {
  const resultByTeamId = new Map(results.map((result) => [result.teamId, result]));

  return (
    <section className="panel bracket-panel">
      <div>
        <p className="eyebrow">Swiss Flow</p>
        <h2>Stage Pools</h2>
      </div>
      <div className="pool-grid">
        {poolOrder.map((pool) => {
          const [wins, losses] = pool.split("-").map(Number);
          const poolTeams = teams.filter((team) => team.wins === wins && team.losses === losses);

          return (
            <div className="pool-column" key={pool}>
              <div className="pool-heading">{pool.replace("-", ":")}</div>
              <div className="pool-team-list">
                {poolTeams.length === 0 ? (
                  <span className="pool-empty">Empty</span>
                ) : (
                  poolTeams.map((team) => {
                    const result = resultByTeamId.get(team.id);

                    return (
                      <div className="pool-team-card" key={team.id}>
                        <span className="team-avatar">{initials(team.name)}</span>
                        <div>
                          <strong>{team.name || team.id}</strong>
                          <span>
                            Current: {team.wins}:{team.losses} | Rating: {team.rating}
                          </span>
                          <span>
                            Most likely:{" "}
                            {result ? `${result.mostLikelyRecord}, ${percent(result.mostLikelyProbability)}` : "Run simulation"}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
