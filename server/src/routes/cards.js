import express from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { ReviewCard } from '../models/ReviewCard.js';
import { requireAuth } from '../middleware/auth.js';
import {
  QUICK_GRADE_QUALITY,
  STALE_TIMER_MS,
  calculateNextSM2,
  inferQuality,
} from '../services/sm2.js';
import { scheduleWithLoadSmoothing } from '../services/loadBalancer.js';

const router = express.Router();

const DIFFICULTY_RANK = { Hard: 3, Medium: 2, Easy: 1 };

const notesSchema = z.object({
  notes: z.string().max(20000),
});

function sanitizeMarkdownNotes(raw) {
  return raw
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '');
}

const reviewSchema = z.object({
  quickGrade: z.enum(['Again', 'Hard', 'Good', 'Easy']).optional(),
  quality: z.number().int().min(0).max(5).optional(),
  timeTakenSec: z.number().min(0).optional(),
  neededHint: z.boolean().optional(),
  failed: z.boolean().optional(),
});

router.get('/due', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const now = new Date();
    const dueCards = await ReviewCard.find({
      userId: req.userId,
      nextReviewDate: { $lte: now },
    }).populate('problemId');

    dueCards.sort((a, b) => {
      const dateDiff = a.nextReviewDate.getTime() - b.nextReviewDate.getTime();
      if (dateDiff !== 0) return dateDiff;
      const diffA = DIFFICULTY_RANK[a.problemId?.difficulty] || 0;
      const diffB = DIFFICULTY_RANK[b.problemId?.difficulty] || 0;
      return diffB - diffA;
    });

    const cap = user.dailyReviewCap || 5;
    return res.json({
      cards: dueCards.slice(0, cap),
      totalDue: dueCards.length,
      dailyReviewCap: cap,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const cards = await ReviewCard.find({ userId: req.userId })
      .populate('problemId')
      .sort({ nextReviewDate: 1 });
    return res.json({ cards });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/start-timer', requireAuth, async (req, res, next) => {
  try {
    const card = await ReviewCard.findOne({
      _id: req.params.id,
      userId: req.userId,
    }).populate('problemId');

    if (!card) {
      return res.status(404).json({ error: 'Review card not found' });
    }

    card.activeTimerStartedAt = new Date();
    await card.save();

    return res.json({ card });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/review', requireAuth, async (req, res, next) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid review payload' });
    }

    const card = await ReviewCard.findOne({
      _id: req.params.id,
      userId: req.userId,
    }).populate('problemId');

    if (!card) {
      return res.status(404).json({ error: 'Review card not found' });
    }

    const now = new Date();
    const { quickGrade, quality: explicitQuality, timeTakenSec, neededHint, failed } = parsed.data;

    let elapsedSec = timeTakenSec;
    if (elapsedSec === undefined && card.activeTimerStartedAt) {
      const diffMs = now.getTime() - card.activeTimerStartedAt.getTime();
      if (diffMs >= 0 && diffMs <= STALE_TIMER_MS) {
        elapsedSec = Math.round(diffMs / 1000);
      }
    }
    elapsedSec = elapsedSec ?? 0;

    let q;
    if (quickGrade) {
      q = QUICK_GRADE_QUALITY[quickGrade];
    } else if (explicitQuality !== undefined) {
      q = explicitQuality;
    } else {
      q = inferQuality({
        difficulty: card.problemId?.difficulty || 'Medium',
        timeTakenSec: elapsedSec,
        neededHint: Boolean(neededHint),
        failed: Boolean(failed),
      });
    }

    const user = await User.findById(req.userId).select('dailyReviewCap').lean();
    const nextState = calculateNextSM2({
      easeFactor: card.easeFactor,
      intervalDays: card.intervalDays,
      repetitions: card.repetitions,
      quality: q,
      now,
    });
    const smoothedDate = await scheduleWithLoadSmoothing({
      userId: req.userId,
      excludeCardId: card._id,
      targetDate: nextState.nextReviewDate,
      dailyReviewCap: user?.dailyReviewCap || 5,
      now,
    });

    card.easeFactor = nextState.easeFactor;
    card.intervalDays = nextState.intervalDays;
    card.repetitions = nextState.repetitions;
    card.nextReviewDate = smoothedDate;
    card.activeTimerStartedAt = null;
    card.history.push({
      reviewedAt: now,
      quality: nextState.quality,
      timeTakenSec: elapsedSec,
      autoGraded: false,
    });

    await card.save();

    return res.json({ card });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/notes', requireAuth, async (req, res, next) => {
  try {
    const parsed = notesSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Valid notes string required (max 20,000 chars)' });
    }

    const sanitized = sanitizeMarkdownNotes(parsed.data.notes);
    const card = await ReviewCard.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: { notes: sanitized } },
      { new: true }
    ).populate('problemId');

    if (!card) {
      return res.status(404).json({ error: 'Review card not found' });
    }

    return res.json({ card });
  } catch (err) {
    return next(err);
  }
});

export default router;
