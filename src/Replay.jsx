import { useEffect, useState } from "react";
import Soroban from "./Soroban.jsx";
import { formatNumber } from "./format.js";
import { useText } from "./i18n.js";
import { explainStep } from "./questions.js";

const STEP_MS = 1800;

export default function Replay({ question, nextLabel, onNextRound }) {
  const text = useText();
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

  const rods = Math.max(7, ...totals.map((total) => String(Math.abs(total)).length));
  const tip = index > 0 ? explainStep(totals[index - 1], steps[index]) : null;
  const atEnd = index >= last;

  return (
    <div className="split">
      <Soroban value={totals[index]} minRods={rods} />
      <div className="split-text">
        <p>
          {text.stepOf(index + 1, steps.length)}
        </p>
        <h2 className="replay-token">{tokens[index]}</h2>
        <p>
          {text.total} <strong>{formatNumber(totals[index])}</strong>
          {tip ? <span className="tip">{text.friendTip(tip.op, tip.base, tip.friend)}</span> : null}
        </p>
        <div className="replay-controls">
          <button type="button" className="button on-stage" aria-label={text.previousStep} disabled={index === 0} onClick={() => goTo(index - 1)}>
            ‹
          </button>
          <button type="button" className="button on-stage" onClick={togglePlay}>
            {atEnd ? text.again : playing ? text.pause : text.play}
          </button>
          <button type="button" className="button on-stage" aria-label={text.nextStep} disabled={atEnd} onClick={() => goTo(index + 1)}>
            ›
          </button>
        </div>
        <button type="button" className="button primary" onClick={onNextRound}>
          {nextLabel}
        </button>
      </div>
    </div>
  );
}
