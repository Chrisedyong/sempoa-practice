import { useEffect, useState } from "react";
import Soroban from "./Soroban.jsx";
import { formatNumber } from "./format.js";
import { explainStep } from "./questions.js";

const STEP_MS = 1800;

export default function Replay({ question, onNextRound }) {
  const { steps, tokens, totals } = question;
  const last = steps.length - 1;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || index >= last) return undefined;
    const timer = setTimeout(() => setIndex(index + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [playing, index, last]);

  function goTo(next) {
    setPlaying(false);
    setIndex(next);
  }

  function togglePlay() {
    if (index >= last) {
      setIndex(0);
      setPlaying(true);
    } else {
      setPlaying(!playing);
    }
  }

  const rods = Math.max(...totals.map((total) => String(Math.abs(total)).length));
  const tip = index > 0 ? explainStep(totals[index - 1], steps[index]) : null;
  const atEnd = index >= last;

  return (
    <div className="split">
      <Soroban value={totals[index]} minRods={rods} />
      <div className="split-text">
        <p>
          Step {index + 1} of {steps.length}
        </p>
        <h2 className="replay-token">{tokens[index]}</h2>
        <p>
          Total <strong>{formatNumber(totals[index])}</strong>
          {tip ? <span className="tip">{tip}</span> : null}
        </p>
        <div className="replay-controls">
          <button type="button" className="button on-stage" aria-label="Previous step" disabled={index === 0} onClick={() => goTo(index - 1)}>
            ‹
          </button>
          <button type="button" className="button on-stage" onClick={togglePlay}>
            {atEnd ? "Again" : playing ? "Pause" : "Play"}
          </button>
          <button type="button" className="button on-stage" aria-label="Next step" disabled={atEnd} onClick={() => goTo(index + 1)}>
            ›
          </button>
        </div>
        <button type="button" className="button primary" onClick={onNextRound}>
          Next round
        </button>
      </div>
    </div>
  );
}
