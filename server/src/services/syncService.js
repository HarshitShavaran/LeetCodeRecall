import { Problem } from '../models/Problem.js';
import { ReviewCard } from '../models/ReviewCard.js';
import { fetchQuestionMetadata, fetchRecentAcceptedSubmissions } from './leetcode.js';
import { STALE_TIMER_MS, calculateNextSM2, inferQuality } from './sm2.js';
import { scheduleWithLoadSmoothing } from './loadBalancer.js';

/**
 * Sync recent accepted submissions from LeetCode for a user.
 * Creates new ReviewCards for newly solved problems and auto-grades due cards
 * that have an active, non-stale timer running.
 */
export async function syncUserSubmissions(user, deps = {}) {
  if (!user.leetcodeUsername) {
    return { created: 0, autoGraded: 0, totalFetched: 0 };
  }

  const getSubmissions = deps.fetchRecentAcceptedSubmissions || fetchRecentAcceptedSubmissions;
  const getQuestionMeta = deps.fetchQuestionMetadata || fetchQuestionMetadata;
  const now = deps.now || new Date();

  const submissions = await getSubmissions(user.leetcodeUsername, 20);

  // Deduplicate by titleSlug, keeping the most recent submission per problem
  const latestBySlug = new Map();
  for (const sub of submissions) {
    const existing = latestBySlug.get(sub.titleSlug);
    if (!existing || sub.submittedAt > existing.submittedAt) {
      latestBySlug.set(sub.titleSlug, sub);
    }
  }

  let created = 0;
  let autoGraded = 0;

  for (const sub of latestBySlug.values()) {
    let problem = await Problem.findOne({ slug: sub.titleSlug });
    if (!problem) {
      const meta = await getQuestionMeta(sub.titleSlug);
      if (!meta) continue;
      problem = await Problem.findOneAndUpdate(
        { slug: meta.slug },
        { $setOnInsert: meta },
        { upsert: true, new: true }
      );
    }

    const existingCard = await ReviewCard.findOne({
      userId: user._id,
      problemId: problem._id,
    });

    if (!existingCard) {
      const targetDate = new Date(sub.submittedAt.getTime() + 24 * 60 * 60 * 1000);
      const nextReviewDate = await scheduleWithLoadSmoothing({
        userId: user._id,
        targetDate,
        dailyReviewCap: user.dailyReviewCap || 5,
        now,
      });
      await ReviewCard.create({
        userId: user._id,
        problemId: problem._id,
        easeFactor: 2.5,
        intervalDays: 1,
        repetitions: 0,
        nextReviewDate,
      });
      created += 1;
      continue;
    }

    const isDue = existingCard.nextReviewDate <= now;
    const timerStart = existingCard.activeTimerStartedAt;
    const isTimerValid =
      timerStart &&
      now.getTime() - timerStart.getTime() <= STALE_TIMER_MS &&
      sub.submittedAt >= timerStart;

    if (isDue && isTimerValid) {
      const timeTakenSec = Math.max(1, Math.round((sub.submittedAt.getTime() - timerStart.getTime()) / 1000));
      const quality = inferQuality({
        difficulty: problem.difficulty,
        timeTakenSec,
      });
      const next = calculateNextSM2({
        easeFactor: existingCard.easeFactor,
        intervalDays: existingCard.intervalDays,
        repetitions: existingCard.repetitions,
        quality,
        now,
      });
      const smoothedDate = await scheduleWithLoadSmoothing({
        userId: user._id,
        excludeCardId: existingCard._id,
        targetDate: next.nextReviewDate,
        dailyReviewCap: user.dailyReviewCap || 5,
        now,
      });

      existingCard.easeFactor = next.easeFactor;
      existingCard.intervalDays = next.intervalDays;
      existingCard.repetitions = next.repetitions;
      existingCard.nextReviewDate = smoothedDate;
      existingCard.activeTimerStartedAt = null;
      existingCard.history.push({
        reviewedAt: now,
        quality,
        timeTakenSec,
        autoGraded: true,
      });
      await existingCard.save();
      autoGraded += 1;
    }
  }

  user.lastSyncedAt = now;
  await user.save();

  return {
    created,
    autoGraded,
    totalFetched: submissions.length,
  };
}
