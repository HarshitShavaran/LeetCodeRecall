import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

const BUDGET_MINUTES = {
  Easy: 15,
  Medium: 30,
  Hard: 45,
};

function formatDuration(totalSec) {
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

/**
 * Timestamp-based stopwatch resilient to background tab throttling via Page Visibility API.
 */
export function Stopwatch({ startedAt, difficulty }) {
  const startMs = startedAt ? new Date(startedAt).getTime() : null;
  const [elapsedSec, setElapsedSec] = useState(() =>
    startMs ? Math.max(0, Math.floor((Date.now() - startMs) / 1000)) : 0
  );

  useEffect(() => {
    if (!startMs) {
      setElapsedSec(0);
      return;
    }

    const syncElapsed = () => {
      setElapsedSec(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };

    syncElapsed();
    const interval = setInterval(syncElapsed, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncElapsed();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [startMs]);

  if (!startMs) return null;

  const budgetMin = BUDGET_MINUTES[difficulty] ?? 30;
  const overBudget = elapsedSec > budgetMin * 60;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-mono font-medium border ${
        overBudget
          ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
      }`}
      title={`Target budget: ${budgetMin}m`}
    >
      <Timer className="w-3.5 h-3.5 animate-pulse" />
      {formatDuration(elapsedSec)} / {budgetMin}m
    </span>
  );
}
