export const LEVEL_UP_AFTER = 5;
export const FLASH_RANGE = [50, 5000];
export const GAP_RANGE = [0, 5000];

// `factors` replaces the number settings in multiply and divide, where long chains get hard quickly.
export const LEVELS = [
  { digits: 1, count: 3, flashMs: 1500, gapMs: 400, allowCarry: false, factors: { digits: 1, count: 2 } },
  { digits: 1, count: 5, flashMs: 1100, gapMs: 300, allowCarry: true, factors: { digits: 1, count: 3 } },
  { digits: 2, count: 6, flashMs: 900, gapMs: 250, allowCarry: true, factors: { digits: 2, count: 3 } },
  { digits: 3, count: 10, flashMs: 700, gapMs: 200, allowCarry: true, factors: { digits: 2, count: 4 } },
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
  beadAnswer: false,
  sound: true,
  speak: false,
  theme: "auto",
  lang: "en",
};

export const THEMES = ["auto", "light", "dark", "christmas"];

// Auto dresses up for December, then goes back to following the device by itself.
export function themeToShow(theme, now = new Date()) {
  return theme === "auto" && now.getMonth() === 11 ? "christmas" : theme;
}

// Only device preferences are remembered. Mode, level and speed start fresh for the next person.
export function packSettings({ lang, theme, sound, speak }) {
  return { lang, theme, sound, speak };
}

// Saved data may be old or damaged, so keep only valid values.
export function loadSettings(saved) {
  const settings = { ...DEFAULT_SETTINGS };
  if (THEMES.includes(saved?.theme)) settings.theme = saved.theme;
  if (["en", "id"].includes(saved?.lang)) settings.lang = saved.lang;
  else if (navigator.language?.startsWith("id")) settings.lang = "id";
  if (typeof saved?.sound === "boolean") settings.sound = saved.sound;
  if (typeof saved?.speak === "boolean") settings.speak = saved.speak;
  return settings;
}

// What the sempoa shows at the start of each lesson step, and what it should show at the end.
export const LESSON_BEADS = [
  { start: 0, goal: 3 },
  { start: 0, goal: 7 },
  { start: 0, goal: 42 },
  { start: 2, goal: 4 },
  { start: 3, goal: 7 },
  { start: 8, goal: 15 },
  { start: 12, goal: 5 },
  { start: 6, goal: 9 },
];
