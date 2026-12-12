import { BellRing, LogOut, Plus, ShieldCheck, Ticket } from 'lucide-react';
import {
  PillTabs,
  type CorbelPalette,
  type CorbelTheme
} from '@/components/ui/corbel-sales-dashboard';
import type { User } from '../types';
import { ThemeMenu } from './ThemeMenu';

export type AppTab = 'events' | 'bookings' | 'insights';

interface NavbarProps {
  user: User;
  activeTab: AppTab;
  bookingsCount: number;
  remindersCount?: number;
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
  remindersCount = 0,
  theme,
  palette,
  onTabChange,
  onThemeChange,
  onPaletteChange,
  onCreateEventClick,
  onLogout
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--cb-line)] bg-[var(--cb-bg)]/92 backdrop-blur-xl">
      <div className="mx-auto flex w-full flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5 lg:px-6">
        <button
          type="button"
          onClick={() => onTabChange('events')}
          className="inline-flex items-center gap-2.5 text-left"
        >
          <div className="grid h-9 w-9 place-items-center rounded-[12px] bg-[var(--cb-pill)] text-[var(--cb-on-pill)]">
            <Ticket className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[16px] font-bold tracking-[-0.02em]">EventHub</span>
            <p className="cb-muted hidden text-[11px] sm:block">Live Events & Ticketing</p>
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
              {
                id: 'insights',
                label: user.role === 'admin' ? 'Admin Insights' : 'Insights'
              }
            ]}
          />
        </div>

        <div className="flex items-center gap-2">
          {remindersCount > 0 && (
            <button
              type="button"
              onClick={() => onTabChange('bookings')}
              aria-label={`View ${remindersCount} saved event reminders`}
              title="Open Tickets & Saved Reminders"
              className="cb-btn cb-btn-sm h-9 gap-1.5 rounded-full px-3"
              style={{ background: 'var(--cb-warn-soft)', color: 'var(--cb-warn)' }}
            >
              <BellRing className="h-3.5 w-3.5" />
              <span className="text-xs font-bold">{remindersCount}</span>
            </button>
          )}

          <ThemeMenu
            theme={theme}
            palette={palette}
            onThemeChange={onThemeChange}
            onPaletteChange={onPaletteChange}
          />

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
