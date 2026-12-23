// Progress lives in memory only, so every visit starts fresh and nobody sees another person's results.
export const EMPTY_PROGRESS = {
  attempted: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  totalInputMs: 0,
};

export function recordAnswer(progress, correct, inputMs) {
  const streak = correct ? progress.streak + 1 : 0;
  return {
    attempted: progress.attempted + 1,
    correct: progress.correct + (correct ? 1 : 0),
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    totalInputMs: progress.totalInputMs + inputMs,
  };
}
