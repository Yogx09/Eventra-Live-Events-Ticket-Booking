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
  if (existingEvents.length > 0) {
    return;
  }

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
      eventCode: 'TECH-2026-02',
      name: 'Full-Stack & AI Engineering Summit',
      venue: 'Moscone West, San Francisco',
      category: 'conference',
      dateTime: daysFromNowIso(12, 9),
      ticketPrice: 199,
      seatsAvailable: 300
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
      eventCode: 'THT-2026-04',
      name: 'The Glass Orchestra: Live Stage Play',
      venue: 'Royal Lyceum Theatre, New York',
      category: 'theatre',
      dateTime: daysFromNowIso(24, 19),
      ticketPrice: 80,
      seatsAvailable: 0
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
      seatsAvailable: 20
    }
  ];

  for (const evt of sampleEvents) {
    try {
      await eventService.createEvent(evt);
    } catch {
      // Ignore conflict if concurrent cold-start instances seeded simultaneously
    }
  }
}
