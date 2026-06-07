import type { TeamSimulationResult } from "../types/pickems";

type ResultsTableProps = {
  results: TeamSimulationResult[];
};

function percent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function probabilityClass(value: number, kind: "advance" | "eliminate" | "neutral" = "neutral"): string {
  if (kind === "advance" && value >= 0.7) return "prob strong";
  if (kind === "eliminate" && value >= 0.25) return "prob danger-text";
  if (value >= 0.35) return "prob warning-text";

  return "prob";
}

export function ResultsTable({ results }: ResultsTableProps) {
  const sortedResults = [...results].sort((a, b) => b.probAdvance - a.probAdvance);

  return (
    <section className="panel results-panel">
      <div className="panel-title">
        <div>
          <p className="eyebrow">Pick'em Board</p>
          <h2>Results</h2>
        </div>
      </div>

      {results.length === 0 ? (
        <p className="empty-state">Run a simulation to populate team probabilities.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Team</th>
                <th>Current</th>
                <th>3-0</th>
                <th>3-1</th>
                <th>3-2</th>
                <th>0-3</th>
                <th>1-3</th>
                <th>2-3</th>
                <th>Advance</th>
                <th>Suggested Pick Slot</th>
              </tr>
            </thead>
            <tbody>
              {sortedResults.map((result) => (
                <tr key={result.teamId}>
                  <td className="team-cell">{result.teamName}</td>
                  <td>
                    {result.currentWins}-{result.currentLosses}
                  </td>
                  <td className={probabilityClass(result.prob3_0)}>{percent(result.prob3_0)}</td>
                  <td>{percent(result.prob3_1)}</td>
                  <td>{percent(result.prob3_2)}</td>
                  <td className={probabilityClass(result.prob0_3, "eliminate")}>{percent(result.prob0_3)}</td>
                  <td>{percent(result.prob1_3)}</td>
                  <td>{percent(result.prob2_3)}</td>
                  <td className={probabilityClass(result.probAdvance, "advance")}>{percent(result.probAdvance)}</td>
                  <td>
                    <span className="pill">{result.suggestedPickSlot}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
