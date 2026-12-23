import { useState } from "react";
import Soroban from "./Soroban.jsx";
import { LIVE_RODS } from "./device.js";
import { useText } from "./i18n.js";
import { LESSON_BEADS } from "./settings.js";

export default function Lesson({ header, onFinish }) {
  const text = useText();
  const [step, setStep] = useState(0);
  const [value, setValue] = useState(LESSON_BEADS[0].start);
  const [title, body, task] = text.lesson[step];
  const { start, goal } = LESSON_BEADS[step];
  const done = value === goal;
  const last = step === LESSON_BEADS.length - 1;

  function goTo(next) {
    setStep(next);
    setValue(LESSON_BEADS[next].start);
  }

  return (
    <>
      <main className="trainer">
        {header}
        <section className="stage" aria-label={text.views.learn}>
          <div className="stage-bar">
            <span>{text.stepOf(step + 1, LESSON_BEADS.length)}</span>
            <button type="button" className="text-button" onClick={() => setValue(start)}>
              {text.putBack}
            </button>
          </div>
          <div className="stage-body">
            <div className="split">
              <Soroban value={value} minRods={LIVE_RODS} onChange={setValue} />
              <div className="split-text">
                <h2>{title}</h2>
                <output className="readout">{value}</output>
                <p aria-live="polite" className={done ? "correct" : undefined}>
                  {done ? text.wellDone : <strong>{task}</strong>}
                </p>
              </div>
            </div>
            <p className="lesson-body">{body}</p>
            <div className="lesson-controls">
              <button type="button" className="button on-stage" disabled={step === 0} onClick={() => goTo(step - 1)}>
                {text.previous}
              </button>
              <button type="button" className="button primary" onClick={() => (last ? onFinish() : goTo(step + 1))}>
                {last ? text.startPractising : text.next}
              </button>
            </div>
          </div>
        </section>
      </main>
      <aside className="side">
        <nav className="card" aria-label={text.lessonSteps}>
          <h2>{text.lessonSteps}</h2>
          <ol className="steps">
            {text.lesson.map(([name], index) => (
              <li key={name}>
                <button type="button" aria-current={index === step ? "step" : undefined} onClick={() => goTo(index)}>
                  {index + 1}. {name}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </aside>
    </>
  );
}
