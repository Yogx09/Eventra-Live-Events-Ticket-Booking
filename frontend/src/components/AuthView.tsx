import { useState, type FormEvent } from 'react';
import { Lock, Mail, Moon, Sparkles, Sun, Ticket, User as UserIcon } from 'lucide-react';
import {
  PALETTE_OPTS,
  RiseTitle,
  Segmented,
  type CorbelPalette,
  type CorbelTheme
} from '@/components/ui/corbel-sales-dashboard';
import { apiClient, ApiError } from '../api/client';
import type { User } from '../types';

interface AuthViewProps {
  theme: CorbelTheme;
  palette: CorbelPalette;
  onThemeChange: (next: CorbelTheme) => void;
  onPaletteChange: (next: CorbelPalette) => void;
  onAuthenticated: (token: string, user: User) => void;
}

export function AuthView({
  theme,
  palette,
  onThemeChange,
  onPaletteChange,
  onAuthenticated
}: AuthViewProps) {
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
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-10">
      <div className="cb-mesh pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <div className="mb-4 flex w-full max-w-5xl items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[var(--cb-pill)] text-[var(--cb-on-pill)]">
            <Ticket className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight">EventHub</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1 rounded-full bg-[var(--cb-glass)] p-1 shadow-[inset_0_0_0_1px_var(--cb-rim)] sm:flex">
            {PALETTE_OPTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPaletteChange(p.id)}
                title={`${p.label} palette`}
                aria-label={`${p.label} palette`}
                aria-pressed={palette === p.id}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  palette === p.id
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                    : 'cb-muted hover:text-[var(--cb-text)]'
                }`}
              >
                <span className="grid h-3 w-3 grid-cols-2 overflow-hidden rounded-full">
                  {p.sw.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="cb-btn cb-btn-sm"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </div>

      <div className="cb-pane relative grid w-full max-w-5xl overflow-hidden p-3 sm:p-4 lg:grid-cols-5 lg:gap-4">
        <div className="cb-ocean flex flex-col justify-between p-7 sm:p-8 lg:col-span-2">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
              <Ticket className="h-4 w-4" />
              EventHub Live
            </div>
            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight">
              Discover live experiences. Book in seconds.
            </h2>
            <p className="cb-muted mt-3 text-sm leading-relaxed">
              Browse concerts, tech summits, sports finals, and live theatre with 3D seat maps,
              interactive E-Ticket passes, and flexible pre-event cancellations.
            </p>
          </div>

          <div className="mt-8 space-y-2.5 rounded-[18px] bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider opacity-85">
              <Sparkles className="h-3.5 w-3.5" />
              Quick Demo Credentials
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo('user')}
                className="rounded-xl bg-white/12 px-3 py-2 text-left text-xs transition hover:bg-white/20"
              >
                <p className="font-semibold">Demo Member</p>
                <p className="truncate opacity-75">user@eventhub.com</p>
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin')}
                className="rounded-xl bg-white/12 px-3 py-2 text-left text-xs transition hover:bg-white/20"
              >
                <p className="font-semibold">Demo Admin</p>
                <p className="truncate opacity-75">admin@eventhub.com</p>
              </button>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 lg:col-span-3">
          <div className="mb-5">
            <Segmented
              tabs
              label="Authentication mode"
              items={[
                { id: 'login', label: 'Sign In' },
                { id: 'register', label: 'Create Account' }
              ]}
              value={mode}
              onChange={(next) => {
                setMode(next as 'login' | 'register');
                setError(null);
              }}
            />
          </div>

          <RiseTitle text={mode === 'login' ? 'Welcome back' : 'Create account'} />
          <p className="cb-muted mt-1.5 text-sm">
            {mode === 'login'
              ? 'Enter your credentials to access upcoming events and bookings.'
              : 'Register to reserve seats and receive interactive E-Ticket passes.'}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-2xl px-4 py-3 text-sm font-semibold"
              style={{ background: 'var(--cb-down-soft)', color: 'var(--cb-down)' }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="cb-muted mb-1.5 block text-xs font-semibold">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="cb-faint pointer-events-none absolute top-3 left-3.5 h-4 w-4" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="cb-input pl-10"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="cb-muted mb-1.5 block text-xs font-semibold">
                Email Address
              </label>
              <div className="relative">
                <Mail className="cb-faint pointer-events-none absolute top-3 left-3.5 h-4 w-4" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="cb-input pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="cb-muted mb-1.5 block text-xs font-semibold">
                Password
              </label>
              <div className="relative">
                <Lock className="cb-faint pointer-events-none absolute top-3 left-3.5 h-4 w-4" />
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="cb-input pl-10"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="cb-btn cb-btn-ink mt-2 w-full disabled:cursor-not-allowed disabled:opacity-60"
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
