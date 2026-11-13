import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { PriorityBadge } from './PriorityBadge';
import { SentimentBadge } from './SentimentBadge';
import type { GrievancePriority, Sentiment } from '@/types/api';

export interface AiSuggestionCardProps {
  suggestedDepartment?: string | null;
  suggestedPriority?: GrievancePriority | null;
  sentiment?: Sentiment | null;
  summary?: string | null;
  confidence?: number | null;
  analyzedAt?: string | null;
  onAccept?: () => void;
  onOverride?: () => void;
}

/**
 * Muted card that surfaces the backend's AI classification output. If no fields
 * are populated, renders nothing — AI analysis may be async and absent on first load.
 */
export function AiSuggestionCard({
  suggestedDepartment,
  suggestedPriority,
  sentiment,
  summary,
  confidence,
  onAccept,
  onOverride,
}: AiSuggestionCardProps): JSX.Element | null {
  const anything = suggestedDepartment || suggestedPriority || sentiment || summary;
  if (!anything) return null;

  const confidencePct = typeof confidence === 'number' ? Math.round(confidence * 100) : null;

  return (
    <Card className="border-dashed bg-muted/40">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden />
          AI Suggestions
          {confidencePct !== null ? (
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {confidencePct}% confidence
            </span>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {summary ? <p className="italic text-muted-foreground">{summary}</p> : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {suggestedDepartment ? (
            <div>
              <div className="text-xs font-medium text-muted-foreground">Suggested dept.</div>
              <div className="mt-1 font-medium">{suggestedDepartment}</div>
            </div>
          ) : null}
          {suggestedPriority ? (
            <div>
              <div className="text-xs font-medium text-muted-foreground">Suggested priority</div>
              <div className="mt-1">
                <PriorityBadge priority={suggestedPriority} />
              </div>
            </div>
          ) : null}
          {sentiment ? (
            <div>
              <div className="text-xs font-medium text-muted-foreground">Sentiment</div>
              <div className="mt-1">
                <SentimentBadge sentiment={sentiment} />
              </div>
            </div>
          ) : null}
        </div>

        {(onAccept || onOverride) ? (
          <>
            <Separator />
            <div className="flex gap-2">
              {onAccept ? (
                <Button size="sm" onClick={onAccept}>
                  Accept suggestion
                </Button>
              ) : null}
              {onOverride ? (
                <Button size="sm" variant="outline" onClick={onOverride}>
                  Override
                </Button>
              ) : null}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
