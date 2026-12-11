import { useState, type FormEvent } from 'react';
import { Lock, Mail, Sparkles, Ticket, User as UserIcon } from 'lucide-react';
import { apiClient, ApiError } from '../api/client';
import type { User } from '../types';

interface AuthViewProps {
  onAuthenticated: (token: string, user: User) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result =
        mode === 'login'
          ? await apiClient.login({ email, password })
          : await apiClient.register({ name, email, password });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete request');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: 'user' | 'admin') {
    setMode('login');
    setError(null);
    if (role === 'admin') {
      setEmail('admin@eventhub.com');
      setPassword('Admin@1234');
    } else {
      setEmail('user@eventhub.com');
      setPassword('User@1234');
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(99,102,241,0.18),_transparent_45%),radial-gradient(circle_at_bottom_left,_rgba(16,185,129,0.12),_transparent_45%)]" />

      <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/75 shadow-2xl backdrop-blur-xl lg:grid-cols-5">
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-600/20 via-slate-900 to-slate-900 p-8 lg:col-span-2 lg:p-10">
          <div>
            <div className="inline-flex items-center gap-2.5 rounded-2xl border border-indigo-400/25 bg-indigo-500/10 px-3.5 py-2">
              <Ticket className="h-5 w-5 text-indigo-400" />
              <span className="text-sm font-semibold text-indigo-200">EventHub</span>
            </div>
            <h1 className="mt-6 text-3xl font-bold tracking-tight text-white">
              Discover live experiences. Book in seconds.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Browse concerts, tech summits, sports finals, and live theatre with real-time seat
              availability, instant confirmation, and flexible pre-event cancellations.
            </p>
          </div>

          <div className="mt-8 space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              Quick Demo Credentials
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('user')}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-left text-xs transition hover:border-indigo-500 hover:bg-indigo-500/10"
              >
                <p className="font-semibold text-white">Demo Member</p>
                <p className="truncate text-slate-400">user@eventhub.com</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-left text-xs transition hover:border-emerald-500 hover:bg-emerald-500/10"
              >
                <p className="font-semibold text-emerald-300">Demo Admin</p>
                <p className="truncate text-slate-400">admin@eventhub.com</p>
              </button>
            </div>
          </div>
        </div>

        <div className="p-8 lg:col-span-3 lg:p-10">
          <div role="tablist" aria-label="Authentication mode" className="flex rounded-xl border border-slate-800 bg-slate-950/70 p-1">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
                mode === 'register'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <h2 className="mt-6 text-2xl font-bold text-white">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {mode === 'login'
              ? 'Enter your credentials to access events and bookings.'
              : 'Register to book tickets and manage your reservations.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-sm font-medium text-slate-300">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-slate-300">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-500" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
