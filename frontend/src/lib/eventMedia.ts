import type { EventItem } from '../types';

export interface CategoryEditorial {
  id: string;
  label: string;
  headline: string;
  brief: string;
  spotlightPhoto: string;
  photos: string[];
  badgeBg: string;
  badgeText: string;
}

export const CATEGORY_EDITORIAL: Record<string, CategoryEditorial> = {
  concert: {
    id: 'concert',
    label: 'Concert',
    headline: 'Live Concerts & Tours',
    brief: 'Arena synthwave nights, orchestra halls, and open-air acoustic sessions.',
    spotlightPhoto:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&h=700&q=85',
    photos: [
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&h=720&q=85',
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&h=720&q=85',
      'https://images.unsplash.com/photo-1762158008312-8cd771498227?auto=format&fit=crop&w=1200&h=720&q=85'
    ],
    badgeBg: 'var(--cb-primary-soft)',
    badgeText: 'var(--cb-primary-ink)'
  },
  conference: {
    id: 'conference',
    label: 'Conference',
    headline: 'Tech & Summit Stages',
    brief: 'Engineering keynotes, AI architecture forums, and hands-on tracks.',
    spotlightPhoto:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&h=700&q=85',
    photos: [
      'https://images.unsplash.com/photo-1582192730841-2a682d7375f9?auto=format&fit=crop&w=1200&h=720&q=85',
      'https://images.unsplash.com/photo-1582192493926-93f4847e1323?auto=format&fit=crop&w=1200&h=720&q=85',
      'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&h=720&q=85'
    ],
    badgeBg: 'var(--cb-sea-soft)',
    badgeText: 'var(--cb-sea)'
  },
  sports: {
    id: 'sports',
    label: 'Sports',
    headline: 'Championship Arenas',
    brief: 'Derby finals, ring-side showdowns, and stadium matchdays under floodlights.',
    spotlightPhoto:
      'https://images.unsplash.com/photo-1608154119029-53f3c6ad12e4?auto=format&fit=crop&w=1200&h=700&q=85',
    photos: [
      'https://images.unsplash.com/photo-1549333580-4cb2c5c8e421?auto=format&fit=crop&w=1200&h=720&q=85',
      'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&h=720&q=85'
    ],
    badgeBg: 'var(--cb-up-soft)',
    badgeText: 'var(--cb-up)'
  },
  theatre: {
    id: 'theatre',
    label: 'Theatre',
    headline: 'Grand Theatre & Arts',
    brief: 'Opening-night dramas, orchestral scores, and curated stage premieres.',
    spotlightPhoto:
      'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1200&h=700&q=85',
    photos: [
      'https://images.unsplash.com/photo-1562329265-95a6d7a83440?auto=format&fit=crop&w=1200&h=720&q=85',
      'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&h=720&q=85'
    ],
    badgeBg: 'var(--cb-warn-soft)',
    badgeText: 'var(--cb-warn)'
  },
  festival: {
    id: 'festival',
    label: 'Festival',
    headline: 'Weekend Festivals',
    brief: 'Multi-stage outdoor lineups, night light shows, and food pavilions.',
    spotlightPhoto:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&h=700&q=85',
    photos: [
      'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&h=720&q=85'
    ],
    badgeBg: 'var(--cb-primary-soft)',
    badgeText: 'var(--cb-primary-ink)'
  },
  workshop: {
    id: 'workshop',
    label: 'Workshop',
    headline: 'Interactive Workshops',
    brief: 'Small-group masterclasses with live studio sessions and Q&A.',
    spotlightPhoto:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&h=700&q=85',
    photos: [
      'https://images.unsplash.com/photo-1582192493926-93f4847e1323?auto=format&fit=crop&w=1200&h=720&q=85'
    ],
    badgeBg: 'var(--cb-sea-soft)',
    badgeText: 'var(--cb-sea)'
  }
};

export const PRIMARY_SPOTLIGHT_CATEGORIES = [
  'concert',
  'conference',
  'sports',
  'theatre'
] as const;

function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function getCategoryEditorial(category: string): CategoryEditorial {
  return CATEGORY_EDITORIAL[category.toLowerCase()] ?? CATEGORY_EDITORIAL.concert;
}

export function getEventPhoto(event: EventItem, fallbackIndex = 0): string {
  const ed = getCategoryEditorial(event.category);
  const seed = hashString(event.eventCode || event.id || '') + fallbackIndex;
  return ed.photos[seed % ed.photos.length];
}

export function getEventBrief(event: EventItem): string {
  const ed = getCategoryEditorial(event.category);
  const venueCity = event.venue.split(',').pop()?.trim() || event.venue;
  if (event.seatsAvailable <= 0) {
    return `${ed.brief} Currently at full capacity at ${venueCity}.`;
  }
  if (event.seatsAvailable <= 25) {
    return `Final ${event.seatsAvailable} seats remaining in ${venueCity} — interactive 3D seat selection ready.`;
  }
  return `${ed.brief.replace(/\.$/, '')} — live at ${venueCity} with interactive 3D seat booking.`;
}
