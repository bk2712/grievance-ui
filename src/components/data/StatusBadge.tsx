import { cn } from '@/lib/utils';
import { humanizeStatus } from '@/lib/statusMachine';
import type { ApplicationStatus } from '@/types/api';

/**
 * Semantic color-coded status badge. Each status has a dedicated color so officers
 * and citizens can scan a long list and pick out severity at a glance.
 *
 * WHY not use the shadcn <Badge> variants: we need 11 distinct status colors, which
 * is more than the base variant set. We still rely on Tailwind tokens so dark mode
 * stays consistent.
 */

const STATUS_STYLES: Record<ApplicationStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  PAYMENT_PENDING:
    'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-200 dark:border-yellow-900',
  SUBMITTED:
    'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950 dark:text-blue-200 dark:border-blue-900',
  UNDER_REVIEW:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:border-amber-900',
  ASSIGNED:
    'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:border-indigo-900',
  IN_PROGRESS:
    'bg-cyan-100 text-cyan-800 border-cyan-200 dark:bg-cyan-950 dark:text-cyan-200 dark:border-cyan-900',
  RESOLVED:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:border-emerald-900',
  REJECTED:
    'bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-900',
  CLOSED:
    'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  REOPENED:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-900',
  ESCALATED:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:border-rose-900',
};

export interface StatusBadgeProps {
  status?: ApplicationStatus | null;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps): JSX.Element {
  const style = status
    ? STATUS_STYLES[status]
    : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        style,
        className,
      )}
    >
      {humanizeStatus(status)}
    </span>
  );
}

export { STATUS_STYLES };
