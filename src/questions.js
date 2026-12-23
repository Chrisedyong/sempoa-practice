export const MODES = [
  { id: "addition", label: "Addition", about: "Classic sempoa addition, with or without carrying." },
  { id: "subtraction", label: "Add / Sub", about: "Start from the first number, then add or subtract each one that follows." },
  { id: "multiplication", label: "Multiply", about: "Multiply the factors in the order they appear." },
  { id: "division", label: "Divide", about: "Divide step by step. Every answer is a whole number." },
  { id: "friends5", label: "Small friends", about: "Practise making 5. For example, +4 becomes +5 −1." },
  { id: "friends10", label: "Big friends", about: "Practise making 10. For example, +7 becomes +10 −3." },
];

const MAX_FACTOR = 12;

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clamp(value, [min, max]) {
  return Math.min(max, Math.max(min, value));
}

// The digits and count each mode can really use.
export function limitsFor(mode, allowCarry) {
  switch (mode) {
    case "subtraction":
      return { digits: [1, 9], count: [2, 50] };
    case "multiplication":
      return { digits: [1, 2], count: [2, 6] };
    case "division":
      return { digits: [1, 2], count: [2, 5] };
    case "friends5":
    case "friends10":
      return { digits: [1, 1], count: [2, 20] };
    default:
      // Every number has a leading digit of at least 1, so ten of them must carry.
      return { digits: [1, 9], count: [1, allowCarry ? 50 : 9] };
  }
}

function applyStep(total, { op, value }) {
  if (op === "−") return total - value;
  if (op === "×") return total * value;
  if (op === "÷") return total / value;
  return total + value;
}

function buildQuestion(steps, showPlus = true) {
  const totals = [];
  for (const step of steps) {
    totals.push(totals.length === 0 ? step.value : applyStep(totals.at(-1), step));
  }
  const tokens = steps.map(({ op, value }, index) =>
    index === 0 || (op === "+" && !showPlus) ? String(value) : `${op} ${value}`
  );
  return {
    steps,
    totals,
    tokens,
    answer: totals.at(-1),
    expression: steps.map(({ op, value }, index) => (index === 0 ? value : `${op} ${value}`)).join(" "),
  };
}

function randomNumber(digits) {
  return randInt(10 ** (digits - 1), 10 ** digits - 1);
}

// Splits one column's total (at most 9) between the numbers, so it can never carry.
function splitColumn(count, min) {
  const total = randInt(Math.max(count * min, count === 1 ? min : 5), 9);
  const extra = total - count * min;
  const cuts = Array.from({ length: count - 1 }, () => randInt(0, extra)).sort((a, b) => a - b);
  return Array.from({ length: count }, (_, i) => min + (cuts[i] ?? extra) - (cuts[i - 1] ?? 0));
}

function addition(digits, count, allowCarry) {
  let values;
  if (allowCarry) {
    values = Array.from({ length: count }, () => randomNumber(digits));
  } else {
    values = Array(count).fill(0);
    for (let column = 0; column < digits; column++) {
      const parts = splitColumn(count, column === 0 ? 1 : 0);
      values = values.map((value, i) => value * 10 + parts[i]);
    }
  }
  return buildQuestion(values.map((value) => ({ op: "+", value })), false);
}

function subtraction(digits, count) {
  return buildQuestion(
    Array.from({ length: count }, () => ({
      op: Math.random() < 0.5 ? "+" : "−",
      value: randomNumber(digits),
    }))
  );
}

function multiplication(digits, count) {
  const high = Math.min(MAX_FACTOR, 10 ** digits - 1);
  return buildQuestion(Array.from({ length: count }, () => ({ op: "×", value: randInt(1, high) })));
}

function division(digits, count) {
  const high = Math.min(MAX_FACTOR, 10 ** digits - 1);
  const divisors = Array.from({ length: count - 1 }, () => randInt(1, high));
  const answer = randInt(1, high) * (Math.random() < 0.35 ? -1 : 1);
  const start = divisors.reduce((product, value) => product * value, answer);
  return buildQuestion([start, ...divisors].map((value) => ({ op: "÷", value })));
}

// Which finger technique a one-digit step needs on the ones rod:
// "direct", "small" (via 5), "big" (via 10) or "mixed" (via 10 and 5 together).
export function techniqueFor(total, op, value) {
  const ones = total % 10;
  const fitsAdd = (n) => ones + n <= 9 && (ones % 5) + (n % 5) <= 4;
  const fitsSub = (n) => n <= ones && n % 5 <= ones % 5;

  if (op === "+") {
    if (fitsAdd(value)) return "direct";
    if (ones + value <= 9) return "small";
    return fitsSub(10 - value) ? "big" : "mixed";
  }
  if (fitsSub(value)) return "direct";
  if (value <= ones) return "small";
  return fitsAdd(10 - value) ? "big" : "mixed";
}

// Explains a step in friend terms, or returns null when there is nothing to explain.
export function explainStep(total, { op, value }) {
  if ((op !== "+" && op !== "−") || value > 9 || total < 0) return null;
  if (op === "−" && value > total) return null;
  const technique = techniqueFor(total, op, value);
  if (technique === "direct") return null;
  const base = technique === "small" ? 5 : 10;
  const friend = base - value;
  return op === "+" ? `Add ${base}, take away ${friend}` : `Take away ${base}, add ${friend}`;
}

function friends(technique, count) {
  const ceiling = technique === "small" ? 9 : 49;
  const steps = [{ op: "+", value: randInt(1, 8) }];
  let total = steps[0].value;

  while (steps.length < count) {
    const last = steps.at(-1);
    const moves = [];
    for (let value = 1; value <= 9; value++) {
      if (total + value <= ceiling) moves.push({ op: "+", value });
      if (total - value >= 0) moves.push({ op: "−", value });
    }
    // Do not simply undo the previous step when there is another choice.
    const fresh = moves.filter((move) => steps.length === 1 || move.value !== last.value || move.op === last.op);
    const matches = (list) => list.filter(({ op, value }) => techniqueFor(total, op, value) === technique);
    const options = [matches(fresh), matches(moves), fresh, moves].find((list) => list.length > 0);
    const step = options[randInt(0, options.length - 1)];
    steps.push(step);
    total = applyStep(total, step);
  }
  return buildQuestion(steps);
}

export function generateQuestion({ mode, digits, count, allowCarry }) {
  const limits = limitsFor(mode, allowCarry);
  const d = clamp(digits, limits.digits);
  const n = clamp(count, limits.count);
  if (mode === "subtraction") return subtraction(d, n);
  if (mode === "multiplication") return multiplication(d, n);
  if (mode === "division") return division(d, n);
  if (mode === "friends5") return friends("small", n);
  if (mode === "friends10") return friends("big", n);
  return addition(d, n, allowCarry);
}
