export function ForecastChart({ forecast, dailyReviewCap = 5 }) {
  if (!forecast || forecast.length === 0) return null;

  const maxCount = Math.max(dailyReviewCap, ...forecast.map((d) => d.count), 1);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold text-white">30-Day Review Load Forecast</h3>
          <p className="text-xs text-slate-400">
            Projected daily reviews (daily cap: {dailyReviewCap} cards)
          </p>
        </div>
      </div>

      <div className="relative h-44 flex items-end gap-1 pt-4 pb-2 border-b border-slate-800">
        {forecast.map((day) => {
          const heightPct = Math.round((day.count / maxCount) * 100);
          const overCap = day.count > dailyReviewCap;
          return (
            <div
              key={day.date}
              className="group relative flex-1 h-full flex items-end"
            >
              <div
                style={{ height: `${Math.max(day.count > 0 ? 8 : 2, heightPct)}%` }}
                className={`w-full rounded-t transition-all ${
                  day.count === 0
                    ? 'bg-slate-800/70'
                    : overCap
                    ? 'bg-amber-500/80 group-hover:bg-amber-400'
                    : 'bg-indigo-500/80 group-hover:bg-indigo-400'
                }`}
              />
              <div className="pointer-events-none hidden group-hover:block absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-20 whitespace-nowrap rounded bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] text-slate-200 shadow-lg">
                {day.date}: <span className="font-semibold">{day.count}</span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-between text-[11px] text-slate-500 mt-2">
        <span>{forecast[0]?.date}</span>
        <span>{forecast[Math.floor(forecast.length / 2)]?.date}</span>
        <span>{forecast[forecast.length - 1]?.date}</span>
      </div>
    </div>
  );
}
