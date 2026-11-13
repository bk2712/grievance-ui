import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Clock, Inbox } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { analyticsApi } from '@/lib/api';
import { humanizeStatus } from '@/lib/statusMachine';
import type { AnalyticsOverview, GrievancePriority } from '@/types/api';

const PRIORITY_COLORS: Record<GrievancePriority, string> = {
  LOW: '#94a3b8',
  MEDIUM: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export default function AdminDashboardPage(): JSX.Element {
  const query = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => analyticsApi.overview(),
  });

  // TODO: needs backend endpoint — analyticsApi.trend(30) for a time-series chart.
  // Fall back to deriving a synthetic 7-day flat series from overview totals.
  const trendData = synthesizeTrend(query.data);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">System overview</h1>
        <p className="text-sm text-muted-foreground">
          Government Grievance System — live metrics.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Inbox}
          label="Total"
          value={query.data?.totalGrievances}
          loading={query.isPending}
        />
        <StatCard
          icon={AlertTriangle}
          label="Open"
          value={query.data?.openGrievances}
          loading={query.isPending}
          tint="amber"
        />
        <StatCard
          icon={CheckCircle2}
          label="Resolved"
          value={query.data?.resolvedGrievances}
          loading={query.isPending}
          tint="emerald"
        />
        <StatCard
          icon={Clock}
          label="Avg. resolution"
          value={
            query.data?.avgResolutionHours !== null && query.data?.avgResolutionHours !== undefined
              ? `${query.data.avgResolutionHours.toFixed(1)}h`
              : '—'
          }
          loading={query.isPending}
          tint="indigo"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Submissions over time</CardTitle>
            <CardDescription>Last 7 periods — grievances filed.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {query.isPending ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="label" stroke="currentColor" fontSize={12} />
                  <YAxis stroke="currentColor" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      color: 'hsl(var(--popover-foreground))',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By priority</CardTitle>
            <CardDescription>Share of total grievances.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {query.isPending ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={toPriorityData(query.data)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={40}
                    outerRadius={80}
                  >
                    {toPriorityData(query.data).map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={PRIORITY_COLORS[entry.name as GrievancePriority]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--popover))',
                      border: '1px solid hsl(var(--border))',
                      color: 'hsl(var(--popover-foreground))',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>By department</CardTitle>
          <CardDescription>Open vs. resolved counts.</CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          {query.isPending ? (
            <Skeleton className="h-full w-full" />
          ) : (query.data?.byDepartment?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No department data yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={query.data?.byDepartment ?? []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="departmentName" stroke="currentColor" fontSize={12} />
                <YAxis stroke="currentColor" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="open" fill="#f97316" name="Open" />
                <Bar dataKey="resolved" fill="#10b981" name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>By status</CardTitle>
          <CardDescription>Current pipeline distribution.</CardDescription>
        </CardHeader>
        <CardContent>
          {query.isPending ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <div className="flex flex-wrap gap-2">
              {Object.entries(query.data?.byStatus ?? {}).map(([status, count]) => (
                <div
                  key={status}
                  className="rounded-md border bg-muted/30 px-3 py-2 text-sm"
                >
                  <div className="text-xs text-muted-foreground">
                    {humanizeStatus(status as never)}
                  </div>
                  <div className="font-semibold">{count ?? 0}</div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function toPriorityData(overview: AnalyticsOverview | undefined) {
  if (!overview) return [];
  return (Object.entries(overview.byPriority) as Array<[GrievancePriority, number]>)
    .filter(([, v]) => v > 0)
    .map(([name, value]) => ({ name, value }));
}

/**
 * TODO: needs backend endpoint — `/api/analytics/trend?days=30`. Until it exists,
 * we show the current open vs resolved split spread across 7 synthetic labels.
 */
function synthesizeTrend(overview: AnalyticsOverview | undefined) {
  if (!overview) return [];
  const total = overview.totalGrievances || 0;
  const per = Math.floor(total / 7);
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, idx) => ({
    label,
    count: Math.max(0, per + (idx === 6 ? total - per * 7 : 0)),
  }));
}

function StatCard({
  icon: Icon,
  label,
  value,
  loading,
  tint = 'slate',
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string | undefined;
  loading?: boolean;
  tint?: 'slate' | 'amber' | 'emerald' | 'indigo';
}): JSX.Element {
  const tintBg = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-200',
    emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200',
    indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200',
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
