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
    night: '#14202a',
    starInk: '#f4efe6',
    paper: '#d6e8f5',
    paperInk: '#14202a',
    stampColor: '#2a6f9a'
  },
  conference: {
    night: '#173f5f',
    starInk: '#e6f1ff',
    paper: '#d4dce6',
    paperInk: '#132033',
    stampColor: '#0284c7'
  },
  sports: {
    night: '#1b4332',
    starInk: '#e8faef',
    paper: '#d5eee4',
    paperInk: '#10241c',
    stampColor: '#22735c'
  },
  theatre: {
    night: '#26181e',
    starInk: '#f8eedc',
    paper: '#f5ead2',
    paperInk: '#26181e',
    stampColor: '#85580a'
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

export function EventTicketModal({
  booking,
  user,
  selectedSeats,
  onClose
}: EventTicketModalProps) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(14,24,32,.38)] p-4 backdrop-blur-md"
    >
      <div className="cb-float w-full max-w-5xl rounded-[28px] p-5 sm:p-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--cb-primary)]">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive E-Ticket Pass
            </div>
            <h2 id="eticket-modal-title" className="text-xl font-bold">
              {booking.event.name}
            </h2>
            <p className="cb-muted text-xs">
              Click the pass to flip between the Ticket Stub and VIP Face — drag or click the perforated stub to stamp it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="cb-muted grid h-9 w-9 place-items-center rounded-full hover:bg-[var(--cb-well)] hover:text-[var(--cb-text)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="cb-well rounded-[20px] px-3 py-6 sm:px-6 sm:py-10">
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
            stampColor={isCancelled ? '#b1412a' : palette.stampColor}
          />
        </div>
      </div>
    </div>
  );
}
