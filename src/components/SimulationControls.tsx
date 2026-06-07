import { Play } from "lucide-react";

type SimulationControlsProps = {
  simulationCount: number;
  isRunning: boolean;
  onSimulationCountChange: (simulationCount: number) => void;
  onRunSimulation: () => void;
};

const simulationOptions = [1000, 10000, 50000, 100000];

export function SimulationControls({
  simulationCount,
  isRunning,
  onSimulationCountChange,
  onRunSimulation,
}: SimulationControlsProps) {
  return (
    <section className="panel controls-panel">
      <div>
        <p className="eyebrow">Monte Carlo</p>
        <h2>Simulation Controls</h2>
      </div>
      <div className="controls-actions">
        <select value={simulationCount} onChange={(event) => onSimulationCountChange(Number(event.target.value))}>
          {simulationOptions.map((option) => (
            <option key={option} value={option}>
              {option.toLocaleString()} simulations
            </option>
          ))}
        </select>
        <button className="primary-button" type="button" onClick={onRunSimulation} disabled={isRunning}>
          <Play size={18} />
          {isRunning ? "Running..." : "Run simulation"}
        </button>
      </div>
    </section>
  );
}
