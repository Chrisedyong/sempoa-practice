import { useEffect, useEffectEvent, useRef, useState } from "react";
import Keypad from "./Keypad.jsx";
import ProgressCard from "./ProgressCard.jsx";
import Replay from "./Replay.jsx";
import SettingsCard from "./SettingsCard.jsx";
import Soroban from "./Soroban.jsx";
import { LIVE_RODS, TOUCH } from "./device.js";
import { formatMs, formatNumber } from "./format.js";
import { useText } from "./i18n.js";
import { EMPTY_PROGRESS, recordAnswer } from "./progress.js";
import { MODES, generateQuestion } from "./questions.js";
import { LEVELS, LEVEL_UP_AFTER, levelOf, levelSettings } from "./settings.js";
import { playCorrect, playCount, playTick, playWrong, speak, speechMs, stopSpeaking } from "./sound.js";

const COUNTDOWN_FROM = 3;
const COUNTDOWN_MS = 600;
const NEXT_ROUND_MS = 2500;
const REPEAT_BLANK_MS = 120;
// Changing these alters how hard the questions are.
const DIFFICULTY_KEYS = ["mode", "digits", "count", "flashMs", "gapMs", "allowCarry"];

function cleanAnswer(raw) {
  const sign = raw.trimStart().startsWith("-") ? "-" : "";
  return (sign + raw.replace(/\D/g, "")).slice(0, 14);
}

export default function Practice({ header, settings, setSettings, progress, setProgress, mistakes, setMistakes }) {
  const text = useText();
  const [phase, setPhase] = useState("idle");
  const [question, setQuestion] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [visibleNumber, setVisibleNumber] = useState("");
  const [userInput, setUserInput] = useState("");
  const [result, setResult] = useState(null);
  const [inputStartedAt, setInputStartedAt] = useState(0);
  // Correct answers in a row at the current level.
  const [levelRun, setLevelRun] = useState(0);
  const [retrying, setRetrying] = useState(false);

  const timersRef = useRef([]);
  const inputRef = useRef(null);
  const stageRef = useRef(null);

  const level = levelOf(settings);
  const moreMistakes = retrying && mistakes.length > 0;
  const running = phase === "countdown" || phase === "showing";

  function schedule(callback, delay) {
    timersRef.current.push(setTimeout(callback, delay));
  }

  function clearTimers() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
    stopSpeaking();
  }

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (phase !== "input") return;
    // Focus the answer box, or the ones rod when answering with beads.
    const target = inputRef.current ?? [...stageRef.current.querySelectorAll(".rod")].at(-1);
    target?.focus({ preventScroll: true });
  }, [phase]);

  function updateSettings(changes) {
    setSettings((prev) => ({ ...prev, ...changes }));
    if (DIFFICULTY_KEYS.some((key) => key in changes)) setLevelRun(0);
  }

  function changeMode(id) {
    // Keep the same level in the new mode; custom settings carry over as they are.
    updateSettings({ mode: id, ...(level >= 0 ? levelSettings(level, id) : {}) });
  }

  function prepareRound(mistake) {
    clearTimers();
    const next = mistake ?? generateQuestion(settings);
    setQuestion(next);
    setRetrying(Boolean(mistake));
    setUserInput("");
    setResult(null);
    setCurrentIndex(-1);
    setVisibleNumber("");
    return next;
  }

  function askForAnswer() {
    setPhase("input");
    setInputStartedAt(Date.now());
  }

  function playRound(mistake) {
    const { tokens } = prepareRound(mistake);
    const { flashMs, gapMs, sound, speak: readAloud, lang } = settings;

    setPhase("countdown");
    for (let i = 0; i < COUNTDOWN_FROM; i++) {
      schedule(() => {
        setCountdown(COUNTDOWN_FROM - i);
        if (sound) playCount();
      }, i * COUNTDOWN_MS);
    }
    setCountdown(COUNTDOWN_FROM);

    let at = COUNTDOWN_FROM * COUNTDOWN_MS;
    tokens.forEach((token, index) => {
      const slot = Math.max(flashMs + gapMs, readAloud ? speechMs(token) : 0);
      // Two equal numbers in a row need a visible blank between them.
      const repeats = tokens[index + 1] === token;
      const visible = repeats ? Math.max(flashMs / 2, Math.min(flashMs, slot - REPEAT_BLANK_MS)) : flashMs;

      schedule(() => {
        setPhase("showing");
        setCurrentIndex(index);
        setVisibleNumber(token);
        if (readAloud) speak(token, lang);
        else if (sound) playTick();
      }, at);
      schedule(() => setVisibleNumber(""), at + visible);
      at += slot;
    });

    schedule(askForAnswer, at);
  }

  function startRound() {
    playRound();
  }

  function retryMistake() {
    playRound(mistakes[0]);
  }

  // After a retried mistake, keep going until none are left.
  function nextRound() {
    if (moreMistakes) retryMistake();
    else startRound();
  }

  function practiceWithoutFlash() {
    const next = prepareRound();
    setVisibleNumber(next.expression);
    askForAnswer();
  }

  function stopRound() {
    clearTimers();
    setPhase("idle");
    setVisibleNumber("");
  }

  function submitAnswer() {
    // An untouched sempoa already shows 0.
    const given = userInput || (settings.beadAnswer ? "0" : "");
    if (given === "" || given === "-") return;

    const parsed = Number(given);
    const inputMs = Date.now() - inputStartedAt;
    const correct = parsed === question.answer;
    const nextProgress = recordAnswer(progress, correct, inputMs);
    // Retried questions are familiar, so they do not count towards the next level.
    const run = !correct ? 0 : retrying ? levelRun : levelRun + 1;
    const levelsUp = settings.levelUp && !retrying && run >= LEVEL_UP_AFTER && level >= 0 && level < LEVELS.length - 1;

    setProgress(nextProgress);
    // A wrong answer goes to the back of the list. A right one leaves it.
    setMistakes([
      ...mistakes.filter(({ expression }) => expression !== question.expression),
      ...(correct ? [] : [question]),
    ]);
    setLevelRun(levelsUp ? 0 : run);
    if (levelsUp) setSettings((prev) => ({ ...prev, ...levelSettings(level + 1, prev.mode) }));
    if (settings.sound) (correct ? playCorrect : playWrong)();

    setResult({
      parsed,
      correct,
      inputMs,
      newLevel: levelsUp ? level + 1 : null,
      milestone: correct && nextProgress.streak % 5 === 0 ? nextProgress.streak : null,
    });
    setPhase("result");
  }

  function resetProgress() {
    setProgress(EMPTY_PROGRESS);
    setMistakes([]);
    setLevelRun(0);
  }

  // Only correct answers move on by themselves. Mistakes wait, so there is time to learn from them.
  const startNextRound = useEffectEvent(nextRound);
  const autoStart = phase === "result" && result.correct && settings.autoNext;
  useEffect(() => {
    if (!autoStart) return undefined;
    const timer = setTimeout(() => startNextRound(), NEXT_ROUND_MS);
    return () => clearTimeout(timer);
  }, [autoStart]);

  const onKeyDown = useEffectEvent((event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();

    if (key === "enter") {
      // A focused button already handles Enter itself.
      if (event.target.closest?.("button, summary, .side")) return;
      if (phase === "input") submitAnswer();
      else if (phase === "result") nextRound();
    } else if (key === "s") {
      if (running) stopRound();
      else startRound();
    } else if (key === "n" && !running) {
      startRound();
    }
  });

  useEffect(() => {
    const listener = (event) => onKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const flashText = visibleNumber || "•";
  const seenCount = phase === "showing" ? currentIndex + 1 : phase === "countdown" ? 0 : question?.tokens.length;
  const status = text.status[phase === "result" ? (result.correct ? "correct" : "wrong") : phase];
  const nextLabel = moreMistakes ? text.nextMistake : text.nextRound;
  const answerIsNegative = userInput.startsWith("-");
  const canBeNegative = question !== null && question.steps.some(({ op }) => op === "−" || op === "÷");

  return (
    <>
      <main className="trainer">
        {header}

        <div className="modes" role="group" aria-label={text.modesLabel}>
          {MODES.map((id) => (
            <button key={id} type="button" aria-pressed={settings.mode === id} onClick={() => changeMode(id)}>
              {text.modes[id][0]}
            </button>
          ))}
        </div>
        <p className="lede">{text.modes[settings.mode][1]}</p>

        <section ref={stageRef} className="stage" aria-label={text.stageLabel}>
          <div className="stage-bar">
            <span>{status}</span>
            <span>{level >= 0 ? text.levels[level] : text.custom}</span>
          </div>

          <div className="progress" aria-hidden="true">
            {phase !== "idle" &&
              phase !== "replay" &&
              question.tokens.map((_, index) => <i key={index} className={index < seenCount ? "seen" : undefined} />)}
          </div>

          <div className="stage-body" aria-live={phase === "result" ? "polite" : "off"}>
            {phase === "idle" && (
              <div className="split">
                <Soroban value={0} />
                <div className="split-text">
                  <h2>{text.ready}</h2>
                  <p>{text.readyText}</p>
                  <button type="button" className="button primary" onClick={startRound}>
                    {text.start}
                  </button>
                </div>
              </div>
            )}

            {phase === "countdown" && (
              <div key={countdown} className="countdown">
                {countdown}
              </div>
            )}

            {phase === "showing" && (
              <div
                className={visibleNumber ? "flash" : "flash flash-gap"}
                style={{ "--chars": Math.max(3, flashText.length) }}
              >
                {flashText}
              </div>
            )}

            {phase === "input" && settings.beadAnswer && (
              <>
                {visibleNumber ? <p className="expression">{visibleNumber}</p> : null}
                <div className="split">
                  <Soroban
                    value={Math.abs(Number(userInput))}
                    negative={answerIsNegative}
                    minRods={Math.max(LIVE_RODS, String(Math.abs(question.answer)).length)}
                    onChange={(value) => setUserInput(`${answerIsNegative ? "-" : ""}${value}`)}
                  />
                  <div className="split-text">
                    <h2>{text.question}</h2>
                    <div className="actions">
                      {canBeNegative ? (
                        <button
                          type="button"
                          className="button on-stage"
                          aria-pressed={answerIsNegative}
                          onClick={() => setUserInput(answerIsNegative ? userInput.slice(1) : `-${userInput || "0"}`)}
                        >
                          − {text.makeNegative}
                        </button>
                      ) : null}
                      <button type="button" className="button primary" onClick={submitAnswer}>
                        {text.submit}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            )}

            {phase === "input" && !settings.beadAnswer && (
              <>
                {TOUCH ? null : <h2>{text.question}</h2>}
                {visibleNumber ? <p className="expression">{visibleNumber}</p> : null}
                <div className="answer">
                  <input
                    ref={inputRef}
                    value={userInput}
                    onChange={(e) => setUserInput(cleanAnswer(e.target.value))}
                    inputMode={TOUCH ? "none" : "text"}
                    placeholder={text.answer}
                    aria-label={text.yourAnswer}
                    autoComplete="off"
                  />
                  <button type="button" className="button primary" onClick={submitAnswer}>
                    {text.submit}
                  </button>
                </div>
                {TOUCH ? <Keypad value={userInput} onChange={(value) => setUserInput(cleanAnswer(value))} /> : null}
              </>
            )}

            {phase === "result" && (
              <div className="split">
                <Soroban value={question.answer} />
                <div className="split-text">
                  <h2 className={result.correct ? "verdict correct" : "verdict wrong"}>
                    {result.milestone ? text.inARow(result.milestone) : result.correct ? text.correct : text.wrong}
                    {result.milestone || result.newLevel ? <Burst /> : null}
                  </h2>
                  {result.newLevel ? (
                    <p>{text.levelUp(text.levels[result.newLevel])}</p>
                  ) : (
                    <p>
                      {text.answer} <strong>{formatNumber(question.answer)}</strong>
                      {result.correct ? null : (
                        <>
                          , {text.youTyped} <strong>{formatNumber(result.parsed)}</strong>
                        </>
                      )}{" "}
                      {text.inTime} {formatMs(result.inputMs, text)}
                    </p>
                  )}
                  <div className="actions">
                    <button type="button" className="button primary" onClick={nextRound}>
                      {nextLabel}
                    </button>
                    <button type="button" className="button on-stage" onClick={() => setPhase("replay")}>
                      {text.showSteps}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {phase === "replay" && <Replay question={question} nextLabel={nextLabel} onNextRound={nextRound} />}
          </div>
        </section>

        <div className="controls">
          <button type="button" className="button" onClick={practiceWithoutFlash}>
            {text.withoutFlash}
          </button>
          {mistakes.length > 0 ? (
            <button type="button" className="button" onClick={retryMistake} disabled={running}>
              {text.retry(mistakes.length)}
            </button>
          ) : null}
          <button type="button" className="button" onClick={stopRound} disabled={phase === "idle"}>
            {text.stop}
          </button>
        </div>
      </main>

      <aside className="side">
        <ProgressCard progress={progress} onReset={resetProgress} />
        <SettingsCard settings={settings} level={level} onChange={updateSettings} />
        <p className="keys">
          <span><kbd>S</kbd> {text.keys.s}</span>
          <span><kbd>N</kbd> {text.keys.n}</span>
          <span><kbd>Enter</kbd> {text.keys.enter}</span>
        </p>
      </aside>
    </>
  );
}

function Burst() {
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: 13 }, (_, i) => (
        // 137.5 degrees is the golden angle, which spreads the beads evenly.
        <i key={i} style={{ "--angle": `${i * 137.5}deg`, "--reach": `${55 + (i % 3) * 34}px` }} />
      ))}
    </span>
  );
}
