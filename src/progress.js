export const EMPTY_PROGRESS = {
  attempted: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  totalInputMs: 0,
  days: {},
};

export function dayKey(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function daysBefore(date, offset) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset);
}

export function recordAnswer(progress, correct, inputMs, now = new Date()) {
  const streak = correct ? progress.streak + 1 : 0;
  const key = dayKey(now);
  const day = progress.days[key] ?? { attempted: 0, correct: 0 };
  return {
    attempted: progress.attempted + 1,
    correct: progress.correct + (correct ? 1 : 0),
    streak,
    bestStreak: Math.max(progress.bestStreak, streak),
    totalInputMs: progress.totalInputMs + inputMs,
    days: {
      ...progress.days,
      [key]: { attempted: day.attempted + 1, correct: day.correct + (correct ? 1 : 0) },
    },
  };
}

// Days practised in a row. Today only breaks the streak once it is over.
export function dayStreak(days, now = new Date()) {
  let offset = days[dayKey(now)] ? 0 : 1;
  let length = 0;
  while (days[dayKey(daysBefore(now, offset))]) {
    length++;
    offset++;
  }
  return length;
}

export function lastWeek(days, now = new Date()) {
  return [6, 5, 4, 3, 2, 1, 0].map((offset) => {
    const date = daysBefore(now, offset);
    const { attempted, correct } = days[dayKey(date)] ?? { attempted: 0, correct: 0 };
    return { key: dayKey(date), date, attempted, correct };
  });
}

export function cleanProgress(saved) {
  const progress = { ...EMPTY_PROGRESS };
  for (const key of ["attempted", "correct", "streak", "bestStreak", "totalInputMs"]) {
    if (Number.isFinite(saved?.[key]) && saved[key] >= 0) progress[key] = saved[key];
  }
  if (saved?.days && typeof saved.days === "object") {
    progress.days = Object.fromEntries(
      Object.entries(saved.days).filter(
        ([, day]) => Number.isFinite(day?.attempted) && Number.isFinite(day?.correct)
      )
    );
  }
  return progress;
}
