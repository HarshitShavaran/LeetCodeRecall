import { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';
import { api } from '../lib/api';

function GoogleIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.5 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
      />
    </svg>
  );
}

export function AuthPage() {
  const [error, setError] = useState('');
  const [googleReady, setGoogleReady] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authError = params.get('auth_error');
    if (authError) {
      setError(authError);
      window.history.replaceState({}, '', window.location.pathname);
    }

    api
      .getAuthProviders()
      .then((res) => setGoogleReady(Boolean(res.google)))
      .catch(() => {});
  }, []);

  const handleGoogleSignIn = () => {
    if (!googleReady) {
      setError(
        'Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env.'
      );
      return;
    }
    window.location.href = '/api/auth/google';
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <Zap className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">AlgoRecall</h1>
        </div>
        <p className="text-sm text-slate-400 mb-6">
          Autopilot LeetCode spaced repetition. Sign in with Google, link your handle once, and
          review on schedule.
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-slate-700 bg-slate-950 hover:bg-slate-800/80 py-3 px-4 text-sm font-semibold text-white transition cursor-pointer"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </div>
    </div>
  );
}
