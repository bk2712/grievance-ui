import type { ApplicationStatus } from '@/types/api';

/**
 * Officer-level status transition map. Keys are current status, values are the
 * statuses an officer may transition TO. Mirrors backend state machine so the UI
 * only surfaces legal choices — backend still validates authoritatively.
 */
const OFFICER_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  DRAFT: [],
  PAYMENT_PENDING: [],
  SUBMITTED: ['UNDER_REVIEW', 'ASSIGNED', 'REJECTED'],
  UNDER_REVIEW: ['ASSIGNED', 'IN_PROGRESS', 'REJECTED', 'ESCALATED'],
  ASSIGNED: ['IN_PROGRESS', 'ESCALATED', 'REJECTED'],
  IN_PROGRESS: ['RESOLVED', 'ESCALATED', 'REJECTED'],
  RESOLVED: ['CLOSED', 'REOPENED'],
  REJECTED: ['REOPENED'],
  REOPENED: ['UNDER_REVIEW', 'IN_PROGRESS'],
  ESCALATED: ['IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  CLOSED: ['REOPENED'],
};

export function allowedOfficerTransitions(current: ApplicationStatus): ApplicationStatus[] {
  return OFFICER_TRANSITIONS[current] ?? [];
}

/** Pretty-print an ApplicationStatus for UI (e.g. "UNDER_REVIEW" -> "Under review"). */
export function humanizeStatus(status: ApplicationStatus | null | undefined): string {
  if (!status) return '—';
  const lower = status.replace(/_/g, ' ').toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
