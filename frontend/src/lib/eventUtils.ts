import type { EventSalesStatus, ReminderOffset } from '../types';

export interface CountdownSummary {
  label: string;
  shortLabel: string;
  isSoon: boolean;
  hasStarted: boolean;
}

export const REMINDER_OPTIONS: { value: ReminderOffset; label: string; trigger: string }[] = [
  { value: '1h', label: '1 hour before', trigger: '-PT1H' },
  { value: '24h', label: '24 hours before', trigger: '-P1D' },
  { value: '3d', label: '3 days before', trigger: '-P3D' },
  { value: '7d', label: '1 week before', trigger: '-P7D' }
];

export function getReminderLabel(offset: ReminderOffset): string {
  return REMINDER_OPTIONS.find((o) => o.value === offset)?.label ?? '24 hours before';
}

export function formatCountdown(iso: string, nowMs = Date.now()): CountdownSummary {
  const diffMs = new Date(iso).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { label: 'Started', shortLabel: 'Started', isSoon: false, hasStarted: true };
  }

  const totalMinutes = Math.floor(diffMs / 60_000);
  const totalHours = Math.floor(totalMinutes / 60);
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  const mins = totalMinutes % 60;

  if (days >= 1) {
    const label = hours > 0 ? `Starts in ${days}d ${hours}h` : `Starts in ${days}d`;
    return {
      label,
      shortLabel: `In ${days}d`,
      isSoon: days <= 7,
      hasStarted: false
    };
  }

  if (totalHours >= 1) {
    return {
      label: `Starts in ${totalHours}h ${mins}m`,
      shortLabel: `In ${totalHours}h`,
      isSoon: true,
      hasStarted: false
    };
  }

  return {
    label: `Starting in ${Math.max(1, totalMinutes)}m`,
    shortLabel: `${Math.max(1, totalMinutes)}m`,
    isSoon: true,
    hasStarted: false
  };
}

function toIcsUtc(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export interface CalendarEventInput {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  status?: EventSalesStatus;
  onSaleAt?: string | null;
}

export function buildEventIcs(
  event: CalendarEventInput,
  reminderOffset: ReminderOffset = '24h'
): string {
  const isDropAlert = event.status === 'coming_soon' && Boolean(event.onSaleAt);
  const start = new Date(isDropAlert ? event.onSaleAt! : event.dateTime);
  const end = new Date(start.getTime() + (isDropAlert ? 30 : 120) * 60 * 1000);
  const trigger =
    REMINDER_OPTIONS.find((o) => o.value === reminderOffset)?.trigger ?? '-P1D';

  const summary = isDropAlert
    ? `TICKET DROP: ${event.name} (${event.eventCode})`
    : `${event.name} (${event.eventCode})`;
  const description = isDropAlert
    ? `EventHub presale ticket drop alert for ${event.name} at ${event.venue}.`
    : `EventHub ${event.category} reminder for ${event.name} at ${event.venue}.`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventHub//Event Reminder//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}-${event.eventCode}@eventhub.app`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcs(summary)}`,
    `LOCATION:${escapeIcs(event.venue)}`,
    `DESCRIPTION:${escapeIcs(description)}`,
    'BEGIN:VALARM',
    `TRIGGER:${trigger}`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(`Reminder: ${event.name} ${isDropAlert ? 'tickets drop soon!' : 'starts soon!'}`)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
}

export function downloadEventCalendar(
  event: CalendarEventInput,
  reminderOffset: ReminderOffset = '24h'
): void {
  const ics = buildEventIcs(event, reminderOffset);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.eventCode.toLowerCase()}-reminder.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
