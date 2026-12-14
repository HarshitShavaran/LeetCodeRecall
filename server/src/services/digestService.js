import { ReviewCard } from '../models/ReviewCard.js';
import { toUtcDayKey } from './loadBalancer.js';

const DIFFICULTY_RANK = { Hard: 3, Medium: 2, Easy: 1 };

export async function dispatchDailyDigestForUser(user, now = new Date()) {
  const todayKey = toUtcDayKey(now);
  if (user.lastDigestSentDate === todayKey) return null;

  const currentHHMM = now.toISOString().slice(11, 16);
  if (currentHHMM < (user.digestTime || '08:00')) return null;

  const dueCards = await ReviewCard.find({
    userId: user._id,
    nextReviewDate: { $lte: now },
  })
    .populate('problemId')
    .lean();

  if (dueCards.length === 0) return null;

  dueCards.sort((a, b) => {
    const dateDiff = new Date(a.nextReviewDate) - new Date(b.nextReviewDate);
    if (dateDiff !== 0) return dateDiff;
    return (DIFFICULTY_RANK[b.problemId?.difficulty] || 0) - (DIFFICULTY_RANK[a.problemId?.difficulty] || 0);
  });

  const cap = user.dailyReviewCap || 5;
  const topCards = dueCards.slice(0, cap);

  const payload = {
    to: user.email,
    subject: `AlgoRecall Daily Digest: ${topCards.length} problem${topCards.length > 1 ? 's' : ''} due today`,
    items: topCards.map((c) => ({
      title: c.problemId?.title,
      difficulty: c.problemId?.difficulty,
      url: c.problemId?.url,
    })),
  };

  if (process.env.DIGEST_WEBHOOK_URL) {
    await fetch(process.env.DIGEST_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } else {
    console.log(`[Digest Preview -> ${user.email}] ${payload.subject}:`, payload.items.map((i) => i.title).join(', '));
  }

  user.lastDigestSentDate = todayKey;
  await user.save();

  return payload;
}
