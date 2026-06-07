import type { PickemRecommendations, TeamSimulationResult } from "../types/pickems";

type RecommendationPanelProps = {
  recommendations: PickemRecommendations;
  hasResults: boolean;
};

function percent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function RecommendationList({
  title,
  results,
  valueSelector,
}: {
  title: string;
  results: TeamSimulationResult[];
  valueSelector: (result: TeamSimulationResult) => number;
}) {
  return (
    <div className="recommendation-column">
      <h3>{title}</h3>
      {results.length === 0 ? (
        <p className="empty-state small">No clear candidates.</p>
      ) : (
        <ol>
          {results.map((result) => (
            <li key={result.teamId}>
              <span>{result.teamName}</span>
              <strong>{percent(valueSelector(result))}</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function RecommendationPanel({ recommendations, hasResults }: RecommendationPanelProps) {
  return (
    <section className="panel recommendations-panel">
      <div>
        <p className="eyebrow">Probability Picks</p>
        <h2>Pick'em Recommendations</h2>
      </div>

      {!hasResults ? (
        <p className="empty-state">Run a simulation to generate recommendations from probability results.</p>
      ) : (
        <div className="recommendation-grid">
          <RecommendationList title="Best 3-0" results={recommendations.bestThreeZero} valueSelector={(result) => result.prob3_0} />
          <RecommendationList title="Safe Advance" results={recommendations.safeAdvance} valueSelector={(result) => result.probAdvance} />
          <RecommendationList title="Best 0-3" results={recommendations.bestZeroThree} valueSelector={(result) => result.prob0_3} />
          <RecommendationList title="Risky / Avoid" results={recommendations.riskyAvoid} valueSelector={(result) => result.probAdvance} />
        </div>
      )}
    </section>
  );
}
