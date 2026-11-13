import { describe, expect, it } from 'vitest';
import { formatDate, formatDateCompact, formatDateTime, formatRelative } from './dates';

describe('date helpers', () => {
  it('returns the fallback for null/undefined/empty inputs', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDateTime('')).toBe('—');
    expect(formatRelative('not a date')).toBe('—');
  });

  it('returns a custom fallback when provided', () => {
    expect(formatDate(null, 'n/a')).toBe('n/a');
  });

  it('formats a valid ISO date', () => {
    const value = '2026-10-31T10:00:00Z';
    expect(formatDate(value)).toMatch(/Oct 31, 2026|Nov 1, 2026/); // tolerate TZ shift
    expect(formatDateCompact(value)).toMatch(/\d{1,2} (Oct|Nov) 2026/);
    expect(formatDateTime(value)).toMatch(/2026/);
    expect(formatRelative(new Date().toISOString())).toMatch(/ago|less than|seconds/);
  });
});
