import assert from "node:assert/strict";
import { test } from "node:test";
import { MODES, explainStep, generateQuestion, limitsFor, techniqueFor } from "./questions.js";
import { DEFAULT_SETTINGS, LESSON_BEADS, LEVELS, levelOf, levelSettings, loadSettings, packSettings, themeToShow } from "./settings.js";
import { TEXT } from "./i18n.js";
import { EMPTY_PROGRESS, recordAnswer } from "./progress.js";

const ROUNDS = 300;

function eachQuestion(settings, check) {
  for (let i = 0; i < ROUNDS; i++) check(generateQuestion(settings));
}

test("every mode returns whole running totals that end at the answer", () => {
  for (const id of MODES) {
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
  assert.deepEqual(explainStep(3, { op: "+", value: 4 }), { op: "+", base: 5, friend: 1 });
  assert.deepEqual(explainStep(6, { op: "−", value: 3 }), { op: "−", base: 5, friend: 2 });
  assert.deepEqual(explainStep(8, { op: "+", value: 7 }), { op: "+", base: 10, friend: 3 });
  assert.deepEqual(explainStep(12, { op: "−", value: 7 }), { op: "−", base: 10, friend: 3 });
  assert.equal(explainStep(1, { op: "+", value: 2 }), null);
  assert.equal(explainStep(2, { op: "−", value: 7 }), null);
});

test("levels are recognised in every mode", () => {
  for (const mode of MODES) {
    LEVELS.forEach((_, index) => {
      assert.equal(levelOf({ ...DEFAULT_SETTINGS, mode, ...levelSettings(index, mode) }), index);
    });
  }
  assert.equal(levelOf({ ...DEFAULT_SETTINGS, flashMs: 1234 }), -1);
});

test("only device preferences are remembered between visits", () => {
  const used = { ...DEFAULT_SETTINGS, mode: "division", count: 9, theme: "dark", lang: "id", sound: false };
  const saved = JSON.parse(JSON.stringify(packSettings(used)));
  assert.deepEqual(loadSettings(saved), { ...DEFAULT_SETTINGS, theme: "dark", lang: "id", sound: false });
});

test("old or damaged saved settings fall back", () => {
  const damaged = { lang: "en", mode: "division", digits: 7, theme: "pink", sound: "loud" };
  assert.deepEqual(loadSettings(damaged), DEFAULT_SETTINGS);
  assert.doesNotThrow(() => loadSettings(null));
});

test("auto becomes the Christmas theme only in December", () => {
  assert.equal(themeToShow("auto", new Date(2026, 11, 1)), "christmas");
  assert.equal(themeToShow("auto", new Date(2027, 0, 1)), "auto");
  assert.equal(themeToShow("light", new Date(2026, 11, 25)), "light");
  assert.equal(themeToShow("christmas", new Date(2027, 5, 1)), "christmas");
});

test("both languages have the same texts", () => {
  const shape = (value) => {
    if (Array.isArray(value)) return value.map(shape);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)]));
    }
    return typeof value;
  };
  assert.deepEqual(shape(TEXT.id), shape(TEXT.en));
  assert.equal(TEXT.en.lesson.length, LESSON_BEADS.length);
  assert.equal(TEXT.en.levels.length, LEVELS.length);
  for (const mode of MODES) assert.ok(TEXT.en.modes[mode]);
});

test("progress tracks accuracy, runs and time", () => {
  let p = recordAnswer(EMPTY_PROGRESS, true, 1000);
  p = recordAnswer(p, true, 2000);
  p = recordAnswer(p, false, 3000);
  assert.deepEqual(p, { attempted: 3, correct: 2, streak: 0, bestStreak: 2, totalInputMs: 6000 });
});
