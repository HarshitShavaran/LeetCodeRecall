import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  ExternalLink,
  FileText,
  LogOut,
  RefreshCw,
  Settings,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { api } from '../lib/api';
import { Stopwatch } from './Stopwatch';
import { OnboardingCard } from './OnboardingCard';
import { TopicHeatmap } from './TopicHeatmap';
import { ForecastChart } from './ForecastChart';
import { NotesDrawer } from './NotesDrawer';

const DIFFICULTY_STYLES = {
  Easy: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Medium: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  Hard: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const QUICK_GRADES = [
  { label: 'Again', sub: 'q=1', cls: 'border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300' },
  { label: 'Hard', sub: 'q=3', cls: 'border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300' },
  { label: 'Good', sub: 'q=4', cls: 'border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-300' },
  { label: 'Easy', sub: 'q=5', cls: 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300' },
];

export function Dashboard({ user, setUser }) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('due');
  const [syncMessage, setSyncMessage] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [neededHintMap, setNeededHintMap] = useState({});
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [activeNotesCard, setActiveNotesCard] = useState(null);

  const heatmapQuery = useQuery({
    queryKey: ['analytics', 'heatmap'],
    queryFn: api.getHeatmap,
    enabled: Boolean(user.leetcodeUsername),
  });

  const forecastQuery = useQuery({
    queryKey: ['analytics', 'forecast'],
    queryFn: api.getForecast,
    enabled: Boolean(user.leetcodeUsername),
  });

  const saveNotesMutation = useMutation({
    mutationFn: ({ cardId, notes }) => api.saveNotes(cardId, notes),
    onSuccess: (data) => {
      setActiveNotesCard(data.card);
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    },
  });

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setSyncMessage('Browser notifications are not supported in this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      const count = dueQuery.data?.cards?.length || 0;
      new Notification('AlgoRecall Reminders Enabled', {
        body: count > 0 ? `You have ${count} problem(s) due today.` : 'You are all caught up for today!',
      });
    } else {
      setSyncMessage('Notification permission was not granted.');
    }
  };

  const dueQuery = useQuery({
    queryKey: ['cards', 'due'],
    queryFn: api.getDueCards,
    enabled: Boolean(user.leetcodeUsername),
    refetchInterval: 60_000,
  });

  const allQuery = useQuery({
    queryKey: ['cards', 'all'],
    queryFn: api.getAllCards,
    enabled: Boolean(user.leetcodeUsername),
    refetchInterval: 60_000,
  });

  const syncStatusQuery = useQuery({
    queryKey: ['sync', 'status'],
    queryFn: api.getSyncStatus,
    enabled: Boolean(user.leetcodeUsername),
    refetchInterval: 30_000,
  });

  const invalidateCards = () => {
    queryClient.invalidateQueries({ queryKey: ['cards'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
  };

  const syncMutation = useMutation({
    mutationFn: api.triggerSync,
    onSuccess: (data) => {
      setUser((prev) => ({ ...prev, lastSyncedAt: data.lastSyncedAt }));
      setSyncMessage(`Synced ${data.totalFetched} submissions (${data.created} new, ${data.autoGraded} auto-graded).`);
      invalidateCards();
    },
    onError: (err) => {
      setSyncMessage(err.message);
    },
  });

  const startTimerMutation = useMutation({
    mutationFn: api.startTimer,
    onSuccess: () => {
      invalidateCards();
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ cardId, body }) => api.reviewCard(cardId, body),
    onSuccess: () => {
      invalidateCards();
    },
  });

  const handleSolveClick = async (card) => {
    window.open(card.problemId.url, '_blank', 'noopener,noreferrer');
    startTimerMutation.mutate(card._id);
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    queryClient.clear();
  };

  if (!user.leetcodeUsername || showSettings) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <header className="border-b border-slate-800/80 bg-slate-900/40 backdrop-blur">
          <div className="max-w-5xl mx-auto px-4 py-3.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5 text-indigo-400" />
              <span className="font-bold text-lg text-white">AlgoRecall</span>
            </div>
            <div className="flex items-center gap-3">
              {showSettings && user.leetcodeUsername && (
                <button
                  onClick={() => setShowSettings(false)}
                  className="text-xs text-slate-300 hover:text-white px-3 py-1.5 rounded-lg border border-slate-700 cursor-pointer"
                >
                  Back to Queue
                </button>
              )}
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </div>
        </header>
        <div className="px-4 pb-12">
          <OnboardingCard
            user={user}
            onComplete={(data) => {
              setUser(data.user);
              setShowSettings(false);
              if (data.syncResult && !data.syncResult.error) {
                setSyncMessage(
                  `Initial hydration complete: ${data.syncResult.created} problems imported.`
                );
              }
              invalidateCards();
            }}
          />
        </div>
      </div>
    );
  }

  const rawDueCards = dueQuery.data?.cards || [];
  const totalDue = dueQuery.data?.totalDue || 0;
  const rawAllCards = allQuery.data?.cards || [];

  const filterByTopic = (list) =>
    selectedTopic
      ? list.filter((c) => (c.problemId?.topics || []).includes(selectedTopic))
      : list;

  const dueCards = filterByTopic(rawDueCards);
  const allCards = filterByTopic(rawAllCards);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-1.5 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-bold text-base leading-tight text-white">AlgoRecall</h1>
              <p className="text-xs text-slate-400">
                @{user.leetcodeUsername} · Cap {user.dailyReviewCap}/day
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {syncStatusQuery.data && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
                  syncStatusQuery.data.worker?.isRunning
                    ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                    : syncStatusQuery.data.autopilotEnabled
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
                title={
                  syncStatusQuery.data.lastSyncedAt
                    ? `Last synced: ${new Date(syncStatusQuery.data.lastSyncedAt).toLocaleString()}`
                    : 'Autopilot 15-minute polling'
                }
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    syncStatusQuery.data.worker?.isRunning
                      ? 'bg-indigo-400 animate-ping'
                      : syncStatusQuery.data.autopilotEnabled
                      ? 'bg-emerald-400 animate-pulse'
                      : 'bg-slate-500'
                  }`}
                />
                {syncStatusQuery.data.worker?.isRunning
                  ? 'Polling...'
                  : syncStatusQuery.data.autopilotEnabled
                  ? 'Autopilot 15m'
                  : 'Autopilot Off'}
              </span>
            )}
            <button
              onClick={() => syncMutation.mutate()}
              disabled={syncMutation.isPending}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-xs font-medium text-indigo-300 transition disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
              {syncMutation.isPending ? 'Syncing...' : 'Sync Now'}
            </button>
            <button
              onClick={handleEnableNotifications}
              className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 cursor-pointer"
              title="Enable Browser Reminders"
            >
              <Bell className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 cursor-pointer"
              title="Autopilot Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg border border-slate-800 text-slate-400 hover:text-rose-300 hover:border-slate-700 cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {syncMessage && (
          <div className="mb-6 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-300">
            <span>{syncMessage}</span>
            <button
              onClick={() => setSyncMessage('')}
              className="text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('due')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                tab === 'due'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              Due Today ({dueCards.length}
              {totalDue > dueCards.length ? ` of ${totalDue}` : ''})
            </button>
            <button
              onClick={() => setTab('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                tab === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              All Tracked ({allCards.length})
            </button>
            <button
              onClick={() => setTab('analytics')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                tab === 'analytics'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Analytics
            </button>
            {selectedTopic && (
              <button
                onClick={() => setSelectedTopic(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-xs text-indigo-300 hover:bg-indigo-500/25 cursor-pointer"
              >
                Topic: {selectedTopic}
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {user.lastSyncedAt && (
            <span className="text-xs text-slate-500">
              Last synced: {new Date(user.lastSyncedAt).toLocaleTimeString()}
            </span>
          )}
        </div>

        {tab === 'analytics' ? (
          <div className="space-y-6">
            <TopicHeatmap
              topics={heatmapQuery.data?.topics || []}
              selectedTopic={selectedTopic}
              onSelectTopic={(topic) => {
                setSelectedTopic(topic);
                if (topic) setTab('all');
              }}
            />
            <ForecastChart
              forecast={forecastQuery.data?.forecast || []}
              dailyReviewCap={user.dailyReviewCap || 5}
            />
          </div>
        ) : tab === 'due' ? (
          dueQuery.isLoading ? (
            <div className="text-sm text-slate-400 py-12 text-center">Loading due queue...</div>
          ) : dueCards.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
              <h2 className="text-lg font-semibold text-white mb-1">All caught up for today!</h2>
              <p className="text-sm text-slate-400">
                {allCards.length > 0
                  ? `You have ${allCards.length} tracked problems scheduled for upcoming days.`
                  : 'Solve a problem on LeetCode and click Sync Now to start building your queue.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {dueCards.map((card) => {
                const problem = card.problemId;
                const neededHint = Boolean(neededHintMap[card._id]);
                return (
                  <div
                    key={card._id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5 mb-2">
                          <h3 className="text-base font-semibold text-white">{problem.title}</h3>
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                              DIFFICULTY_STYLES[problem.difficulty] || ''
                            }`}
                          >
                            {problem.difficulty}
                          </span>
                          <Stopwatch
                            startedAt={card.activeTimerStartedAt}
                            difficulty={problem.difficulty}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(problem.topics || []).slice(0, 5).map((topic) => (
                            <span
                              key={topic}
                              className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setActiveNotesCard(card)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 hover:border-slate-600 px-3 py-2 text-xs font-medium text-slate-300 transition cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Notes
                        </button>
                        <button
                          onClick={() => handleSolveClick(card)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
                        >
                          Solve on LeetCode
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                      <div className="text-xs text-slate-400 flex items-center gap-3">
                        <span>EF: {card.easeFactor.toFixed(2)}</span>
                        <span>Interval: {card.intervalDays}d</span>
                        <span>Reps: {card.repetitions}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {card.activeTimerStartedAt && (
                          <>
                            <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 mr-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={neededHint}
                                onChange={(e) =>
                                  setNeededHintMap((prev) => ({
                                    ...prev,
                                    [card._id]: e.target.checked,
                                  }))
                                }
                                className="rounded border-slate-700 bg-slate-950"
                              />
                              Needed Hint
                            </label>
                            <button
                              onClick={() =>
                                reviewMutation.mutate({
                                  cardId: card._id,
                                  body: { neededHint },
                                })
                              }
                              disabled={reviewMutation.isPending}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 px-3 py-1.5 text-xs font-medium text-indigo-300 transition cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              Auto-Grade
                            </button>
                          </>
                        )}

                        {QUICK_GRADES.map((g) => (
                          <button
                            key={g.label}
                            onClick={() =>
                              reviewMutation.mutate({
                                cardId: card._id,
                                body: { quickGrade: g.label },
                              })
                            }
                            disabled={reviewMutation.isPending}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${g.cls}`}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )
        ) : allQuery.isLoading ? (
          <div className="text-sm text-slate-400 py-12 text-center">Loading tracked cards...</div>
        ) : allCards.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center text-sm text-slate-400">
            No problems tracked yet. Click Sync Now to import your recent LeetCode submissions.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/40">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-3">Problem</th>
                  <th className="px-4 py-3">Difficulty</th>
                  <th className="px-4 py-3">Next Review</th>
                  <th className="px-4 py-3">Interval</th>
                  <th className="px-4 py-3">EF</th>
                  <th className="px-4 py-3 text-right">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {allCards.map((card) => (
                  <tr key={card._id} className="hover:bg-slate-900/60">
                    <td className="px-4 py-3 font-medium text-white">
                      <a
                        href={card.problemId?.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-indigo-400 inline-flex items-center gap-1"
                      >
                        {card.problemId?.title}
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full border font-medium ${
                          DIFFICULTY_STYLES[card.problemId?.difficulty] || ''
                        }`}
                      >
                        {card.problemId?.difficulty}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {new Date(card.nextReviewDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{card.intervalDays}d</td>
                    <td className="px-4 py-3 text-xs text-slate-300">
                      {card.easeFactor.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setActiveNotesCard(card)}
                        className="inline-flex items-center gap-1 text-xs text-slate-300 hover:text-indigo-300 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {card.notes ? 'Edit' : 'Add'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
      <NotesDrawer
        card={activeNotesCard}
        onClose={() => setActiveNotesCard(null)}
        onSave={(cardId, notes) => saveNotesMutation.mutate({ cardId, notes })}
        isSaving={saveNotesMutation.isPending}
      />
    </div>
  );
}
