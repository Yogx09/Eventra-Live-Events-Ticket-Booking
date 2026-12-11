import { useState } from 'react';
import { Calendar, CheckCircle2, MapPin, QrCode, Ticket, XCircle } from 'lucide-react';
import { Count } from '@/components/ui/corbel-sales-dashboard';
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
          <div key={item} className="cb-pane h-44 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="cb-tile cb-sky p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Active Bookings
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={confirmedBookings.length} format={(n) => String(Math.round(n))} />
          </p>
        </div>
        <div className="cb-tile cb-mint p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Confirmed Tickets
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={totalTickets} format={(n) => String(Math.round(n))} />
          </p>
        </div>
        <div className="cb-tile cb-lemon p-5">
          <p className="cb-muted text-xs font-semibold uppercase tracking-wider">
            Active Spend
          </p>
          <p className="mt-1 text-3xl font-bold">
            <Count value={totalSpent} format={(n) => `$${n.toFixed(2)}`} />
          </p>
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="cb-pane px-6 py-14 text-center">
          <Ticket className="cb-faint mx-auto h-10 w-10" />
          <h3 className="mt-3 text-lg font-semibold">No bookings yet</h3>
          <p className="cb-muted mt-1 text-sm">
            Explore upcoming events and reserve your seats in seconds.
          </p>
          <button
            type="button"
            onClick={onBrowseEvents}
            className="cb-btn cb-btn-ink mt-5"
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
                className="cb-pane flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="cb-faint font-mono text-xs font-semibold">
                        {booking.event.eventCode}
                      </span>
                      <h3 className="mt-0.5 text-lg font-bold">
                        {booking.event.name}
                      </h3>
                    </div>

                    {booking.status === 'confirmed' ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{ background: 'var(--cb-up-soft)', color: 'var(--cb-up)' }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirmed
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{ background: 'var(--cb-down-soft)', color: 'var(--cb-down)' }}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancelled
                      </span>
                    )}
                  </div>

                  <div className="cb-muted mt-3 space-y-1.5 text-sm">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-[var(--cb-primary)]" />
                      <span>{formatEventDate(booking.event.dateTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-[var(--cb-primary)]" />
                      <span>{booking.event.venue}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] pt-4">
                  <div className="text-sm">
                    <p>
                      <span className="font-semibold">{booking.tickets}</span>{' '}
                      {booking.tickets === 1 ? 'ticket' : 'tickets'} ·{' '}
                      <span className="font-bold">
                        ${booking.totalPrice.toFixed(2)}
                      </span>
                    </p>
                    <p className="cb-faint text-xs">
                      Booked {formatEventDate(booking.bookedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onViewTicket(booking)}
                      className="cb-btn cb-btn-sm"
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      View E-Ticket
                    </button>

                    {canCancel ? (
                      <button
                        type="button"
                        disabled={cancellingId === booking.id}
                        onClick={() => handleCancel(booking.id)}
                        className="cb-btn cb-btn-sm disabled:opacity-60"
                        style={{
                          background: 'var(--cb-down-soft)',
                          color: 'var(--cb-down)',
                          boxShadow: 'none'
                        }}
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                      </button>
                    ) : (
                      booking.status === 'confirmed' && (
                        <span className="cb-faint text-xs font-medium">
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
