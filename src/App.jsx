import React, { useEffect, useMemo, useRef, useState } from "react";

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function parsePositiveInt(value, fallback, minValue, maxValue) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(maxValue, Math.max(minValue, parsed));
}

function formatMs(ms) {
  if (!ms || ms <= 0) return "0.0s";
  return `${(ms / 1000).toFixed(1)}s`;
}

function sanitizeSignedIntegerInput(raw) {
  let result = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const isDigit = ch >= "0" && ch <= "9";
    if (isDigit) {
      result += ch;
    } else if (ch === "-" && result.length === 0) {
      result = "-";
    }
  }
  return result;
}

function generateAdditionQuestion(digits, count, allowCarry) {
  const low = digits === 1 ? 1 : 10 ** (digits - 1);
  const high = 10 ** digits - 1;

  let total = 0;
  const values = [];

  for (let i = 0; i < count; i++) {
    let value = randInt(low, high);

    if (!allowCarry) {
      for (let tries = 0; tries < 100; tries++) {
        const a = String(total).padStart(digits + 3, "0").split("").map(Number);
        const b = String(value).padStart(digits + 3, "0").split("").map(Number);
        let ok = true;
        for (let j = 0; j < a.length; j++) {
          if (a[j] + b[j] >= 10) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        value = randInt(low, high);
      }
    }

    values.push(value);
    total += value;
  }

  return {
    tokens: values.map((value) => String(value)),
    answer: total,
    expression: values.join(" + "),
  };
}

function generateSubtractionQuestion(digits, count) {
  const actualCount = Math.max(2, count);
  const low = digits === 1 ? 1 : 10 ** (digits - 1);
  const high = 10 ** digits - 1;

  const start = randInt(low, high);
  const operations = [];
  let total = start;

  for (let i = 1; i < actualCount; i++) {
    const value = randInt(low, high);
    const op = Math.random() < 0.5 ? "+" : "-";
    operations.push({ op, value });
    total = op === "+" ? total + value : total - value;
  }

  return {
    tokens: [String(start), ...operations.map(({ op, value }) => `${op} ${value}`)],
    answer: total,
    expression: [String(start), ...operations.map(({ op, value }) => `${op} ${value}`)].join(" "),
  };
}

function generateMultiplicationQuestion(digits, count) {
  const actualCount = Math.min(Math.max(2, count), 6);
  const low = 1;
  const high = Math.min(12, 10 ** digits - 1);
  const values = [];

  for (let i = 0; i < actualCount; i++) {
    values.push(randInt(low, Math.max(low, high)));
  }

  const answer = values.reduce((acc, value) => acc * value, 1);

  return {
    tokens: values.map((value, index) => (index === 0 ? String(value) : `× ${value}`)),
    answer,
    expression: values.map((value, index) => (index === 0 ? String(value) : `× ${value}`)).join(" "),
  };
}

function generateDivisionQuestion(digits, count) {
  const actualCount = Math.min(Math.max(2, count), 5);
  const divisorHigh = Math.min(12, 10 ** digits - 1);
  const divisors = [];

  for (let i = 1; i < actualCount; i++) {
    divisors.push(randInt(1, Math.max(1, divisorHigh)));
  }

  let finalAnswer = randInt(1, Math.max(1, divisorHigh));
  if (Math.random() < 0.35) {
    finalAnswer *= -1;
  }

  let startValue = finalAnswer;
  for (let i = divisors.length - 1; i >= 0; i--) {
    startValue *= divisors[i];
  }

  return {
    tokens: [String(startValue), ...divisors.map((value) => `÷ ${value}`)],
    answer: finalAnswer,
    expression: [String(startValue), ...divisors.map((value) => `÷ ${value}`)].join(" "),
  };
}

function generateQuestion(mode, digits, count, allowCarry) {
  if (mode === "subtraction") return generateSubtractionQuestion(digits, count);
  if (mode === "multiplication") return generateMultiplicationQuestion(digits, count);
  if (mode === "division") return generateDivisionQuestion(digits, count);
  return generateAdditionQuestion(digits, count, allowCarry);
}

export default function Sempoa() {
  const [mode, setMode] = useState("addition");
  const [digits, setDigits] = useState(1);
  const [count, setCount] = useState(5);
  const [flashMs, setFlashMs] = useState(900);
  const [gapMs, setGapMs] = useState(250);
  const [allowCarry, setAllowCarry] = useState(true);
  const [autoNext, setAutoNext] = useState(true);

  const [tokens, setTokens] = useState([]);
  const [answer, setAnswer] = useState(0);
  const [expression, setExpression] = useState("");
  const [phase, setPhase] = useState("idle");
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [visibleNumber, setVisibleNumber] = useState("");
  const [userInput, setUserInput] = useState("");
  const [result, setResult] = useState(null);
  const [inputStartedAt, setInputStartedAt] = useState(0);
  const [stats, setStats] = useState({
    attempted: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    totalInputMs: 0,
  });

  const timersRef = useRef([]);
  const inputRef = useRef(null);

  function clearTimers() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }

  useEffect(() => {
    return () => clearTimers();
  }, []);

  useEffect(() => {
    if (phase === "input" && inputRef.current) {
      inputRef.current.focus();
    }
  }, [phase]);

  const accuracy = useMemo(() => {
    if (stats.attempted === 0) return 0;
    return Math.round((stats.correct / stats.attempted) * 100);
  }, [stats]);

  const averageInputMs = useMemo(() => {
    if (stats.attempted === 0) return 0;
    return Math.round(stats.totalInputMs / stats.attempted);
  }, [stats]);

  function prepareRound() {
    const generated = generateQuestion(mode, digits, count, allowCarry);
    setTokens(generated.tokens);
    setAnswer(generated.answer);
    setExpression(generated.expression);
    setUserInput("");
    setResult(null);
    setCurrentIndex(-1);
    setVisibleNumber("");
    return generated;
  }

  function startRound() {
    clearTimers();
    const generated = prepareRound();
    setPhase("showing");

    generated.tokens.forEach((value, index) => {
      const startAt = index * (flashMs + gapMs);

      timersRef.current.push(
        setTimeout(() => {
          setCurrentIndex(index);
          setVisibleNumber(String(value));
        }, startAt)
      );

      timersRef.current.push(
        setTimeout(() => {
          setVisibleNumber("");
        }, startAt + flashMs)
      );
    });

    const endAt = generated.tokens.length * (flashMs + gapMs);
    timersRef.current.push(
      setTimeout(() => {
        setVisibleNumber("");
        setPhase("input");
        setInputStartedAt(Date.now());
      }, endAt)
    );
  }

  function stopRound() {
    clearTimers();
    setPhase("idle");
    setCurrentIndex(-1);
    setVisibleNumber("");
  }

  function practiceWithoutFlash() {
    clearTimers();
    const generated = prepareRound();
    setVisibleNumber(generated.expression);
    setPhase("input");
    setInputStartedAt(Date.now());
  }

  function submitAnswer() {
    if (userInput.trim() === "" || userInput === "-") return;

    const parsed = Number(userInput);
    const inputMs = Date.now() - inputStartedAt;
    const correct = parsed === answer;

    setResult({ parsed, correct, inputMs });
    setPhase("result");

    setStats((prev) => {
      const streak = correct ? prev.streak + 1 : 0;
      return {
        attempted: prev.attempted + 1,
        correct: prev.correct + (correct ? 1 : 0),
        streak,
        bestStreak: Math.max(prev.bestStreak, streak),
        totalInputMs: prev.totalInputMs + inputMs,
      };
    });

    if (autoNext) {
      timersRef.current.push(
        setTimeout(() => {
          startRound();
        }, correct ? 1200 : 1800)
      );
    }
  }

  function resetStats() {
    setStats({
      attempted: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
      totalInputMs: 0,
    });
  }

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Enter" && phase === "input") {
        submitAnswer();
      }
      if (event.key.toLowerCase() === "s") {
        if (phase === "showing") stopRound();
        else startRound();
      }
      if (event.key.toLowerCase() === "n" && phase !== "showing") {
        startRound();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, userInput, answer, inputStartedAt, autoNext, mode, digits, count, flashMs, gapMs, allowCarry]);

  const difficulty = useMemo(() => {
    const modeScore = mode === "addition" ? 0 : mode === "subtraction" ? 1 : mode === "multiplication" ? 3 : 4;
    const score = digits * 2 + count + modeScore + (mode === "addition" && allowCarry ? 2 : 0) + (flashMs <= 600 ? 3 : flashMs <= 900 ? 2 : 1);
    if (score <= 8) return "Beginner";
    if (score <= 12) return "Intermediate";
    if (score <= 16) return "Advanced";
    return "Expert";
  }, [digits, count, allowCarry, flashMs, mode]);

  const progress = phase === "showing" && tokens.length > 0 ? ((currentIndex + 1) / tokens.length) * 100 : 0;

  const modeDescription = useMemo(() => {
    if (mode === "subtraction") return "Start from the first number, then mix addition and subtraction on each next flash.";
    if (mode === "multiplication") return "Multiply the factors in order. To keep it practical, factor size is capped internally.";
    if (mode === "division") return "Division problems are generated to have an exact integer answer.";
    return "Classic sempoa-style addition with optional carry control.";
  }, [mode]);

  const styles = {
    page: {
      minHeight: "100vh",
      background: "linear-gradient(180deg, #eef4ff 0%, #f8fafc 45%, #f4f7fb 100%)",
      padding: "24px",
      fontFamily: "Inter, Arial, Helvetica, sans-serif",
      color: "#0f172a",
    },
    wrapper: {
      maxWidth: "1120px",
      margin: "0 auto",
      display: "grid",
      gridTemplateColumns: "2fr 1fr",
      gap: "20px",
      alignItems: "start",
    },
    card: {
      background: "rgba(255,255,255,0.92)",
      borderRadius: "28px",
      boxShadow: "0 18px 45px rgba(15, 23, 42, 0.08)",
      border: "1px solid rgba(148, 163, 184, 0.18)",
      padding: "24px",
      backdropFilter: "blur(8px)",
    },
    title: {
      fontSize: "34px",
      fontWeight: 800,
      letterSpacing: "-0.02em",
      marginBottom: "8px",
    },
    subtitle: {
      color: "#475569",
      marginBottom: "20px",
      lineHeight: 1.6,
      fontSize: "15px",
    },
    modeRow: {
      display: "flex",
      flexWrap: "wrap",
      gap: "10px",
      marginBottom: "16px",
    },
    modeButton: {
      border: "1px solid #d7dee8",
      borderRadius: "16px",
      padding: "10px 14px",
      fontSize: "14px",
      cursor: "pointer",
      background: "#ffffff",
      color: "#0f172a",
      fontWeight: 700,
      boxShadow: "0 4px 14px rgba(15, 23, 42, 0.04)",
    },
    activeModeButton: {
      border: "1px solid rgba(59, 130, 246, 0.22)",
      borderRadius: "16px",
      padding: "10px 14px",
      fontSize: "14px",
      cursor: "pointer",
      background: "linear-gradient(180deg, #3b82f6 0%, #2563eb 100%)",
      color: "#ffffff",
      fontWeight: 700,
      boxShadow: "0 10px 22px rgba(37, 99, 235, 0.24)",
    },
    badgeRow: {
      display: "flex",
      flexWrap: "wrap",
      gap: "10px",
      marginBottom: "12px",
    },
    badge: {
      background: "#e0ecff",
      color: "#1d4ed8",
      borderRadius: "999px",
      padding: "8px 14px",
      fontSize: "13px",
      fontWeight: 700,
      border: "1px solid rgba(59, 130, 246, 0.14)",
    },
    modeHint: {
      color: "#475569",
      fontSize: "14px",
      marginBottom: "18px",
      lineHeight: 1.5,
    },
    displayBox: {
      background: "linear-gradient(180deg, #0f172a 0%, #111827 100%)",
      color: "white",
      borderRadius: "30px",
      padding: "28px",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)",
    },
    stage: {
      minHeight: "260px",
      borderRadius: "26px",
      background: "linear-gradient(180deg, #020617 0%, #0b1220 100%)",
      border: "1px solid rgba(96, 165, 250, 0.22)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "column",
      textAlign: "center",
      padding: "20px",
      marginTop: "18px",
      boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.02)",
    },
    number: {
      fontSize: "76px",
      fontWeight: 800,
      letterSpacing: "0.02em",
      textShadow: "0 0 28px rgba(96, 165, 250, 0.18)",
    },
    bigText: {
      fontSize: "40px",
      fontWeight: 700,
      marginBottom: "10px",
    },
    smallText: {
      color: "#cbd5e1",
      fontSize: "16px",
      maxWidth: "480px",
      lineHeight: 1.5,
    },
    expressionText: {
      color: "#93c5fd",
      fontSize: "16px",
      marginBottom: "14px",
      maxWidth: "520px",
      lineHeight: 1.5,
    },
    controls: {
      display: "flex",
      flexWrap: "wrap",
      gap: "12px",
      marginTop: "18px",
    },
    button: {
      border: "none",
      borderRadius: "16px",
      padding: "12px 18px",
      fontSize: "16px",
      cursor: "pointer",
      background: "linear-gradient(180deg, #3b82f6 0%, #2563eb 100%)",
      color: "white",
      fontWeight: 700,
      boxShadow: "0 10px 22px rgba(37, 99, 235, 0.24)",
    },
    secondaryButton: {
      border: "1px solid #d7dee8",
      borderRadius: "16px",
      padding: "12px 18px",
      fontSize: "16px",
      cursor: "pointer",
      background: "#ffffff",
      color: "#0f172a",
      fontWeight: 700,
      boxShadow: "0 4px 14px rgba(15, 23, 42, 0.05)",
    },
    input: {
      width: "100%",
      maxWidth: "320px",
      height: "58px",
      borderRadius: "16px",
      border: "1px solid rgba(96, 165, 250, 0.35)",
      background: "#0f172a",
      color: "#ffffff",
      textAlign: "center",
      fontSize: "30px",
      fontWeight: 700,
      marginBottom: "14px",
      boxShadow: "inset 0 1px 2px rgba(0,0,0,0.25)",
    },
    label: {
      display: "block",
      fontSize: "14px",
      fontWeight: 600,
      marginBottom: "8px",
    },
    textInput: {
      width: "100%",
      padding: "12px 14px",
      borderRadius: "14px",
      border: "1px solid #cbd5e1",
      fontSize: "16px",
      fontWeight: 600,
      background: "#ffffff",
      color: "#0f172a",
      WebkitTextFillColor: "#0f172a",
      caretColor: "#0f172a",
      boxSizing: "border-box",
      boxShadow: "inset 0 1px 2px rgba(15, 23, 42, 0.06)",
    },
    statGrid: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "12px",
    },
    statBox: {
      background: "linear-gradient(180deg, #f8fbff 0%, #f8fafc 100%)",
      borderRadius: "18px",
      padding: "16px",
      border: "1px solid rgba(148, 163, 184, 0.16)",
    },
    statLabel: {
      color: "#64748b",
      fontSize: "14px",
      marginBottom: "6px",
    },
    statValue: {
      fontSize: "28px",
      fontWeight: 700,
    },
    row: {
      display: "grid",
      gap: "14px",
      marginTop: "16px",
    },
    progressOuter: {
      width: "100%",
      height: "10px",
      background: "rgba(51, 65, 85, 0.95)",
      borderRadius: "999px",
      overflow: "hidden",
      marginTop: "10px",
      boxShadow: "inset 0 1px 2px rgba(0,0,0,0.22)",
    },
    progressInner: {
      width: `${progress}%`,
      height: "100%",
      background: "linear-gradient(90deg, #60a5fa 0%, #38bdf8 100%)",
      transition: "width 0.15s linear",
    },
    toggleRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "14px 0",
      borderBottom: "1px solid #e2e8f0",
      gap: "12px",
    },
    checkbox: {
      width: "18px",
      height: "18px",
    },
  };

  return (
    <div style={styles.page}>
      <div style={styles.wrapper}>
        <div style={styles.card}>
          <div style={styles.title}>Mental Arithmetic Trainer</div>
          <div style={styles.subtitle}>
            Train sempoa-style mental arithmetic with addition, mixed add/sub, multiplication, and exact-division drills.
          </div>

          <div style={styles.modeRow}>
            {[
              ["addition", "Addition"],
              ["subtraction", "Add / Sub"],
              ["multiplication", "Multiplication"],
              ["division", "Division"],
            ].map(([value, label]) => (
              <button
                key={value}
                style={mode === value ? styles.activeModeButton : styles.modeButton}
                onClick={() => setMode(value)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={styles.badgeRow}>
            <div style={styles.badge}>{difficulty}</div>
            <div style={styles.badge}>{mode}</div>
            <div style={styles.badge}>{digits}-digit</div>
            <div style={styles.badge}>{count} items</div>
            <div style={styles.badge}>{flashMs} ms flash</div>
          </div>

          <div style={styles.modeHint}>{modeDescription}</div>

          <div style={styles.displayBox}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "#cbd5e1", fontSize: "14px" }}>
              <div>
                {phase === "idle" && "Press Start"}
                {phase === "showing" && "Watch carefully"}
                {phase === "input" && "Type the final answer"}
                {phase === "result" && (result?.correct ? "Correct" : "Check the answer")}
              </div>
              <div>{flashMs} ms</div>
            </div>

            <div style={styles.progressOuter}>
              <div style={styles.progressInner} />
            </div>

            <div style={styles.stage}>
              {phase === "showing" ? (
                <div style={styles.number}>{visibleNumber || "•"}</div>
              ) : phase === "input" ? (
                <>
                  <div style={{ color: "#cbd5e1", marginBottom: "12px", fontSize: "18px" }}>What is the final answer?</div>
                  {visibleNumber ? <div style={styles.expressionText}>{visibleNumber}</div> : null}
                  <input
                    ref={inputRef}
                    style={styles.input}
                    value={userInput}
                    onChange={(e) => setUserInput(sanitizeSignedIntegerInput(e.target.value))}
                    placeholder="Answer"
                  />
                  <button style={styles.button} onClick={submitAnswer}>Submit Answer</button>
                </>
              ) : phase === "result" ? (
                <>
                  <div style={{ ...styles.bigText, color: result?.correct ? "#4ade80" : "#fbbf24" }}>
                    {result?.correct ? "Correct!" : "Not quite"}
                  </div>
                  <div style={styles.smallText}>Your answer: {result?.parsed}</div>
                  <div style={styles.smallText}>Correct answer: {answer}</div>
                  <div style={{ color: "#94a3b8", marginTop: "8px" }}>Input time: {formatMs(result?.inputMs)}</div>
                </>
              ) : (
                <>
                  <div style={styles.bigText}>Ready?</div>
                  <div style={styles.smallText}>
                    Focus on each flash, keep updating the value in your head, then type the final answer.
                  </div>
                </>
              )}
            </div>
          </div>

          <div style={styles.controls}>
            <button style={styles.button} onClick={startRound}>Start</button>
            <button style={styles.secondaryButton} onClick={stopRound}>Stop</button>
            <button style={styles.secondaryButton} onClick={practiceWithoutFlash}>Practice Without Flash</button>
          </div>
        </div>

        <div style={{ display: "grid", gap: "20px" }}>
          <div style={styles.card}>
            <div style={{ ...styles.title, fontSize: "24px" }}>Session Stats</div>
            <div style={styles.statGrid}>
              <div style={styles.statBox}>
                <div style={styles.statLabel}>Accuracy</div>
                <div style={styles.statValue}>{accuracy}%</div>
              </div>
              <div style={styles.statBox}>
                <div style={styles.statLabel}>Current Streak</div>
                <div style={styles.statValue}>{stats.streak}</div>
              </div>
              <div style={styles.statBox}>
                <div style={styles.statLabel}>Best Streak</div>
                <div style={styles.statValue}>{stats.bestStreak}</div>
              </div>
              <div style={styles.statBox}>
                <div style={styles.statLabel}>Avg Input Time</div>
                <div style={styles.statValue}>{formatMs(averageInputMs)}</div>
              </div>
            </div>
            <div style={styles.row}>
              <div style={styles.statBox}>
                <div style={styles.statLabel}>Attempted</div>
                <div style={styles.statValue}>{stats.attempted}</div>
              </div>
              <button style={styles.secondaryButton} onClick={resetStats}>Reset Stats</button>
            </div>
          </div>

          <div style={styles.card}>
            <div style={{ ...styles.title, fontSize: "24px" }}>Settings</div>

            <div style={styles.row}>
              <div>
                <label style={styles.label}>Digits per number</label>
                <input
                  style={styles.textInput}
                  type="number"
                  min="1"
                  max="9"
                  value={digits}
                  onChange={(e) => setDigits(parsePositiveInt(e.target.value, digits, 1, 9))}
                />
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>
                  Recommended: 1 to 3. Multiplication and division are internally capped to stay readable.
                </div>
              </div>

              <div>
                <label style={styles.label}>How many items</label>
                <input
                  style={styles.textInput}
                  type="number"
                  min="1"
                  max="50"
                  value={count}
                  onChange={(e) => setCount(parsePositiveInt(e.target.value, count, 1, 50))}
                />
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>
                  Recommended: 3 to 12. Multiplication uses at most 6 items, division at most 5.
                </div>
              </div>

              <div>
                <label style={styles.label}>Flash speed (ms)</label>
                <input
                  style={styles.textInput}
                  type="number"
                  min="50"
                  max="5000"
                  step="50"
                  value={flashMs}
                  onChange={(e) => setFlashMs(parsePositiveInt(e.target.value, flashMs, 50, 5000))}
                />
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>Lower is faster</div>
              </div>

              <div>
                <label style={styles.label}>Gap between items (ms)</label>
                <input
                  style={styles.textInput}
                  type="number"
                  min="0"
                  max="5000"
                  step="50"
                  value={gapMs}
                  onChange={(e) => setGapMs(parsePositiveInt(e.target.value, gapMs, 0, 5000))}
                />
                <div style={{ fontSize: "12px", color: "#64748b", marginTop: "6px" }}>Set 0 for no gap</div>
              </div>
            </div>

            <div style={styles.toggleRow}>
              <div>
                <div style={{ fontWeight: 600 }}>Allow carrying</div>
                <div style={{ fontSize: "14px", color: "#64748b" }}>Only affects addition mode.</div>
              </div>
              <input
                type="checkbox"
                style={styles.checkbox}
                checked={allowCarry}
                onChange={(e) => setAllowCarry(e.target.checked)}
              />
            </div>

            <div style={{ ...styles.toggleRow, borderBottom: "none" }}>
              <div>
                <div style={{ fontWeight: 600 }}>Auto-start next round</div>
                <div style={{ fontSize: "14px", color: "#64748b" }}>Continue practice automatically.</div>
              </div>
              <input
                type="checkbox"
                style={styles.checkbox}
                checked={autoNext}
                onChange={(e) => setAutoNext(e.target.checked)}
              />
            </div>
          </div>

          <div style={styles.card}>
            <div style={{ ...styles.title, fontSize: "24px" }}>Quick Keys</div>
            <div style={{ color: "#475569", lineHeight: 1.9 }}>
              <div><strong>S</strong>: start or restart</div>
              <div><strong>N</strong>: new round</div>
              <div><strong>Enter</strong>: submit answer</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
