function getScoreColor(score) {
  if (score >= 80) return 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200';
  if (score >= 60) return 'border-sky-500/40 bg-sky-500/15 text-sky-200';
  if (score >= 40) return 'border-amber-500/40 bg-amber-500/15 text-amber-200';
  return 'border-rose-500/40 bg-rose-500/15 text-rose-200';
}

export function TopicHeatmap({ topics, selectedTopic, onSelectTopic }) {
  if (!topics || topics.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-8 text-center text-sm text-slate-400">
        No topic data yet. Sync some LeetCode problems to populate your Topic Mastery Heatmap.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">Topic Mastery Heatmap</h3>
          <p className="text-xs text-slate-400">
            Click any topic to filter your review queue. Weakest topics appear first.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-slate-400">
          <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">&lt;40 Weak</span>
          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">40–59 Fair</span>
          <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30">60–79 Good</span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">80+ Mastered</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {topics.map((item) => {
          const active = selectedTopic === item.topic;
          return (
            <button
              key={item.topic}
              onClick={() => onSelectTopic(active ? null : item.topic)}
              className={`text-left rounded-xl border p-3.5 transition cursor-pointer ${getScoreColor(
                item.score
              )} ${active ? 'ring-2 ring-indigo-400' : 'hover:brightness-110'}`}
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-xs font-semibold truncate">{item.topic}</span>
                <span className="text-sm font-bold font-mono">{item.score}</span>
              </div>
              <div className="flex items-center justify-between text-[11px] opacity-80">
                <span>{item.count} solved</span>
                <span>{item.dueCount} due</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
