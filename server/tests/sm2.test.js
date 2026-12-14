import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTY_BUDGET_SEC,
  calculateNextSM2,
  inferQuality,
} from '../src/services/sm2.js';

test('inferQuality respects difficulty budgets and flags', () => {
  assert.equal(inferQuality({ difficulty: 'Easy', timeTakenSec: 600 }), 5);
  assert.equal(inferQuality({ difficulty: 'Easy', timeTakenSec: DIFFICULTY_BUDGET_SEC.Easy }), 5);
  assert.equal(inferQuality({ difficulty: 'Easy', timeTakenSec: 1050 }), 4); // <= 130% (1170s)
  assert.equal(inferQuality({ difficulty: 'Easy', timeTakenSec: 1300 }), 3); // > 130%

  assert.equal(inferQuality({ difficulty: 'Medium', timeTakenSec: 1800 }), 5);
  assert.equal(inferQuality({ difficulty: 'Hard', timeTakenSec: 2700 }), 5);
  assert.equal(inferQuality({ difficulty: 'Medium', timeTakenSec: 300, neededHint: true }), 3);
  assert.equal(inferQuality({ difficulty: 'Hard', timeTakenSec: 300, failed: true }), 1);
});

test('calculateNextSM2 progresses intervals (1 -> 6 -> I*EF) on q >= 3', () => {
  const baseDate = new Date('2026-01-01T00:00:00.000Z');

  // Rep 0 -> 1, interval 1
  const r1 = calculateNextSM2({
    easeFactor: 2.5,
    intervalDays: 1,
    repetitions: 0,
    quality: 5,
    now: baseDate,
  });
  assert.equal(r1.repetitions, 1);
  assert.equal(r1.intervalDays, 1);
  assert.equal(r1.easeFactor, 2.6);
  assert.equal(r1.nextReviewDate.toISOString(), '2026-01-02T00:00:00.000Z');

  // Rep 1 -> 2, interval 6
  const r2 = calculateNextSM2({
    easeFactor: r1.easeFactor,
    intervalDays: r1.intervalDays,
    repetitions: r1.repetitions,
    quality: 4,
    now: baseDate,
  });
  assert.equal(r2.repetitions, 2);
  assert.equal(r2.intervalDays, 6);
  assert.equal(r2.easeFactor, 2.6);

  // Rep 2 -> 3, interval round(6 * EF')
  const r3 = calculateNextSM2({
    easeFactor: r2.easeFactor,
    intervalDays: r2.intervalDays,
    repetitions: r2.repetitions,
    quality: 5,
    now: baseDate,
  });
  assert.equal(r3.repetitions, 3);
  assert.equal(r3.easeFactor, 2.7);
  assert.equal(r3.intervalDays, Math.round(6 * 2.7)); // 16
});

test('calculateNextSM2 resets repetitions and interval on q < 3 and clamps EF >= 1.3', () => {
  const res = calculateNextSM2({
    easeFactor: 1.35,
    intervalDays: 15,
    repetitions: 4,
    quality: 1,
    now: new Date('2026-01-01T00:00:00.000Z'),
  });
  assert.equal(res.repetitions, 0);
  assert.equal(res.intervalDays, 1);
  assert.equal(res.easeFactor, 1.3);
});
