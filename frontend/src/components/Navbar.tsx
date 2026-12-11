import { CalendarDays, LogOut, Plus, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import type { User } from '../types';

interface NavbarProps {
  user: User;
  activeTab: 'events' | 'bookings';
  onTabChange: (tab: 'events' | 'bookings') => void;
  onCreateEventClick: () => void;
  onLogout: () => void;
}

export function Navbar({
  user,
  activeTab,
  onTabChange,
  onCreateEventClick,
  onLogout
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
            <Ticket className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white">EventHub</span>
            <p className="text-xs text-slate-400">Live Events & Ticketing</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
          <button
            type="button"
            onClick={() => onTabChange('events')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'events'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            Upcoming Events
          </button>
          <button
            type="button"
            onClick={() => onTabChange('bookings')}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition ${
              activeTab === 'bookings'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Ticket className="h-4 w-4" />
            My Bookings
          </button>
        </nav>

        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <button
              type="button"
              onClick={onCreateEventClick}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Plus className="h-4 w-4" />
              New Event
            </button>
          )}

          <div className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-indigo-400">
              {user.role === 'admin' ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
              ) : (
                <UserIcon className="h-4 w-4" />
              )}
            </div>
            <div className="hidden text-left sm:block">
              <p className="text-xs font-semibold text-slate-100">{user.name}</p>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                {user.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
