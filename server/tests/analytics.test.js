import test from 'node:test';
import assert from 'node:assert/strict';
import { computeReviewForecast, computeTopicMastery } from '../src/services/analytics.js';

test('computeTopicMastery aggregates topic scores between 0 and 100 sorted weakest first', () => {
  const cards = [
    {
      easeFactor: 2.8,
      nextReviewDate: new Date('2099-01-01T00:00:00.000Z'),
      problemId: { topics: ['Arrays', 'Hash Table'] },
      history: [{ quality: 5 }, { quality: 5 }],
    },
    {
      easeFactor: 1.4,
      nextReviewDate: new Date('2020-01-01T00:00:00.000Z'),
      problemId: { topics: ['Dynamic Programming'] },
      history: [{ quality: 1 }, { quality: 2 }],
    },
  ];

  const topics = computeTopicMastery(cards);
  assert.equal(topics.length, 3);
  assert.equal(topics[0].topic, 'Dynamic Programming');
  assert.ok(topics[0].score < topics[1].score);
  assert.equal(topics[0].dueCount, 1);
  assert.equal(topics[0].recallRate, 0);
});

test('computeReviewForecast returns 30 daily buckets with accurate counts', () => {
  const now = new Date('2026-03-01T00:00:00.000Z');
  const cards = [
    { nextReviewDate: new Date('2026-03-01T10:00:00.000Z') },
    { nextReviewDate: new Date('2026-03-01T18:00:00.000Z') },
    { nextReviewDate: new Date('2026-03-05T00:00:00.000Z') },
  ];

  const forecast = computeReviewForecast(cards, 30, now);
  assert.equal(forecast.length, 30);
  assert.deepEqual(forecast[0], { date: '2026-03-01', count: 2 });
  assert.deepEqual(forecast[4], { date: '2026-03-05', count: 1 });
  assert.deepEqual(forecast[1], { date: '2026-03-02', count: 0 });
});
