import cron from 'node-cron';
import { User } from '../models/User.js';
import { syncUserSubmissions } from '../services/syncService.js';
import { dispatchDailyDigestForUser } from '../services/digestService.js';

const POLL_CRON = '*/15 * * * *';
const MAX_RETRIES = 3;

const workerState = {
  enabled: true,
  isRunning: false,
  lastRunAt: null,
  lastSuccessAt: null,
  lastError: null,
  lastSummary: { usersProcessed: 0, created: 0, autoGraded: 0, failed: 0 },
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function syncWithBackoff(user) {
  let attempt = 0;
  while (attempt <= MAX_RETRIES) {
    try {
      return await syncUserSubmissions(user);
    } catch (err) {
      attempt += 1;
      if (attempt > MAX_RETRIES) throw err;
      const baseMs = 1000 * Math.pow(2, attempt - 1);
      const jitterMs = Math.floor(Math.random() * 500);
      await sleep(baseMs + jitterMs);
    }
  }
}

export async function runAutopilotCycle() {
  if (workerState.isRunning) {
    return workerState.lastSummary;
  }

  workerState.isRunning = true;
  workerState.lastRunAt = new Date();
  workerState.lastError = null;

  const summary = { usersProcessed: 0, created: 0, autoGraded: 0, failed: 0 };

  try {
    const users = await User.find({
      autopilotEnabled: true,
      leetcodeUsername: { $ne: null },
    });

    for (const user of users) {
      try {
        const res = await syncWithBackoff(user);
        await dispatchDailyDigestForUser(user).catch((digestErr) => {
          console.error('Digest dispatch error:', digestErr.message);
        });
        summary.usersProcessed += 1;
        summary.created += res.created;
        summary.autoGraded += res.autoGraded;
      } catch (err) {
        summary.failed += 1;
        workerState.lastError = err.message;
      }
      // Small spacing between users for upstream rate-limit protection
      await sleep(300);
    }

    workerState.lastSummary = summary;
    if (summary.failed === 0) {
      workerState.lastSuccessAt = new Date();
    }
  } catch (err) {
    workerState.lastError = err.message;
  } finally {
    workerState.isRunning = false;
  }

  return summary;
}

export function getWorkerStatus() {
  return { ...workerState };
}

export function startAutopilotWorker() {
  const task = cron.schedule(POLL_CRON, () => {
    runAutopilotCycle().catch((err) => {
      console.error('Autopilot cron cycle error:', err);
    });
  });
  console.log('Autopilot worker scheduled (every 15 minutes)');
  return task;
}
