import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, Clock, Inbox, Siren } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { EmptyState } from '@/components/data/EmptyState';
import { analyticsApi, officerApi } from '@/lib/api';
import { formatRelative } from '@/lib/dates';
import { useAuth } from '@/hooks/useAuth';
import type { ApplicationStatus } from '@/types/api';

export default function OfficerDashboardPage(): JSX.Element {
  const { user } = useAuth();

  const queueQuery = useQuery({
    queryKey: ['officer-queue', 'preview'],
    queryFn: () => officerApi.queue({ page: 0, size: 5 }),
  });

  const overviewQuery = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => analyticsApi.overview(),
  });

  const open = overviewQuery.data?.openGrievances;
  const resolved = overviewQuery.data?.resolvedGrievances;
  const avgHours = overviewQuery.data?.avgResolutionHours;
  const critical = overviewQuery.data?.byPriority?.CRITICAL;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome{user?.firstname ? `, ${user.firstname}` : ''}
        </h1>
        <p className="text-sm text-muted-foreground">
          Here's what's on your plate today.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Inbox}
          label="Open"
          value={open}
          loading={overviewQuery.isPending}
          tint="indigo"
        />
        <StatCard
          icon={Siren}
          label="Critical priority"
          value={critical}
          loading={overviewQuery.isPending}
          tint="red"
        />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={resolved}
          loading={overviewQuery.isPending}
          tint="emerald"
        />
        <StatCard
          icon={Clock}
          label="Avg. resolution"
          value={avgHours !== null && avgHours !== undefined ? `${avgHours.toFixed(1)}h` : '—'}
          loading={overviewQuery.isPending}
          tint="amber"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
          <div>
            <CardTitle>Recent queue</CardTitle>
            <CardDescription>Top 5 grievances assigned to your department.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/officer/queue">Open full queue</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {queueQuery.isPending ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !queueQuery.data || queueQuery.data.content.length === 0 ? (
            <EmptyState
              icon={<AlertTriangle className="h-10 w-10" />}
              title="Nothing in your queue"
              description="New grievances will appear here as they come in."
            />
          ) : (
            <ul className="divide-y">
              {queueQuery.data.content.map((g) => (
                <li key={g.id} className="py-3">
                  <Link
                    to={`/officer/grievances/${g.id}`}
                    className="flex flex-col gap-2 rounded-md p-2 hover:bg-accent sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{g.title}</span>
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {g.trackingNumber}
                        {g.departmentName ? ` · ${g.departmentName}` : ''} · Filed{' '}
                        {formatRelative(g.createdAt)}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <PriorityBadge priority={g.priority} />
                      <StatusBadge status={g.status as ApplicationStatus} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  loading,
  tint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string | undefined;
  loading?: boolean;
  tint: 'indigo' | 'red' | 'emerald' | 'amber';
}): JSX.Element {
  const tintBg = {
    indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
    red: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  }[tint];

  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-md ${tintBg}`}>
          <Icon className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">{label}</div>
          {loading ? (
            <Skeleton className="mt-1 h-6 w-14" />
          ) : (
            <div className="text-xl font-semibold">{value ?? '—'}</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
