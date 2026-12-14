import express from 'express';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { syncUserSubmissions } from '../services/syncService.js';
import { getWorkerStatus } from '../workers/autopilotWorker.js';

const router = express.Router();
const MANUAL_SYNC_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes (FR-2.3)

router.get('/status', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('lastSyncedAt autopilotEnabled leetcodeUsername');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({
      autopilotEnabled: user.autopilotEnabled,
      leetcodeUsername: user.leetcodeUsername,
      lastSyncedAt: user.lastSyncedAt,
      worker: getWorkerStatus(),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/trigger', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (!user.leetcodeUsername) {
      return res.status(400).json({ error: 'Link a LeetCode username first' });
    }

    if (user.lastSyncedAt) {
      const elapsedMs = Date.now() - user.lastSyncedAt.getTime();
      if (elapsedMs < MANUAL_SYNC_COOLDOWN_MS) {
        const retryAfterSec = Math.ceil((MANUAL_SYNC_COOLDOWN_MS - elapsedMs) / 1000);
        return res.status(429).json({
          error: `Sync rate-limited. Try again in ${retryAfterSec}s.`,
          retryAfterSec,
        });
      }
    }

    const result = await syncUserSubmissions(user);
    return res.json({
      ok: true,
      lastSyncedAt: user.lastSyncedAt,
      ...result,
    });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'LeetCode sync failed' });
  }
});

export default router;
