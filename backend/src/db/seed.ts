import type { AuthService } from '../services/authService';
import type { EventService } from '../services/eventService';

function daysFromNowIso(days: number, hourUtc = 18): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

/**
 * Seeds default demo accounts and sample events idempotently so the
 * application can be explored immediately out of the box.
 */
export async function seedDatabase(
  authService: AuthService,
  eventService: EventService
): Promise<void> {
  await authService.ensureUserWithRole('EventHub Admin', 'admin@eventhub.com', 'Admin@1234', 'admin');
  await authService.ensureUserWithRole('Alex Rivera', 'user@eventhub.com', 'User@1234', 'user');

  const existingEvents = await eventService.listEvents(true);
  const existingCodes = new Set(existingEvents.map((e) => e.eventCode.toUpperCase()));

  const sampleEvents = [
    {
      eventCode: 'CON-2026-01',
      name: 'Neon Horizons Synthwave Tour',
      venue: 'Starlight Amphitheatre, Austin',
      category: 'concert',
      dateTime: daysFromNowIso(5, 20),
      ticketPrice: 65,
      seatsAvailable: 120
    },
    {
      eventCode: 'CON-2026-06',
      name: 'Midnight Electric Jazz Festival',
      venue: 'Blue Note Pavilion, New Orleans',
      category: 'concert',
      dateTime: daysFromNowIso(7, 21),
      ticketPrice: 78,
      seatsAvailable: 90
    },
    {
      eventCode: 'TECH-2026-02',
      name: 'Full-Stack & AI Engineering Summit',
      venue: 'Moscone West, San Francisco',
      category: 'conference',
      dateTime: daysFromNowIso(12, 9),
      ticketPrice: 199,
      seatsAvailable: 300
    },
    {
      eventCode: 'TECH-2026-07',
      name: 'Global Cloud & Security Live Con',
      venue: 'Javits Center, New York',
      category: 'conference',
      dateTime: daysFromNowIso(15, 10),
      ticketPrice: 145,
      seatsAvailable: 160
    },
    {
      eventCode: 'SPT-2026-03',
      name: 'Metro Premier Derby Finals',
      venue: 'National Olympic Arena, Chicago',
      category: 'sports',
      dateTime: daysFromNowIso(18, 17),
      ticketPrice: 95,
      seatsAvailable: 45
    },
    {
      eventCode: 'SPT-2026-08',
      name: 'Championship Boxing: Main Event',
      venue: 'T-Mobile Arena, Las Vegas',
      category: 'sports',
      dateTime: daysFromNowIso(21, 22),
      ticketPrice: 180,
      seatsAvailable: 28
    },
    {
      eventCode: 'THT-2026-04',
      name: 'The Glass Orchestra: Live Stage Play',
      venue: 'Royal Lyceum Theatre, New York',
      category: 'theatre',
      dateTime: daysFromNowIso(24, 19),
      ticketPrice: 80,
      seatsAvailable: 0
    },
    {
      eventCode: 'THT-2026-09',
      name: 'Cirque Lumina: Aerial Odyssey',
      venue: 'Grand Opera House, Miami',
      category: 'theatre',
      dateTime: daysFromNowIso(27, 20),
      ticketPrice: 115,
      seatsAvailable: 64
    },
    {
      eventCode: 'CON-2026-05',
      name: 'Acoustic Sessions by the Bay',
      venue: 'Harbor Pavilion, Seattle',
      category: 'concert',
      dateTime: daysFromNowIso(30, 18),
      ticketPrice: 45,
      seatsAvailable: 85
    },
    {
      eventCode: 'TECH-2025-PAST',
      name: 'Winter Systems Retrospective',
      venue: 'Civic Innovation Hub, Boston',
      category: 'conference',
      dateTime: daysFromNowIso(-3, 14),
      ticketPrice: 50,
      seatsAvailable: 20,
      status: 'on_sale' as const
    },
    {
      eventCode: 'DROP-2026-01',
      name: 'Solaris World Stadium Tour',
      venue: 'MetLife Stadium, New Jersey',
      category: 'concert',
      dateTime: daysFromNowIso(45, 20),
      ticketPrice: 95,
      seatsAvailable: 0,
      status: 'coming_soon' as const,
      onSaleAt: daysFromNowIso(14, 15)
    },
    {
      eventCode: 'DROP-2026-02',
      name: 'NextGen Quantum & Robotics Expo',
      venue: 'Seattle Convention Center, WA',
      category: 'conference',
      dateTime: daysFromNowIso(58, 9),
      ticketPrice: 220,
      seatsAvailable: 0,
      status: 'coming_soon' as const,
      onSaleAt: daysFromNowIso(20, 16)
    },
    {
      eventCode: 'DROP-2026-03',
      name: 'Champions Cup All-Star Weekend',
      venue: 'Madison Square Garden, New York',
      category: 'sports',
      dateTime: daysFromNowIso(52, 19),
      ticketPrice: 140,
      seatsAvailable: 0,
      status: 'coming_soon' as const,
      onSaleAt: daysFromNowIso(18, 14)
    },
    {
      eventCode: 'DROP-2026-04',
      name: 'Phantom Symphony: Centennial Gala',
      venue: 'Symphony Hall, Boston',
      category: 'theatre',
      dateTime: daysFromNowIso(70, 20),
      ticketPrice: 110,
      seatsAvailable: 0,
      status: 'coming_soon' as const,
      onSaleAt: daysFromNowIso(24, 17)
    }
  ];

  for (const evt of sampleEvents) {
    if (existingCodes.has(evt.eventCode.toUpperCase())) {
      continue;
    }
    try {
      await eventService.createEvent(evt);
    } catch {
      // Ignore conflict if concurrent cold-start instances seeded simultaneously
    }
  }
}
