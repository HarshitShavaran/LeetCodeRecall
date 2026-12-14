import { toUtcDayKey, startOfUtcDay } from './loadBalancer.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Compute normalized 0-100 mastery score per topic:
 * 40% recent recall rate (q >= 3) + 40% normalized EF + 20% solved volume (capped at 10).
 */
export function computeTopicMastery(cards) {
  const topicMap = new Map();

  for (const card of cards) {
    const topics = card.problemId?.topics || [];
    if (topics.length === 0) continue;

    const recentHistory = (card.history || []).slice(-5);
    const hasHistory = recentHistory.length > 0;
    const recallRate = hasHistory
      ? recentHistory.filter((h) => h.quality >= 3).length / recentHistory.length
      : 0.6;

    for (const topic of topics) {
      if (!topicMap.has(topic)) {
        topicMap.set(topic, {
          topic,
          count: 0,
          efSum: 0,
          recallSum: 0,
          dueCount: 0,
        });
      }
      const entry = topicMap.get(topic);
      entry.count += 1;
      entry.efSum += card.easeFactor ?? 2.5;
      entry.recallSum += recallRate;
      if (card.nextReviewDate && new Date(card.nextReviewDate) <= new Date()) {
        entry.dueCount += 1;
      }
    }
  }

  const results = [];
  for (const entry of topicMap.values()) {
    const avgEf = entry.efSum / entry.count;
    const avgRecall = entry.recallSum / entry.count;
    const normalizedEf = Math.max(0, Math.min(1, (avgEf - 1.3) / (2.8 - 1.3)));
    const volumeFactor = Math.min(1, entry.count / 10);

    const score = Math.round((0.4 * avgRecall + 0.4 * normalizedEf + 0.2 * volumeFactor) * 100);

    results.push({
      topic: entry.topic,
      score,
      count: entry.count,
      dueCount: entry.dueCount,
      avgEaseFactor: Number(avgEf.toFixed(2)),
      recallRate: Math.round(avgRecall * 100),
    });
  }

  return results.sort((a, b) => a.score - b.score || b.count - a.count);
}

/**
 * Compute 30-day review load forecast starting from today (UTC).
 */
export function computeReviewForecast(cards, days = 30, now = new Date()) {
  const start = startOfUtcDay(now);
  const counts = new Map();

  for (const card of cards) {
    if (!card.nextReviewDate) continue;
    const key = toUtcDayKey(card.nextReviewDate);
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const forecast = [];
  for (let i = 0; i < days; i += 1) {
    const day = new Date(start.getTime() + i * DAY_MS);
    const date = toUtcDayKey(day);
    forecast.push({
      date,
      count: counts.get(date) || 0,
    });
  }

  return forecast;
}
