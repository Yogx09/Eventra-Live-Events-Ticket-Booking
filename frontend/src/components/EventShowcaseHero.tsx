import { WordDrum, type DrumItem } from '@/components/ui/word-drum';
import { getCategoryEditorial, getEventPhoto } from '@/lib/eventMedia';
import type { EventItem } from '../types';
import { formatEventDate } from './EventCard';

interface EventShowcaseHeroProps {
  events: EventItem[];
  pauseAutoPlay?: boolean;
  onBookEvent: (event: EventItem) => void;
  onExploreCatalog: () => void;
}

const DEFAULT_FALLBACK_ITEMS: DrumItem[] = [
  {
    title: 'Live Concerts',
    alt: 'Concert crowd under illuminated stage lights',
    badge: 'Featured Experience',
    caption: 'Arena tours, synthwave nights, and intimate acoustic sessions.',
    src: getCategoryEditorial('concert').photos[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  },
  {
    title: 'Tech Summits',
    alt: 'Keynote speaker on a tech conference stage',
    badge: 'Featured Experience',
    caption: 'Engineering keynotes, hands-on architecture talks, and workshops.',
    src: getCategoryEditorial('conference').photos[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  },
  {
    title: 'Derby Finals',
    alt: 'Illuminated sports stadium at night',
    badge: 'Featured Experience',
    caption: 'Championship matchdays under floodlights with live seat selection.',
    src: getCategoryEditorial('sports').photos[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  },
  {
    title: 'Grand Theatre',
    alt: 'Classic theatre stage with red velvet curtains',
    badge: 'Featured Experience',
    caption: 'Opening-night dramas, orchestral scores, and stage premieres.',
    src: getCategoryEditorial('theatre').photos[0],
    ctaLabel: 'Browse Events',
    ctaDisabled: false
  }
];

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
  const upcoming = events.filter(
    (e) => e.status !== 'coming_soon' && new Date(e.dateTime).getTime() > Date.now()
  );
  const sourceEvents = upcoming.length > 0 ? upcoming : events;

  const items: DrumItem[] =
    sourceEvents.length > 0
      ? sourceEvents.map((evt, idx) => {
          const started = new Date(evt.dateTime).getTime() <= Date.now();
          const soldOut = evt.seatsAvailable <= 0;
          return {
            id: evt.id,
            src: getEventPhoto(evt, idx),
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
    <div className="relative z-0 isolate w-full">
      <WordDrum
        items={items}
        spacing={24}
        autoPlayMs={2000}
        pauseAutoPlay={pauseAutoPlay}
        heightClass="h-[64svh] min-h-[450px] max-h-[600px]"
        className="w-full border-b border-[var(--cb-line)]"
        eyebrow="EventHub · Featured Live Lineup"
        onItemAction={handleAction}
        exploreLabel="Browse Full Catalog ↓"
        onExplore={onExploreCatalog}
      />
    </div>
  );
}
