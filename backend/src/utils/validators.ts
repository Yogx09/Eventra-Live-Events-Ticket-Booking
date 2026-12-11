import { BadRequestError } from '../utils/errors';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${fieldName} is required`);
  }
  return value.trim();
}

export function requirePositiveWholeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new BadRequestError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

export function requireNonNegativeWholeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative whole number`);
  }
  return value;
}

export function requireNonNegativePrice(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new BadRequestError(`${fieldName} must be a non-negative number`);
  }
  return Math.round(value * 100) / 100;
}

export function parseIsoDateTime(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new BadRequestError(`${fieldName} is required and must be a valid date-time`);
  }
  const parsed = new Date(value.trim());
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError(`${fieldName} must be a valid ISO date-time string`);
  }
  return parsed.toISOString();
}

export function parseBoundaryDate(value: string, endOfDay: boolean): string {
  const trimmed = value.trim();
  if (DATE_ONLY_REGEX.test(trimmed)) {
    const iso = endOfDay ? `${trimmed}T23:59:59.999Z` : `${trimmed}T00:00:00.000Z`;
    const parsed = new Date(iso);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestError('Invalid date filter format');
  }
  return parsed.toISOString();
}
