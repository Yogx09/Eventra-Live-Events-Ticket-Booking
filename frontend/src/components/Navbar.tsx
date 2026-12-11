import { LogOut, Moon, Plus, ShieldCheck, Sun, Ticket } from 'lucide-react';
import {
  PALETTE_OPTS,
  PillTabs,
  type CorbelPalette,
  type CorbelTheme
} from '@/components/ui/corbel-sales-dashboard';
import type { User } from '../types';

export type AppTab = 'events' | 'bookings' | 'insights';

interface NavbarProps {
  user: User;
  activeTab: AppTab;
  bookingsCount: number;
  theme: CorbelTheme;
  palette: CorbelPalette;
  onTabChange: (tab: AppTab) => void;
  onThemeChange: (next: CorbelTheme) => void;
  onPaletteChange: (next: CorbelPalette) => void;
  onCreateEventClick: () => void;
  onLogout: () => void;
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Navbar({
  user,
  activeTab,
  bookingsCount,
  theme,
  palette,
  onTabChange,
  onThemeChange,
  onPaletteChange,
  onCreateEventClick,
  onLogout
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--cb-line)] bg-[var(--cb-bg)]/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onTabChange('events')}
          className="inline-flex items-center gap-2.5 text-left"
        >
          <div className="grid h-10 w-10 place-items-center rounded-[13px] bg-[var(--cb-pill)] text-[var(--cb-on-pill)]">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[17px] font-bold tracking-[-0.02em]">EventHub</span>
            <p className="cb-muted hidden text-xs sm:block">Live Events & Ticketing</p>
          </div>
        </button>

        <div className="order-3 w-full sm:order-none sm:w-auto">
          <PillTabs<AppTab>
            variant="ink"
            label="Primary navigation"
            value={activeTab}
            onSelect={onTabChange}
            items={[
              { id: 'events', label: 'Upcoming Events' },
              { id: 'bookings', label: 'My Bookings', count: bookingsCount },
              { id: 'insights', label: 'Insights' }
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          <div
            className="hidden items-center gap-1 rounded-full bg-[var(--cb-glass)] p-1 shadow-[inset_0_0_0_1px_var(--cb-rim)] lg:flex"
            role="group"
            aria-label="Colour palette"
          >
            {PALETTE_OPTS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPaletteChange(p.id)}
                title={`${p.label} palette`}
                aria-label={`${p.label} palette`}
                aria-pressed={palette === p.id}
                className={`flex items-center gap-1.5 rounded-full p-1.5 2xl:px-2.5 2xl:py-1 text-xs font-semibold transition ${
                  palette === p.id
                    ? 'bg-[var(--cb-pill)] text-[var(--cb-on-pill)]'
                    : 'cb-muted hover:text-[var(--cb-text)]'
                }`}
              >
                <span className="grid h-3.5 w-3.5 grid-cols-2 overflow-hidden rounded-full ring-1 ring-black/10">
                  {p.sw.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <span className="hidden 2xl:inline">{p.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="cb-btn cb-btn-sm px-2.5"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user.role === 'admin' && (
            <button
              type="button"
              onClick={onCreateEventClick}
              className="cb-btn cb-btn-ink cb-btn-sm"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          )}

          <div className="flex items-center gap-2 rounded-full bg-[var(--cb-glass-2)] py-1 pr-3 pl-1 shadow-[inset_0_0_0_1px_var(--cb-line)]">
            <span
              className="cb-av h-7 w-7 text-[11px]"
              style={{ ['--h' as string]: user.role === 'admin' ? '160' : '206' }}
            >
              {initialsOf(user.name) || 'EH'}
            </span>
            <div className="hidden text-left sm:block">
              <p className="flex items-center gap-1 text-xs font-semibold leading-tight">
                {user.name}
                {user.role === 'admin' && (
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--cb-up)]" />
                )}
              </p>
              <p className="cb-faint text-[10px] uppercase tracking-wider">{user.role}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="cb-btn cb-btn-sm"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
