import { formatMs } from "./format.js";
import { dayStreak, lastWeek } from "./progress.js";

export default function ProgressCard({ progress, onReset }) {
  const { attempted, correct, streak, bestStreak, totalInputMs, days } = progress;
  const week = lastWeek(days);
  const most = Math.max(1, ...week.map((day) => day.correct));

  return (
    <section className="card">
      <div className="card-head">
        <h2>Your progress</h2>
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
            <dt>In a row (best)</dt>
            <dd>
              {streak} <small>({bestStreak})</small>
            </dd>
          </div>
          <div>
            <dt>Average time</dt>
            <dd>{attempted === 0 ? "–" : formatMs(totalInputMs / attempted)}</dd>
          </div>
          <div>
            <dt>Days in a row</dt>
            <dd>{dayStreak(days)}</dd>
          </div>
        </dl>
      </div>

      <h3 id="week-title">Correct answers, last 7 days</h3>
      <ul className="week" aria-labelledby="week-title">
        {week.map((day, index) => {
          const name = index === 6 ? "Today" : day.date.toLocaleDateString("en", { weekday: "short" });
          const detail = day.attempted === 0 ? "No practice" : `${day.correct} of ${day.attempted} correct`;
          return (
            // Focusable so the tooltip is reachable by touch and keyboard too.
            <li key={day.key} tabIndex={0} aria-label={`${name}: ${detail}`}>
              <span className="week-tip">{detail}</span>
              <span className="week-plot">
                {day.correct > 0 ? <i style={{ height: `${(day.correct / most) * 100}%` }} /> : null}
              </span>
              <span>{name}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
