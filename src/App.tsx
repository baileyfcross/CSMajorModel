import { useEffect, useMemo, useState } from "react";
import { Crosshair, Trophy } from "lucide-react";
import { LiveDataPanel } from "./components/LiveDataPanel";
import { MatchupsPanel } from "./components/MatchupsPanel";
import { RecommendationPanel } from "./components/RecommendationPanel";
import { ResultsTable } from "./components/ResultsTable";
import { SimulationControls } from "./components/SimulationControls";
import { SwissBracketView } from "./components/SwissBracketView";
import { TeamSetupPanel } from "./components/TeamSetupPanel";
import { sampleTeams } from "./data/sampleTeams";
import { buildRecommendations } from "./logic/recommendations";
import { runSwissSimulation } from "./logic/simulator";
import type { KnownMatchup, Team, TeamSimulationResult } from "./types/pickems";

const STORAGE_KEYS = {
  teams: "cs2-pickems-teams",
  matchups: "cs2-pickems-matchups",
  simulationCount: "cs2-pickems-simulation-count",
  results: "cs2-pickems-results",
};

const OLD_PLACEHOLDER_NAMES = new Set([
  "Mirage Wolves",
  "Inferno Aces",
  "Nuke Titans",
  "Ancient Guard",
  "Dust Falcons",
  "Vertigo Kings",
  "Anubis Storm",
  "Overpass Club",
  "Cache Revival",
  "Cobble Union",
  "Train Yard",
  "Office Stack",
  "Agency Five",
  "Biome Force",
  "Canals Crew",
  "Basalt Core",
]);

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function normalizeTeams(teams: Team[]): Team[] {
  const fallback = sampleTeams.map((team) => ({ ...team, previousOpponents: [...team.previousOpponents] }));

  if (!Array.isArray(teams) || teams.length === 0) return fallback;

  const storedNames = teams.map((team) => team.name).filter(Boolean);
  const isOldPlaceholderRoster =
    storedNames.length === OLD_PLACEHOLDER_NAMES.size && storedNames.every((name) => OLD_PLACEHOLDER_NAMES.has(name));

  if (isOldPlaceholderRoster) return fallback;

  return fallback.map((sampleTeam, index) => {
    const team = teams[index] ?? sampleTeam;

    return {
      id: team.id || sampleTeam.id,
      name: team.name || sampleTeam.name,
      rating: Number.isFinite(team.rating) ? team.rating : sampleTeam.rating,
      wins: Number.isFinite(team.wins) ? Math.max(0, Math.min(3, team.wins)) : 0,
      losses: Number.isFinite(team.losses) ? Math.max(0, Math.min(3, team.losses)) : 0,
      previousOpponents: Array.isArray(team.previousOpponents) ? team.previousOpponents : [],
    };
  });
}

function App() {
  const [teams, setTeams] = useState<Team[]>(() => normalizeTeams(readStorage<Team[]>(STORAGE_KEYS.teams, sampleTeams)));
  const [knownMatchups, setKnownMatchups] = useState<KnownMatchup[]>(() =>
    readStorage<KnownMatchup[]>(STORAGE_KEYS.matchups, []),
  );
  const [simulationCount, setSimulationCount] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.simulationCount, 10000),
  );
  const [results, setResults] = useState<TeamSimulationResult[]>(() =>
    readStorage<TeamSimulationResult[]>(STORAGE_KEYS.results, []),
  );
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => writeStorage(STORAGE_KEYS.teams, teams), [teams]);
  useEffect(() => writeStorage(STORAGE_KEYS.matchups, knownMatchups), [knownMatchups]);
  useEffect(() => writeStorage(STORAGE_KEYS.simulationCount, simulationCount), [simulationCount]);
  useEffect(() => writeStorage(STORAGE_KEYS.results, results), [results]);

  const recommendations = useMemo(() => buildRecommendations(results), [results]);

  function handleRunSimulation() {
    setIsRunning(true);

    window.setTimeout(() => {
      const nextResults = runSwissSimulation(teams, knownMatchups, simulationCount);
      setResults(nextResults);
      setIsRunning(false);
    }, 0);
  }

  function handleResetTeams() {
    setTeams(normalizeTeams(sampleTeams));
    setKnownMatchups([]);
    setResults([]);
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Counter-Strike 2 Major</p>
          <h1>
            <Crosshair aria-hidden="true" />
            Pick'ems Simulator
          </h1>
        </div>
        <div className="header-stat">
          <Trophy size={18} />
          <span>Swiss stage Monte Carlo MVP</span>
        </div>
      </header>

      <div className="setup-layout">
        <TeamSetupPanel teams={teams} onTeamsChange={setTeams} onResetTeams={handleResetTeams} />
        <MatchupsPanel teams={teams} matchups={knownMatchups} onMatchupsChange={setKnownMatchups} />
      </div>

      <LiveDataPanel
        teams={teams}
        onTeamsChange={setTeams}
        onMatchupsChange={setKnownMatchups}
        onResultsClear={() => setResults([])}
      />

      <SimulationControls
        simulationCount={simulationCount}
        isRunning={isRunning}
        onSimulationCountChange={setSimulationCount}
        onRunSimulation={handleRunSimulation}
      />

      <RecommendationPanel recommendations={recommendations} hasResults={results.length > 0} />
      <SwissBracketView teams={teams} results={results} />
      <ResultsTable results={results} />
    </main>
  );
}

export default App;
