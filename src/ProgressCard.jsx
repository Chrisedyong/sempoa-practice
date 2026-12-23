import { formatMs } from "./format.js";
import { useText } from "./i18n.js";

export default function ProgressCard({ progress, onReset }) {
  const text = useText();
  const { attempted, correct, streak, bestStreak, totalInputMs } = progress;

  return (
    <section className="card">
      <div className="card-head">
        <h2>{text.session}</h2>
        <button type="button" className="text-button" onClick={onReset} disabled={attempted === 0}>
          {text.reset}
        </button>
      </div>

      <div className="stats">
        <dl className="stat-lead">
          <dt>{text.accuracy}</dt>
          <dd>{attempted === 0 ? "–" : `${Math.round((correct / attempted) * 100)}%`}</dd>
          <dd className="stat-note">
            {text.score(correct, attempted)}
          </dd>
        </dl>
        <dl className="stat-list">
          <div>
            <dt>{text.streak}</dt>
            <dd>{streak}</dd>
          </div>
          <div>
            <dt>{text.best}</dt>
            <dd>{bestStreak}</dd>
          </div>
          <div>
            <dt>{text.averageTime}</dt>
            <dd>{attempted === 0 ? "–" : formatMs(totalInputMs / attempted, text)}</dd>
          </div>
        </dl>
      </div>

      <p className="note">{text.notSaved}</p>
    </section>
  );
}
