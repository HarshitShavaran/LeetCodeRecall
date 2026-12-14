import express from 'express';
import { ReviewCard } from '../models/ReviewCard.js';
import { requireAuth } from '../middleware/auth.js';
import { computeReviewForecast, computeTopicMastery } from '../services/analytics.js';

const router = express.Router();

router.get('/heatmap', requireAuth, async (req, res, next) => {
  try {
    const cards = await ReviewCard.find({ userId: req.userId })
      .populate('problemId', 'topics difficulty')
      .lean();

    const topics = computeTopicMastery(cards);
    return res.json({ topics });
  } catch (err) {
    return next(err);
  }
});

router.get('/forecast', requireAuth, async (req, res, next) => {
  try {
    const cards = await ReviewCard.find({ userId: req.userId })
      .select('nextReviewDate')
      .lean();

    const forecast = computeReviewForecast(cards, 30);
    return res.json({ forecast });
  } catch (err) {
    return next(err);
  }
});

export default router;
