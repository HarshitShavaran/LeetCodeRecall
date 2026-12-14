import express from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { syncUserSubmissions } from '../services/syncService.js';

const router = express.Router();

const autopilotSchema = z.object({
  leetcodeUsername: z.string().trim().min(1).max(64).optional(),
  dailyReviewCap: z.number().int().min(1).max(50).optional(),
  autopilotEnabled: z.boolean().optional(),
  digestTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

router.patch('/autopilot', requireAuth, async (req, res, next) => {
  try {
    const parsed = autopilotSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid autopilot configuration' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const prevUsername = user.leetcodeUsername;
    const { leetcodeUsername, dailyReviewCap, autopilotEnabled, digestTime } = parsed.data;

    if (leetcodeUsername !== undefined) user.leetcodeUsername = leetcodeUsername;
    if (dailyReviewCap !== undefined) user.dailyReviewCap = dailyReviewCap;
    if (autopilotEnabled !== undefined) user.autopilotEnabled = autopilotEnabled;
    if (digestTime !== undefined) user.digestTime = digestTime;

    await user.save();

    let syncResult = null;
    if (leetcodeUsername && leetcodeUsername !== prevUsername) {
      try {
        syncResult = await syncUserSubmissions(user);
      } catch (syncErr) {
        syncResult = { error: syncErr.message };
      }
    }

    return res.json({
      user: {
        id: user._id,
        email: user.email,
        leetcodeUsername: user.leetcodeUsername,
        dailyReviewCap: user.dailyReviewCap,
        autopilotEnabled: user.autopilotEnabled,
        lastSyncedAt: user.lastSyncedAt,
        digestTime: user.digestTime,
      },
      syncResult,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
