import { Sparkles, X } from 'lucide-react';
import LunarBoardingPass from '@/components/ui/lunar-boarding-pass';
import type { SelectedSeatsInfo } from './BookTicketModal';
import type { BookingItem, User } from '../types';

interface EventTicketModalProps {
  booking: BookingItem;
  user: User;
  selectedSeats?: SelectedSeatsInfo;
  onClose: () => void;
}

const CATEGORY_PALETTE: Record<
  string,
  { night: string; starInk: string; paper: string; paperInk: string; stampColor: string }
> = {
  concert: {
    night: '#0b0c14',
    starInk: '#f4efe6',
    paper: '#d5d2cb',
    paperInk: '#161822',
    stampColor: '#6366f1'
  },
  conference: {
    night: '#0a1220',
    starInk: '#e6f1ff',
    paper: '#d4dce6',
    paperInk: '#132033',
    stampColor: '#0284c7'
  },
  sports: {
    night: '#091512',
    starInk: '#e8faef',
    paper: '#d2ded7',
    paperInk: '#10241c',
    stampColor: '#059669'
  },
  theatre: {
    night: '#140c10',
    starInk: '#f8eedc',
    paper: '#dfd4c1',
    paperInk: '#26181e',
    stampColor: '#b45309'
  }
};

function formatShortFrontDate(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-US', { month: 'short' });
  const year = String(d.getFullYear()).slice(-2);
  return `${day} ${month} '${year}`;
}

function formatCompactCodeDate(iso: string): string {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, '0');
  const month = d.toLocaleString('en-US', { month: 'short' }).toUpperCase();
  const year = String(d.getFullYear()).slice(-2);
  return `${day}${month}${year}`;
}

function formatShowTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function shortCategory(category: string): string {
  const map: Record<string, string> = {
    concert: 'MUSIC',
    conference: 'TECH',
    sports: 'SPORT',
    theatre: 'STAGE',
    festival: 'FEST',
    workshop: 'LAB'
  };
  return map[category.toLowerCase()] ?? category.slice(0, 5).toUpperCase();
}

export function EventTicketModal({ booking, user, selectedSeats, onClose }: EventTicketModalProps) {
  const isCancelled = booking.status === 'cancelled';
  const palette = CATEGORY_PALETTE[booking.event.category.toLowerCase()] ?? CATEGORY_PALETTE.concert;
  const shortRef = booking.id.slice(0, 8).toUpperCase();
  const qtyCode = String(booking.tickets).padStart(2, '0');
  const firstSeat = selectedSeats?.[0];
  const seatSummary = selectedSeats?.length
    ? `${firstSeat!.section}·${firstSeat!.row}${firstSeat!.seat}`
    : qtyCode;
  const seatNote = selectedSeats?.length
    ? `SEC ${firstSeat!.section} · ROW ${firstSeat!.row} · ${selectedSeats.map((s) => s.seat).join(',')}`
    : `${booking.tickets} TIX · $${booking.totalPrice.toFixed(2)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eticket-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
    >
      <div className="w-full max-w-5xl rounded-3xl border border-slate-800 bg-slate-900/95 p-5 shadow-2xl sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive E-Ticket Pass
            </div>
            <h2 id="eticket-modal-title" className="text-xl font-bold text-white">
              {booking.event.name}
            </h2>
            <p className="text-xs text-slate-400">
              Click the pass to flip between the Ticket Stub and VIP Face — drag or click the perforated stub to stamp it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-slate-950/75 px-3 py-6 sm:px-6 sm:py-10">
          <LunarBoardingPass
            defaultSide="back"
            defaultTorn={isCancelled}
            title={booking.event.name}
            tier={isCancelled ? 'VOID' : booking.tickets > 1 ? `${booking.tickets}× VIP` : 'VIP'}
            date={formatShortFrontDate(booking.event.dateTime)}
            welcome={
              isCancelled
                ? 'Booking\nVoided'
                : `Admit\n${booking.tickets} ${booking.tickets === 1 ? 'Guest' : 'Guests'}`
            }
            eyebrow={'EventHub Official\nLive Access Pass'}
            words={[booking.event.category.toUpperCase(), `$${booking.totalPrice.toFixed(0)}`]}
            notes={[`CODE ${booking.event.eventCode}`, seatNote]}
            passenger={user.name}
            from="HUB"
            to={shortCategory(booking.event.category)}
            craft={booking.event.eventCode}
            dateCode={formatCompactCodeDate(booking.event.dateTime)}
            gate={isCancelled ? 'NO' : 'OK'}
            group={booking.tickets > 1 ? 'VIP' : 'GA'}
            seat={seatSummary}
            boardingTime={formatShowTime(booking.event.dateTime)}
            site={booking.event.venue}
            siteMeta={`PAID $${booking.totalPrice.toFixed(2)} · $${booking.event.ticketPrice.toFixed(2)} EA`}
            coordBadge={`REF #${shortRef}`}
            passLabel="EventHub Pass"
            holderLabel="Pass holder"
            craftLabel="Event Code"
            fromLabel="Issuer"
            toLabel="Type"
            gateLabel="Valid"
            groupLabel="Tier"
            seatLabel="Qty"
            dateLabel="Event Date"
            boardingTimeLabel="Doors"
            siteLabel="Venue"
            seq={`PASS ${shortRef} · BOOKED ${formatCompactCodeDate(booking.bookedAt)}`}
            featuring="EventHub Verified Entry"
            headline={booking.event.category.toUpperCase()}
            stamp={isCancelled ? 'Cancelled' : 'Checked In'}
            sideLabels={['VIP Pass', 'Ticket Stub']}
            night={palette.night}
            starInk={palette.starInk}
            paper={palette.paper}
            paperInk={palette.paperInk}
            stampColor={isCancelled ? '#be123c' : palette.stampColor}
          />
        </div>
      </div>
    </div>
  );
}
