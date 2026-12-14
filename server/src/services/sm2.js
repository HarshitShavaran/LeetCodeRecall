export const DIFFICULTY_BUDGET_SEC = {
  Easy: 15 * 60,
  Medium: 30 * 60,
  Hard: 45 * 60,
};

export const QUICK_GRADE_QUALITY = {
  Again: 1,
  Hard: 3,
  Good: 4,
  Easy: 5,
};

export const STALE_TIMER_MS = 2 * 60 * 60 * 1000; // 2 hours

/**
 * Infer SM-2 quality (0-5) from solve duration, difficulty budget, and hint/fail flags.
 */
export function inferQuality({ difficulty = 'Medium', timeTakenSec = 0, neededHint = false, failed = false }) {
  if (failed) return 1;
  if (neededHint) return 3;

  const budget = DIFFICULTY_BUDGET_SEC[difficulty] ?? DIFFICULTY_BUDGET_SEC.Medium;
  if (timeTakenSec <= budget) return 5;
  if (timeTakenSec <= budget * 1.3) return 4;
  return 3;
}

/**
 * Compute next SM-2 state deterministically.
 */
export function calculateNextSM2({
  easeFactor = 2.5,
  intervalDays = 1,
  repetitions = 0,
  quality,
  now = new Date(),
}) {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  const rawEf = easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const nextEaseFactor = Number(Math.max(1.3, rawEf).toFixed(4));

  let nextRepetitions;
  let nextIntervalDays;

  if (q < 3) {
    nextRepetitions = 0;
    nextIntervalDays = 1;
  } else {
    if (repetitions === 0) {
      nextIntervalDays = 1;
    } else if (repetitions === 1) {
      nextIntervalDays = 6;
    } else {
      nextIntervalDays = Math.max(1, Math.round(intervalDays * nextEaseFactor));
    }
    nextRepetitions = repetitions + 1;
  }

  const nextReviewDate = new Date(now.getTime() + nextIntervalDays * 24 * 60 * 60 * 1000);

  return {
    easeFactor: nextEaseFactor,
    intervalDays: nextIntervalDays,
    repetitions: nextRepetitions,
    nextReviewDate,
    quality: q,
  };
}
