import { formatMs } from "./format.js";

export default function ProgressCard({ progress, onReset }) {
  const { attempted, correct, streak, bestStreak, totalInputMs } = progress;

  return (
    <section className="card">
      <div className="card-head">
        <h2>This session</h2>
        <button type="button" className="text-button" onClick={onReset} disabled={attempted === 0}>
          Reset
        </button>
      </div>

      <div className="stats">
        <dl className="stat-lead">
          <dt>Accuracy</dt>
          <dd>{attempted === 0 ? "–" : `${Math.round((correct / attempted) * 100)}%`}</dd>
          <dd className="stat-note">
            {correct} of {attempted} correct
          </dd>
        </dl>
        <dl className="stat-list">
          <div>
            <dt>In a row</dt>
            <dd>{streak}</dd>
          </div>
          <div>
            <dt>Best run</dt>
            <dd>{bestStreak}</dd>
          </div>
          <div>
            <dt>Average time</dt>
            <dd>{attempted === 0 ? "–" : formatMs(totalInputMs / attempted)}</dd>
          </div>
        </dl>
      </div>

      <p className="session-note">Not saved. Starts again when you refresh or close the page.</p>
    </section>
  );
}
