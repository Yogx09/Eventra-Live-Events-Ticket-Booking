import { WordDrum, type DrumItem } from '@/components/ui/word-drum';
import type { EventItem } from '../types';
import { formatEventDate } from './EventCard';

interface EventShowcaseHeroProps {
  events: EventItem[];
  pauseAutoPlay?: boolean;
  onBookEvent: (event: EventItem) => void;
  onExploreCatalog: () => void;
}

const CATEGORY_PHOTOS: Record<string, string[]> = {
  concert: [
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&h=900&q=85',
    'https://images.unsplash.com/photo-1762158008312-8cd771498227?auto=format&fit=crop&w=1600&h=900&q=85'
  ],
  conference: [
    'https://images.unsplash.com/photo-1582192730841-2a682d7375f9?auto=format&fit=crop&w=1600&h=900&q=85',
    'https://images.unsplash.com/photo-1582192493926-93f4847e1323?auto=format&fit=crop&w=1600&h=900&q=85'
  ],
  sports: [
    'https://images.unsplash.com/photo-1549333580-4cb2c5c8e421?auto=format&fit=crop&w=1600&h=900&q=85',
    'https://images.unsplash.com/photo-1608154119029-53f3c6ad12e4?auto=format&fit=crop&w=1600&h=900&q=85'
  ],
  theatre: [
    'https://images.unsplash.com/photo-1562329265-95a6d7a83440?auto=format&fit=crop&w=1600&h=900&q=85'
  ],
  festival: [
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1600&h=900&q=85'
  ],
  workshop: [
    'https://images.unsplash.com/photo-1582192493926-93f4847e1323?auto=format&fit=crop&w=1600&h=900&q=85'
  ]
};

const DEFAULT_FALLBACK_ITEMS: DrumItem[] = [
  {
    title: 'Live Concerts',
    alt: 'Concert crowd under illuminated stage lights',
    badge: 'Featured Experience',
    caption: 'Arena tours, synthwave nights, and intimate acoustic sessions.',
    src: CATEGORY_PHOTOS.concert[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  },
  {
    title: 'Tech Summits',
    alt: 'Keynote speaker on a tech conference stage',
    badge: 'Featured Experience',
    caption: 'Engineering keynotes, hands-on architecture talks, and workshops.',
    src: CATEGORY_PHOTOS.conference[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  },
  {
    title: 'Derby Finals',
    alt: 'Illuminated sports stadium at night',
    badge: 'Featured Experience',
    caption: 'Championship matchdays under floodlights with live seat selection.',
    src: CATEGORY_PHOTOS.sports[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  },
  {
    title: 'Grand Theatre',
    alt: 'Classic theatre stage with red velvet curtains',
    badge: 'Featured Experience',
    caption: 'Opening-night dramas, orchestral scores, and stage premieres.',
    src: CATEGORY_PHOTOS.theatre[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  }
];

function photoForEvent(event: EventItem, idx: number): string {
  const pool = CATEGORY_PHOTOS[event.category.toLowerCase()] ?? CATEGORY_PHOTOS.concert;
  return pool[idx % pool.length];
}

const TRAILING_STOPWORDS = new Set(['by', 'at', 'of', 'in', 'on', 'for', 'the', 'and', '&']);

function compactDrumTitle(name: string): string {
  const cleaned = name.split(':')[0].trim();
  const words = cleaned.split(/\s+/);
  const slice = words.slice(0, 3);
  while (slice.length > 1 && TRAILING_STOPWORDS.has(slice[slice.length - 1].toLowerCase())) {
    slice.pop();
  }
  return slice.join(' ');
}

export function EventShowcaseHero({
  events,
  pauseAutoPlay = false,
  onBookEvent,
  onExploreCatalog
}: EventShowcaseHeroProps) {
  const upcoming = events.filter((e) => new Date(e.dateTime).getTime() > Date.now());
  const sourceEvents = upcoming.length > 0 ? upcoming : events;

  const items: DrumItem[] =
    sourceEvents.length > 0
      ? sourceEvents.map((evt, idx) => {
          const started = new Date(evt.dateTime).getTime() <= Date.now();
          const soldOut = evt.seatsAvailable <= 0;
          return {
            id: evt.id,
            src: photoForEvent(evt, idx),
            alt: `${evt.name} at ${evt.venue}`,
            title: compactDrumTitle(evt.name),
            badge: `${evt.category.toUpperCase()} · ${evt.eventCode}`,
            caption: `${evt.venue} · ${formatEventDate(evt.dateTime)} · $${evt.ticketPrice.toFixed(
              2
            )} · ${soldOut ? 'Sold Out' : `${evt.seatsAvailable} seats left`}`,
            ctaLabel: started
              ? 'Event Started'
              : soldOut
                ? 'Sold Out'
                : `Book · $${evt.ticketPrice.toFixed(0)}`,
            ctaDisabled: started || soldOut
          };
        })
      : DEFAULT_FALLBACK_ITEMS;

  function handleAction(item: DrumItem) {
    const matched = sourceEvents.find((e) => e.id === item.id);
    if (matched) {
      onBookEvent(matched);
    } else {
      onExploreCatalog();
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
      <WordDrum
        items={items}
        spacing={24}
        autoPlayMs={2000}
        pauseAutoPlay={pauseAutoPlay}
        heightClass="h-[440px] sm:h-[480px] lg:h-[520px]"
        className="rounded-[26px] border border-[var(--cb-line-2)] shadow-[var(--cb-shadow)]"
        eyebrow="EventHub · Featured Live Lineup"
        onItemAction={handleAction}
        exploreLabel="Browse Full Catalog ↓"
        onExplore={onExploreCatalog}
      />
    </div>
  );
}
