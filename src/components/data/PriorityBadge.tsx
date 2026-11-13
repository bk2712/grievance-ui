import { cn } from '@/lib/utils';
import type { GrievancePriority } from '@/types/api';

const PRIORITY_STYLES: Record<GrievancePriority, string> = {
  LOW: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
  MEDIUM:
    'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950 dark:text-yellow-200 dark:border-yellow-900',
  HIGH: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950 dark:text-orange-200 dark:border-orange-900',
  CRITICAL:
    'bg-red-100 text-red-800 border-red-200 dark:bg-red-950 dark:text-red-200 dark:border-red-900',
};

export interface PriorityBadgeProps {
  priority?: GrievancePriority | null;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps): JSX.Element {
  // WHY: priority is optional on grievance submission — guard against null/undefined.
  if (!priority) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
          'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
          className,
        )}
      >
        —
      </span>
    );
  }
  const label = priority.charAt(0) + priority.slice(1).toLowerCase();
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
        PRIORITY_STYLES[priority],
        className,
      )}
    >
      {label}
    </span>
  );
}

export { PRIORITY_STYLES };
