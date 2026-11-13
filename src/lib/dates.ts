import { format, formatDistanceToNow, parseISO, isValid } from 'date-fns';

/**
 * Date formatting helpers that accept ISO-8601 strings (what the backend returns)
 * or Date instances. All helpers return a fallback string if the input is unparseable
 * rather than throwing, so UI never crashes on a missing/garbage timestamp.
 */

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isValid(value) ? value : null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

/** "2 hours ago", "3 days ago", "just now" */
export function formatRelative(value: string | Date | null | undefined, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return formatDistanceToNow(date, { addSuffix: true });
}

/** "Nov 15, 2026" */
export function formatDate(value: string | Date | null | undefined, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return format(date, 'MMM d, yyyy');
}

/** "Nov 15, 2026, 3:42 PM" */
export function formatDateTime(value: string | Date | null | undefined, fallback = '—'): string {
  const date = toDate(value);
  if (!date) return fallback;
  return format(date, 'MMM d, yyyy, h:mm a');
}

/** "15 Nov 2026" — compact variant for tight table cells */
export function formatDateCompact(
  value: string | Date | null | undefined,
  fallback = '—',
): string {
  const date = toDate(value);
  if (!date) return fallback;
  return format(date, 'd MMM yyyy');
}
