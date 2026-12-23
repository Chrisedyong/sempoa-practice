import { useState } from "react";
import Soroban from "./Soroban.jsx";
import { LIVE_RODS } from "./device.js";
import { useText } from "./i18n.js";
import { randInt } from "./questions.js";

function newGoal(previous) {
  const goal = randInt(1, 999);
  return goal === previous ? newGoal(previous) : goal;
}

export default function FreeSempoa({ header }) {
  const text = useText();
  const [value, setValue] = useState(0);
  const [goal, setGoal] = useState(null);
  const done = goal !== null && value === goal;

  function giveNumber() {
    setGoal(newGoal(goal));
    setValue(0);
  }

  return (
    <>
      <main className="trainer">
        {header}
        <section className="stage" aria-label={text.views.free}>
          <div className="stage-bar">
            <span>{text.freeStatus}</span>
          </div>
          <div className="stage-body">
            <div className="split">
              <Soroban value={value} minRods={LIVE_RODS} onChange={setValue} />
              <div className="split-text">
                <p aria-live="polite">
                  {goal === null ? text.freeText : <strong>{text.setNumber(goal)}</strong>}
                </p>
                <output className="readout">{value}</output>
                {done ? <p className="correct">{text.wellDone}</p> : null}
                <div className="actions">
                  <button type="button" className="button primary" onClick={giveNumber}>
                    {goal === null ? text.giveNumber : text.anotherNumber}
                  </button>
                  <button type="button" className="button on-stage" onClick={() => setValue(0)}>
                    {text.clear}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <aside className="side">
        <section className="card">
          <h2>{text.howToRead}</h2>
          <ul className="rules">
            {text.readRules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ul>
          <p className="note">{text.keyboardTip}</p>
        </section>
      </aside>
    </>
  );
}
