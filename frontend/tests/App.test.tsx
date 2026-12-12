import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../src/App';
import { apiClient } from '../src/api/client';
import { EventCard } from '../src/components/EventCard';
import { BookTicketModal } from '../src/components/BookTicketModal';
import { ComingSoonSection } from '../src/components/ComingSoonSection';
import { EventInsightsView } from '../src/components/EventInsightsView';
import { MyBookingsView } from '../src/components/MyBookingsView';
import { buildEventIcs } from '../src/lib/eventUtils';
import type { BookingItem, EventItem, InterestItem, User } from '../src/types';

const futureIso = (days: number) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
const pastIso = (days: number) =>
  new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const sampleUser: User = {
  id: 'u-1',
  name: 'Alex Rivera',
  email: 'user@eventhub.com',
  role: 'user',
  createdAt: new Date().toISOString()
};

const upcomingEvent: EventItem = {
  id: 'e-1',
  eventCode: 'CON-2026-01',
  name: 'Neon Horizons Concert',
  venue: 'Starlight Arena',
  category: 'concert',
  dateTime: futureIso(10),
  ticketPrice: 50,
  seatsAvailable: 20,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
};

const soldOutEvent: EventItem = {
  ...upcomingEvent,
  id: 'e-2',
  eventCode: 'THT-2026-02',
  name: 'Sold Out Play',
  seatsAvailable: 0
};

const pastEvent: EventItem = {
  ...upcomingEvent,
  id: 'e-3',
  eventCode: 'OLD-2025-01',
  name: 'Past Summit',
  dateTime: pastIso(2),
  seatsAvailable: 15
};

describe('EventCard component', () => {
  it('disables Book button when event is sold out or already started', () => {
    const noop = vi.fn();

    render(
      <div>
        <EventCard
          event={upcomingEvent}
          isAdmin={false}
          onBook={noop}
          onEdit={noop}
          onDelete={noop}
          onAddSeats={noop}
        />
        <EventCard
          event={soldOutEvent}
          isAdmin={false}
          onBook={noop}
          onEdit={noop}
          onDelete={noop}
          onAddSeats={noop}
        />
        <EventCard
          event={pastEvent}
          isAdmin={false}
          onBook={noop}
          onEdit={noop}
          onDelete={noop}
          onAddSeats={noop}
        />
      </div>
    );

    expect(screen.getByRole('button', { name: /book tickets/i })).toBeEnabled();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /event started/i })).toBeDisabled();
    expect(screen.queryByRole('button', { name: /add seats/i })).not.toBeInTheDocument();
  });

  it('shows admin action controls only for admin users', () => {
    const noop = vi.fn();
    render(
      <EventCard
        event={upcomingEvent}
        isAdmin={true}
        onBook={noop}
        onEdit={noop}
        onDelete={noop}
        onAddSeats={noop}
      />
    );

    expect(screen.getByRole('button', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /edit/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument();
  });
});

describe('MyBookingsView component', () => {
  it('renders Cancel button only for confirmed upcoming bookings', () => {
    const bookings: BookingItem[] = [
      {
        id: 'b-1',
        userId: 'u-1',
        eventId: 'e-1',
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: {
          id: 'e-1',
          eventCode: 'CON-2026-01',
          name: 'Upcoming Live',
          venue: 'Arena',
          category: 'concert',
          dateTime: futureIso(5),
          ticketPrice: 50
        }
      },
      {
        id: 'b-2',
        userId: 'u-1',
        eventId: 'e-2',
        tickets: 1,
        totalPrice: 50,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
        event: {
          id: 'e-2',
          eventCode: 'CON-2026-02',
          name: 'Cancelled Show',
          venue: 'Club',
          category: 'concert',
          dateTime: futureIso(8),
          ticketPrice: 50
        }
      },
      {
        id: 'b-3',
        userId: 'u-1',
        eventId: 'e-3',
        tickets: 3,
        totalPrice: 90,
        bookedAt: pastIso(5),
        status: 'confirmed',
        event: {
          id: 'e-3',
          eventCode: 'OLD-2025-01',
          name: 'Started Event',
          venue: 'Hall',
          category: 'conference',
          dateTime: pastIso(1),
          ticketPrice: 30
        }
      }
    ];

    render(
      <MyBookingsView
        bookings={bookings}
        loading={false}
        onCancelBooking={vi.fn()}
        onViewTicket={vi.fn()}
        onBrowseEvents={vi.fn()}
      />
    );

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
    expect(screen.getByText(/event already started/i)).toBeInTheDocument();
  });
});

describe('App end-to-end user flow', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('logs in, displays upcoming events, books tickets, and cancels booking', async () => {
    const user = userEvent.setup();

    vi.spyOn(apiClient, 'login').mockResolvedValue({
      token: 'fake-jwt',
      user: sampleUser
    });
    vi.spyOn(apiClient, 'getMe').mockResolvedValue({ user: sampleUser });
    vi.spyOn(apiClient, 'getEvents').mockResolvedValue({ events: [upcomingEvent] });
    vi.spyOn(apiClient, 'searchEvents').mockResolvedValue({ events: [upcomingEvent] });
    vi.spyOn(apiClient, 'bookTickets').mockResolvedValue({
      booking: {
        id: 'b-10',
        userId: sampleUser.id,
        eventId: upcomingEvent.id,
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date().toISOString(),
        status: 'confirmed',
        event: {
          id: upcomingEvent.id,
          eventCode: upcomingEvent.eventCode,
          name: upcomingEvent.name,
          venue: upcomingEvent.venue,
          category: upcomingEvent.category,
          dateTime: upcomingEvent.dateTime,
          ticketPrice: upcomingEvent.ticketPrice
        }
      },
      event: { ...upcomingEvent, seatsAvailable: 18 }
    });
    vi.spyOn(apiClient, 'getMyBookings').mockResolvedValue({
      bookings: [
        {
          id: 'b-10',
          userId: sampleUser.id,
          eventId: upcomingEvent.id,
          tickets: 2,
          totalPrice: 100,
          bookedAt: new Date().toISOString(),
          status: 'confirmed',
          event: {
            id: upcomingEvent.id,
            eventCode: upcomingEvent.eventCode,
            name: upcomingEvent.name,
            venue: upcomingEvent.venue,
            category: upcomingEvent.category,
            dateTime: upcomingEvent.dateTime,
            ticketPrice: upcomingEvent.ticketPrice
          }
        }
      ]
    });
    vi.spyOn(apiClient, 'cancelBooking').mockResolvedValue({
      booking: {
        id: 'b-10',
        userId: sampleUser.id,
        eventId: upcomingEvent.id,
        tickets: 2,
        totalPrice: 100,
        bookedAt: new Date().toISOString(),
        status: 'cancelled',
        event: {
          id: upcomingEvent.id,
          eventCode: upcomingEvent.eventCode,
          name: upcomingEvent.name,
          venue: upcomingEvent.venue,
          category: upcomingEvent.category,
          dateTime: upcomingEvent.dateTime,
          ticketPrice: upcomingEvent.ticketPrice
        }
      },
      event: { ...upcomingEvent, seatsAvailable: 20 }
    });

    render(<App />);

    await user.click(screen.getByRole('button', { name: /demo member/i }));
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    await waitFor(() => {
      expect(screen.getAllByText('Neon Horizons Concert').length).toBeGreaterThan(0);
      expect(screen.getByText(/featured live lineup/i)).toBeInTheDocument();
      expect(screen.getByText(/curated experience collections/i)).toBeInTheDocument();
    });

    // Test expandable single Search & Filters button + quick category filter
    const searchToggle = screen.getByRole('button', { name: /search & filters/i });
    expect(screen.queryByLabelText(/event name/i)).not.toBeInTheDocument();
    await user.click(searchToggle);
    await waitFor(() => {
      expect(screen.getByLabelText(/event name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/venue or city/i)).toBeInTheDocument();
    });
    await user.click(screen.getByRole('button', { name: /close search panel/i }));

    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    // Verify 3D Seat Map tab is active with Best available & venue options, then test Quick Quantity
    expect(screen.getByRole('tab', { name: /3d seat map/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /best available/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /quick quantity/i }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => {
      expect(screen.getByText(/interactive e-ticket pass/i)).toBeInTheDocument();
      expect(screen.getAllByText('Alex Rivera').length).toBeGreaterThan(0);
      expect(screen.getAllByText('CON-2026-01').length).toBeGreaterThan(0);
    });

    // Flip to VIP Pass side and then close E-Ticket modal
    await user.click(screen.getByRole('button', { name: /vip pass/i }));
    await user.click(screen.getByRole('button', { name: /close modal/i }));

    await waitFor(() => {
      expect(screen.getByText(/18 seats available/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /my bookings/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /view e-ticket/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));
    await waitFor(() => {
      expect(screen.getByText('Cancelled')).toBeInTheDocument();
      expect(screen.getByText(/booking cancelled and seats returned/i)).toBeInTheDocument();
    });

    // Switch to Corbel Insights tab and verify ThemeMenu popover controls
    await user.click(screen.getByRole('button', { name: /insights/i }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /event insights/i })).toBeInTheDocument();
      expect(screen.getByText(/seat inventory by category/i)).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^themes$/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: /theme options/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /switch to dark theme/i }));
    await user.click(screen.getByRole('button', { name: /ocean palette/i }));
    const rootThemeEl = document.querySelector('[data-theme]');
    expect(rootThemeEl).toHaveAttribute('data-theme', 'dark');
    expect(rootThemeEl).toHaveAttribute('data-palette', 'ocean');
  });
});

describe('EventInsightsView role views', () => {
  it('renders distinct Admin Operations dashboard for admins vs Member Insights for users', () => {
    const onAddSeats = vi.fn();
    const { rerender } = render(
      <EventInsightsView
        events={[upcomingEvent, soldOutEvent]}
        bookings={[]}
        isAdmin={true}
        onBookEvent={vi.fn()}
        onGoToBookings={vi.fn()}
        onGoToEvents={vi.fn()}
        onAddSeats={onAddSeats}
      />
    );

    expect(screen.getByRole('heading', { name: /admin operations/i })).toBeInTheDocument();
    expect(screen.getByText(/restock attention queue/i)).toBeInTheDocument();
    expect(screen.getByText(/event inventory & pricing ledger/i)).toBeInTheDocument();
    expect(screen.queryByText(/your active tickets/i)).not.toBeInTheDocument();

    rerender(
      <EventInsightsView
        events={[upcomingEvent, soldOutEvent]}
        bookings={[]}
        isAdmin={false}
        onBookEvent={vi.fn()}
        onGoToBookings={vi.fn()}
        onGoToEvents={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: /event insights/i })).toBeInTheDocument();
    expect(screen.getByText(/your active tickets/i)).toBeInTheDocument();
    expect(screen.queryByText(/restock attention queue/i)).not.toBeInTheDocument();
  });
});

describe('BookTicketModal 3D seat map synchronization', () => {
  it('matches 3D map seat counts across all sections with event.seatsAvailable', async () => {
    const user = userEvent.setup();
    const limitedEvent: EventItem = {
      ...upcomingEvent,
      id: 'e-118',
      eventCode: 'CON-2026-01',
      seatsAvailable: 118
    };

    render(
      <BookTicketModal
        event={limitedEvent}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByText(/118 seats available/i)).toBeInTheDocument();
    expect(screen.getByText('118 seats left')).toBeInTheDocument();

    const tierNames = ['VIP Front', 'Floor', 'Lower Sideline', 'Lower Bowl', 'Upper Bowl'];
    const tierCounts = tierNames.map((name) => {
      const btn = screen.getByRole('button', { name: new RegExp(name, 'i') });
      const match = btn.textContent?.match(/([\d,]+)\s+left/i);
      return match ? Number(match[1].replace(/,/g, '')) : 0;
    });

    const sumOfTiers = tierCounts.reduce((acc, n) => acc + n, 0);
    expect(sumOfTiers).toBe(118);
    expect(tierCounts.every((n) => n > 0)).toBe(true);

    // Best available still finds contiguous seats inside the synchronized inventory
    await user.click(screen.getByRole('button', { name: /best available/i }));
    await waitFor(() => {
      expect(screen.getByText(/found 2 together/i)).toBeInTheDocument();
    });
  });
});

describe('Interested events & reminders workflow', () => {
  it('supports marking Interested on EventCard and managing reminders in MyBookingsView', async () => {
    const user = userEvent.setup();
    const onToggleInterest = vi.fn();
    const onUpdateReminder = vi.fn().mockResolvedValue(undefined);
    const onRemoveInterest = vi.fn().mockResolvedValue(undefined);
    const onBookEvent = vi.fn();

    const { rerender, unmount } = render(
      <EventCard
        event={upcomingEvent}
        isAdmin={false}
        isInterested={false}
        onToggleInterest={onToggleInterest}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );

    const interestBtn = screen.getByRole('button', { name: /mark as interested/i });
    expect(interestBtn).toHaveAttribute('aria-pressed', 'false');
    await user.click(interestBtn);
    expect(onToggleInterest).toHaveBeenCalledWith(upcomingEvent);

    rerender(
      <EventCard
        event={upcomingEvent}
        isAdmin={false}
        isInterested={true}
        reminderOffset="24h"
        onToggleInterest={onToggleInterest}
        onBook={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onAddSeats={vi.fn()}
      />
    );
    expect(screen.getByRole('button', { name: /remove interested reminder/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByText(/reminder · 24 hours before/i)).toBeInTheDocument();
    unmount();

    const savedInterest: InterestItem = {
      id: 'int-1',
      userId: sampleUser.id,
      eventId: upcomingEvent.id,
      reminderOffset: '24h',
      createdAt: new Date().toISOString(),
      event: upcomingEvent
    };

    render(
      <MyBookingsView
        bookings={[]}
        interests={[savedInterest]}
        loading={false}
        onCancelBooking={vi.fn()}
        onViewTicket={vi.fn()}
        onBrowseEvents={vi.fn()}
        onUpdateReminder={onUpdateReminder}
        onRemoveInterest={onRemoveInterest}
        onBookEvent={onBookEvent}
      />
    );

    expect(screen.getByText(/saved reminders/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: upcomingEvent.name })).toBeInTheDocument();
    expect(screen.getAllByText(/starts in/i).length).toBeGreaterThan(0);

    const select = screen.getByLabelText(/reminder timing/i);
    await user.selectOptions(select, '3d');
    expect(onUpdateReminder).toHaveBeenCalledWith(upcomingEvent.id, '3d');

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(onBookEvent).toHaveBeenCalledWith(upcomingEvent);

    await user.click(screen.getByRole('button', { name: /remove reminder/i }));
    expect(onRemoveInterest).toHaveBeenCalledWith(upcomingEvent.id);

    const ics = buildEventIcs(upcomingEvent, '3d');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('TRIGGER:-P3D');
    expect(ics).toContain(upcomingEvent.name);
  });

  it('displays Future Drops section with Notify Me alerts and shows Coming Soon reminders in MyBookingsView without Book action', async () => {
    const user = userEvent.setup();
    const onToggleInterest = vi.fn();
    const futureDrop: EventItem = {
      ...upcomingEvent,
      id: 'drop-1',
      eventCode: 'DROP-2026-01',
      name: 'Solaris World Stadium Tour',
      seatsAvailable: 0,
      status: 'coming_soon',
      onSaleAt: futureIso(14),
      dateTime: futureIso(45)
    };

    const { rerender, unmount } = render(
      <ComingSoonSection
        events={[futureDrop]}
        isAdmin={false}
        interestMap={new Map()}
        busyIds={{}}
        onToggleInterest={onToggleInterest}
      />
    );

    expect(screen.getByText(/coming soon & presale drops/i)).toBeInTheDocument();
    expect(screen.getByText(futureDrop.name)).toBeInTheDocument();
    const notifyBtn = screen.getByRole('button', { name: /notify me/i });
    await user.click(notifyBtn);
    expect(onToggleInterest).toHaveBeenCalledWith(futureDrop);

    const dropInterest: InterestItem = {
      id: 'int-drop-1',
      userId: sampleUser.id,
      eventId: futureDrop.id,
      reminderOffset: '24h',
      createdAt: new Date().toISOString(),
      event: futureDrop
    };

    rerender(
      <ComingSoonSection
        events={[futureDrop]}
        isAdmin={false}
        interestMap={new Map([[futureDrop.id, dropInterest]])}
        busyIds={{}}
        onToggleInterest={onToggleInterest}
      />
    );
    expect(screen.getByRole('button', { name: /drop alert active/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    unmount();

    render(
      <MyBookingsView
        bookings={[]}
        interests={[dropInterest]}
        loading={false}
        onCancelBooking={vi.fn()}
        onViewTicket={vi.fn()}
        onBrowseEvents={vi.fn()}
        onUpdateReminder={vi.fn()}
        onRemoveInterest={vi.fn()}
        onBookEvent={vi.fn()}
      />
    );

    expect(screen.getByText(/coming soon · not on sale/i)).toBeInTheDocument();
    expect(screen.queryByText(/^sold out$/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /not on sale yet/i })).toBeDisabled();
  });
});
