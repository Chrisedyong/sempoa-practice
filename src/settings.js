import { MODES, clamp } from "./questions.js";

export const LEVEL_UP_AFTER = 5;
export const FLASH_RANGE = [50, 5000];
export const GAP_RANGE = [0, 5000];

// `factors` replaces the number settings in multiply and divide, where long chains get hard quickly.
export const LEVELS = [
  { name: "Beginner", digits: 1, count: 3, flashMs: 1500, gapMs: 400, allowCarry: false, factors: { digits: 1, count: 2 } },
  { name: "Intermediate", digits: 1, count: 5, flashMs: 1100, gapMs: 300, allowCarry: true, factors: { digits: 1, count: 3 } },
  { name: "Advanced", digits: 2, count: 6, flashMs: 900, gapMs: 250, allowCarry: true, factors: { digits: 2, count: 3 } },
  { name: "Expert", digits: 3, count: 10, flashMs: 700, gapMs: 200, allowCarry: true, factors: { digits: 2, count: 4 } },
];

export function levelSettings(index, mode) {
  const { digits, count, flashMs, gapMs, allowCarry, factors } = LEVELS[index];
  const base = { digits, count, flashMs, gapMs, allowCarry };
  if (mode === "multiplication" || mode === "division") return { ...base, ...factors };
  if (mode === "friends5" || mode === "friends10") return { ...base, digits: 1 };
  return base;
}

// Index of the level these settings match, or -1 when they have been customised.
export function levelOf(settings) {
  return LEVELS.findIndex((_, index) =>
    Object.entries(levelSettings(index, settings.mode)).every(
      ([key, value]) => settings[key] === value || (key === "allowCarry" && settings.mode !== "addition")
    )
  );
}

export const DEFAULT_SETTINGS = {
  mode: "addition",
  ...levelSettings(0, "addition"),
  autoNext: true,
  levelUp: true,
  sound: true,
  speak: false,
  theme: "auto",
};

// Saved data may be old or damaged, so keep only values of the right type and range.
export function cleanSettings(saved) {
  const settings = { ...DEFAULT_SETTINGS };
  for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
    const value = saved?.[key];
    if (typeof value === typeof fallback && !Number.isNaN(value)) settings[key] = value;
  }
  if (!MODES.some(({ id }) => id === settings.mode)) settings.mode = DEFAULT_SETTINGS.mode;
  if (!["auto", "light", "dark"].includes(settings.theme)) settings.theme = "auto";
  settings.digits = clamp(Math.round(settings.digits), [1, 9]);
  settings.count = clamp(Math.round(settings.count), [1, 50]);
  settings.flashMs = clamp(settings.flashMs, FLASH_RANGE);
  settings.gapMs = clamp(settings.gapMs, GAP_RANGE);
  return settings;
}
