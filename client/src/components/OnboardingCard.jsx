import { useState } from 'react';
import { Link2, Sparkles } from 'lucide-react';
import { api } from '../lib/api';

export function OnboardingCard({ user, onComplete }) {
  const [leetcodeUsername, setLeetcodeUsername] = useState(user.leetcodeUsername || '');
  const [dailyReviewCap, setDailyReviewCap] = useState(user.dailyReviewCap || 5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api.updateAutopilot({
        leetcodeUsername: leetcodeUsername.trim(),
        dailyReviewCap: Number(dailyReviewCap),
        autopilotEnabled: true,
      });
      onComplete(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-10 rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-xl">
      <div className="flex items-center gap-2.5 mb-2">
        <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <Link2 className="w-5 h-5" />
        </div>
        <h2 className="text-xl font-bold text-white">Link Your LeetCode Account</h2>
      </div>
      <p className="text-sm text-slate-400 mb-6">
        Enter your public LeetCode username once. AlgoRecall will immediately import your recent
        accepted submissions and schedule your SM-2 review queue.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            LeetCode Username
          </label>
          <input
            type="text"
            required
            value={leetcodeUsername}
            onChange={(e) => setLeetcodeUsername(e.target.value)}
            placeholder="e.g. neal_wu"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Daily Review Cap (cards/day)
          </label>
          <input
            type="number"
            min={1}
            max={50}
            required
            value={dailyReviewCap}
            onChange={(e) => setDailyReviewCap(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          {loading ? 'Hydrating Recent Submissions...' : 'Start Autopilot Sync'}
        </button>
      </form>
    </div>
  );
}
