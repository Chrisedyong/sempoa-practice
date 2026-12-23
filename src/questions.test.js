import assert from "node:assert/strict";
import { test } from "node:test";
import { MODES, explainStep, generateQuestion, limitsFor, techniqueFor } from "./questions.js";
import { DEFAULT_SETTINGS, LEVELS, cleanSettings, levelOf, levelSettings } from "./settings.js";
import { EMPTY_PROGRESS, cleanProgress, dayStreak, lastWeek, recordAnswer } from "./progress.js";

const ROUNDS = 300;

function eachQuestion(settings, check) {
  for (let i = 0; i < ROUNDS; i++) check(generateQuestion(settings));
}

test("every mode returns whole running totals that end at the answer", () => {
  for (const { id } of MODES) {
    for (const digits of [1, 2, 9]) {
      eachQuestion({ mode: id, digits, count: 5, allowCarry: true }, (q) => {
        assert.equal(q.steps.length, 5);
        assert.equal(q.tokens.length, 5);
        assert.ok(q.totals.every(Number.isSafeInteger));
        assert.equal(q.totals.at(-1), q.answer);
        const js = q.expression.replaceAll("−", "-").replaceAll("×", "*").replaceAll("÷", "/");
        assert.equal(Function(`return ${js}`)(), q.answer);
      });
    }
  }
});

test("addition without carrying never carries, even at the longest length", () => {
  const maxCount = limitsFor("addition", false).count[1];
  for (const digits of [1, 2, 3, 9]) {
    for (const count of [1, 2, 5, maxCount, 50]) {
      eachQuestion({ mode: "addition", digits, count, allowCarry: false }, (q) => {
        assert.equal(q.steps.length, Math.min(count, maxCount));
        for (const { value } of q.steps) assert.equal(String(value).length, digits);
        for (let column = 0; column < digits; column++) {
          const sum = q.steps.reduce((acc, { value }) => acc + (Math.floor(value / 10 ** column) % 10), 0);
          assert.ok(sum <= 9, q.expression);
        }
      });
    }
  }
});

test("counts are clamped to what the mode supports", () => {
  assert.equal(generateQuestion({ mode: "multiplication", digits: 9, count: 50 }).steps.length, 6);
  assert.equal(generateQuestion({ mode: "division", digits: 9, count: 1 }).steps.length, 2);
});

test("friend drills stay on the sempoa and mostly use their technique", () => {
  for (const [mode, technique, ceiling] of [["friends5", "small", 9], ["friends10", "big", 49]]) {
    eachQuestion({ mode, count: 10 }, (q) => {
      assert.ok(q.totals.every((total) => total >= 0 && total <= ceiling), q.expression);
      const used = q.steps.slice(1).map(({ op, value }, i) => techniqueFor(q.totals[i], op, value));
      assert.equal(used[0], technique);
      assert.ok(used.filter((t) => t === technique).length >= 5, q.expression);
    });
  }
});

test("steps are explained with the right friend", () => {
  assert.equal(explainStep(3, { op: "+", value: 4 }), "Add 5, take away 1");
  assert.equal(explainStep(6, { op: "−", value: 3 }), "Take away 5, add 2");
  assert.equal(explainStep(8, { op: "+", value: 7 }), "Add 10, take away 3");
  assert.equal(explainStep(12, { op: "−", value: 7 }), "Take away 10, add 3");
  assert.equal(explainStep(1, { op: "+", value: 2 }), null);
  assert.equal(explainStep(2, { op: "−", value: 7 }), null);
});

test("levels are recognised in every mode", () => {
  for (const { id: mode } of MODES) {
    LEVELS.forEach((_, index) => {
      assert.equal(levelOf({ ...DEFAULT_SETTINGS, mode, ...levelSettings(index, mode) }), index);
    });
  }
  assert.equal(levelOf({ ...DEFAULT_SETTINGS, flashMs: 1234 }), -1);
});

test("damaged saved data falls back safely", () => {
  assert.deepEqual(cleanSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(cleanSettings({ mode: "nope", digits: "x", theme: "pink" }), DEFAULT_SETTINGS);
  assert.equal(cleanSettings({ count: 9999 }).count, 50);
  assert.deepEqual(cleanProgress({ attempted: "x", days: { a: null } }), EMPTY_PROGRESS);
});

test("progress tracks runs, days and the last week", () => {
  const monday = new Date(2026, 2, 2, 20);
  const tuesday = new Date(2026, 2, 3, 8);
  const wednesday = new Date(2026, 2, 4, 8);
  let p = recordAnswer(EMPTY_PROGRESS, true, 1000, monday);
  p = recordAnswer(p, true, 1000, tuesday);
  p = recordAnswer(p, false, 1000, tuesday);
  assert.equal(p.bestStreak, 2);
  assert.equal(p.streak, 0);
  assert.equal(dayStreak(p.days, tuesday), 2);
  assert.equal(dayStreak(p.days, wednesday), 2);
  assert.equal(dayStreak(p.days, new Date(2026, 2, 5)), 0);
  assert.deepEqual(lastWeek(p.days, tuesday).map((d) => d.correct), [0, 0, 0, 0, 0, 1, 1]);
});
