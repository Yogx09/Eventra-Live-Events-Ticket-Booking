import { useState } from 'react';
import { Calendar, CheckCircle2, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types';
import { formatEventDate } from './EventCard';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onViewTicket: (booking: BookingItem) => void;
  onBrowseEvents: () => void;
}

export function MyBookingsView({
  bookings,
  loading,
  onCancelBooking,
  onViewTicket,
  onBrowseEvents
}: MyBookingsViewProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
  const totalTickets = confirmedBookings.reduce((sum, b) => sum + b.tickets, 0);
  const totalSpent = confirmedBookings.reduce((sum, b) => sum + b.totalPrice, 0);

  async function handleCancel(bookingId: string) {
    setCancellingId(bookingId);
    try {
      await onCancelBooking(bookingId);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-44 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Bookings
          </p>
          <p className="mt-1 text-3xl font-bold text-white">{confirmedBookings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Confirmed Tickets
          </p>
          <p className="mt-1 text-3xl font-bold text-indigo-400">{totalTickets}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Active Spend
          </p>
          <p className="mt-1 text-3xl font-bold text-emerald-400">${totalSpent.toFixed(2)}</p>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-14 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-500" />
          <h3 className="mt-3 text-lg font-semibold text-white">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-400">
            Explore upcoming events and reserve your seats in seconds.
          </p>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Browse Events
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime).getTime() <= Date.now();
            const canCancel = booking.status === 'confirmed' && !eventStarted;

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono text-xs text-slate-400">
                        {booking.event.eventCode}
                      </span>
                      <h3 className="mt-0.5 text-lg font-bold text-white">
                        {booking.event.name}
                      </h3>
                    </div>

                    {booking.status === 'confirmed' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-300">
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelled
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-sm text-slate-300">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-indigo-400" />
                      <span>{formatEventDate(booking.event.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-indigo-400" />
                      <span>{booking.event.venue}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
                  <div className="text-sm">
                    <p className="text-slate-300">
                      <span className="font-semibold text-white">{booking.tickets}</span>{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                      <span className="font-bold text-white">
                        ${booking.totalPrice.toFixed(2)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      Booked {formatEventDate(booking.bookedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewTicket(booking)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3.5 py-2 text-xs font-semibold text-indigo-200 transition hover:bg-indigo-500/20"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View E-Ticket
                    </button>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking.id)}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-60"
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                      </button>
                    ) : (
                      booking.status === 'confirmed' && (
                        <span className="text-xs font-medium text-slate-500">
                          Event already started
                        </span>
                      )
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
