import test from 'node:test';
import assert from 'node:assert/strict';
import { findSmoothedReviewDate, toUtcDayKey } from '../src/services/loadBalancer.js';

test('findSmoothedReviewDate keeps targetDate when below dailyReviewCap', () => {
  const minDate = new Date('2026-01-10T00:00:00.000Z');
  const targetDate = new Date('2026-01-15T12:00:00.000Z');
  const counts = new Map([['2026-01-15', 2]]);

  const chosen = findSmoothedReviewDate({
    targetDate,
    dailyReviewCap: 5,
    existingCountsByDay: counts,
    minDate,
  });

  assert.equal(toUtcDayKey(chosen), '2026-01-15');
});

test('findSmoothedReviewDate spills over within +/- 2-day window (+1, -1, +2, -2)', () => {
  const minDate = new Date('2026-01-10T00:00:00.000Z');
  const targetDate = new Date('2026-01-15T00:00:00.000Z');

  // Target full -> spills to +1 (Jan 16)
  let chosen = findSmoothedReviewDate({
    targetDate,
    dailyReviewCap: 3,
    existingCountsByDay: new Map([['2026-01-15', 3]]),
    minDate,
  });
  assert.equal(toUtcDayKey(chosen), '2026-01-16');

  // Target and +1 full -> spills to -1 (Jan 14)
  chosen = findSmoothedReviewDate({
    targetDate,
    dailyReviewCap: 3,
    existingCountsByDay: new Map([
      ['2026-01-15', 3],
      ['2026-01-16', 3],
    ]),
    minDate,
  });
  assert.equal(toUtcDayKey(chosen), '2026-01-14');
});

test('findSmoothedReviewDate skips past days and picks least loaded when all are full', () => {
  const minDate = new Date('2026-01-15T00:00:00.000Z');
  const targetDate = new Date('2026-01-15T00:00:00.000Z');

  // Jan 13, 14 are in the past; Jan 15, 16, 17 are all >= cap
  const counts = new Map([
    ['2026-01-15', 5],
    ['2026-01-16', 4],
    ['2026-01-17', 3],
  ]);

  const chosen = findSmoothedReviewDate({
    targetDate,
    dailyReviewCap: 3,
    existingCountsByDay: counts,
    minDate,
  });

  assert.equal(toUtcDayKey(chosen), '2026-01-17');
});
