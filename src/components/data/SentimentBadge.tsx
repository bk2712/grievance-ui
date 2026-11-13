import { Frown, Meh, Smile } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Sentiment } from '@/types/api';

interface SentimentBadgeProps {
  sentiment: Sentiment;
  className?: string;
  showLabel?: boolean;
}

export function SentimentBadge({
  sentiment,
  className,
  showLabel = true,
}: SentimentBadgeProps): JSX.Element {
  const config = {
    POSITIVE: {
      icon: Smile,
      label: 'Positive',
      cls: 'text-emerald-600 dark:text-emerald-400',
    },
    NEUTRAL: {
      icon: Meh,
      label: 'Neutral',
      cls: 'text-slate-500 dark:text-slate-400',
    },
    NEGATIVE: {
      icon: Frown,
      label: 'Negative',
      cls: 'text-rose-600 dark:text-rose-400',
    },
  }[sentiment];
  const Icon = config.icon;
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs font-medium', config.cls, className)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {showLabel ? config.label : null}
    </span>
  );
}
