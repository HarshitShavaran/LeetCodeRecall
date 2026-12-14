import { ReviewCard } from '../models/ReviewCard.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_OFFSETS = [0, 1, -1, 2, -2];

export function toUtcDayKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

export function startOfUtcDay(date) {
  const d = new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

/**
 * Pure load-smoothing selector within a +/- 2-day window (FR-3.5).
 * Prefers the target date, then nearest adjacent days (+1, -1, +2, -2)
 * that are not in the past and have fewer cards than dailyReviewCap.
 */
export function findSmoothedReviewDate({
  targetDate,
  dailyReviewCap = 5,
  existingCountsByDay = new Map(),
  minDate = new Date(),
}) {
  const targetDay = startOfUtcDay(targetDate);
  const minDay = startOfUtcDay(minDate);

  const candidates = [];
  for (const offset of WINDOW_OFFSETS) {
    const candidate = new Date(targetDay.getTime() + offset * DAY_MS);
    if (candidate < minDay) continue;
    const key = toUtcDayKey(candidate);
    const count = existingCountsByDay.get(key) || 0;
    if (count < dailyReviewCap) {
      return candidate;
    }
    candidates.push({ candidate, count });
  }

  if (candidates.length === 0) {
    return targetDay;
  }

  // All days in window are at cap: pick the least loaded day (preserving offset priority on ties)
  candidates.sort((a, b) => a.count - b.count);
  return candidates[0].candidate;
}

/**
 * Queries the user's scheduled cards in the +/- 2-day window and returns a load-smoothed Date.
 */
export async function scheduleWithLoadSmoothing({
  userId,
  excludeCardId = null,
  targetDate,
  dailyReviewCap = 5,
  now = new Date(),
}) {
  const targetDay = startOfUtcDay(targetDate);
  const windowStart = new Date(targetDay.getTime() - 2 * DAY_MS);
  const windowEnd = new Date(targetDay.getTime() + 3 * DAY_MS - 1);

  const query = {
    userId,
    nextReviewDate: { $gte: windowStart, $lte: windowEnd },
  };
  if (excludeCardId) {
    query._id = { $ne: excludeCardId };
  }

  const nearbyCards = await ReviewCard.find(query).select('nextReviewDate').lean();
  const counts = new Map();
  for (const c of nearbyCards) {
    const key = toUtcDayKey(c.nextReviewDate);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return findSmoothedReviewDate({
    targetDate,
    dailyReviewCap,
    existingCountsByDay: counts,
    minDate: now,
  });
}
