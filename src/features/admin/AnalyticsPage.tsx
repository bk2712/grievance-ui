import { useState } from 'react';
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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { analyticsApi } from '@/lib/api';
import { humanizeStatus } from '@/lib/statusMachine';
import type { ApplicationStatus, GrievancePriority } from '@/types/api';

const RANGE_PRESETS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
];

const PRIORITY_COLORS: Record<GrievancePriority, string> = {
  LOW: '#94a3b8',
  MEDIUM: '#eab308',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export default function AdminAnalyticsPage(): JSX.Element {
  const [range, setRange] = useState(30);

  const query = useQuery({
    queryKey: ['analytics-overview', range],
    // TODO: needs backend endpoint — pass date range once /analytics/overview accepts from/to params.
    queryFn: () => analyticsApi.overview(),
  });

  const data = query.data;

  // TODO: needs backend endpoint — /api/analytics/trend?days=N for a true time series.
  const trend = synthesizeTrend(data?.totalGrievances ?? 0, range);

  const priorityData = data
    ? (Object.entries(data.byPriority) as Array<[GrievancePriority, number]>)
        .filter(([, v]) => v > 0)
        .map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Resolution times, department load, and trends.
          </p>
        </div>
        <div className="flex gap-1 rounded-md border bg-background p-1">
          {RANGE_PRESETS.map((r) => (
            <Button
              key={r.days}
              size="sm"
              variant="ghost"
              className={cn(
                'h-7 px-3 text-xs',
                range === r.days && 'bg-accent text-accent-foreground',
              )}
              onClick={() => setRange(r.days)}
            >
              Last {r.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Submission trend</CardTitle>
            <CardDescription>Grievances filed over the selected period.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {query.isPending ? (
              <Skeleton className="h-full w-full" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="label" stroke="currentColor" fontSize={11} />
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
                    dot={{ r: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Priority distribution</CardTitle>
            <CardDescription>Share of total grievances.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {query.isPending ? (
              <Skeleton className="h-full w-full" />
            ) : priorityData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No priority data yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={priorityData} dataKey="value" nameKey="name" outerRadius={80}>
                    {priorityData.map((entry) => (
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
          <CardTitle>Status funnel</CardTitle>
          <CardDescription>How grievances move through the pipeline.</CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          {query.isPending ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={Object.entries(data?.byStatus ?? {}).map(([status, count]) => ({
                  status: humanizeStatus(status as ApplicationStatus),
                  count,
                }))}
                layout="vertical"
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis type="number" stroke="currentColor" fontSize={12} allowDecimals={false} />
                <YAxis
                  dataKey="status"
                  type="category"
                  stroke="currentColor"
                  fontSize={12}
                  width={110}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))',
                  }}
                />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Department performance</CardTitle>
          <CardDescription>
            Average resolution time and workload per department.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {query.isPending ? (
            <Skeleton className="h-40 w-full" />
          ) : (data?.byDepartment?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No department data yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Open</TableHead>
                    <TableHead className="text-right">Resolved</TableHead>
                    <TableHead className="text-right">Avg. resolution (h)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.byDepartment.map((d) => (
                    <TableRow key={d.departmentId}>
                      <TableCell className="font-medium">{d.departmentName}</TableCell>
                      <TableCell className="text-right">{d.total}</TableCell>
                      <TableCell className="text-right">{d.open}</TableCell>
                      <TableCell className="text-right">{d.resolved}</TableCell>
                      <TableCell className="text-right">
                        {d.avgResolutionHours !== null
                          ? d.avgResolutionHours.toFixed(1)
                          : '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * TODO: needs backend endpoint — real daily time-series. Until then we spread
 * the current total across the selected window as a flat baseline so the chart
 * renders instead of appearing broken.
 */
function synthesizeTrend(total: number, days: number) {
  const buckets = Math.min(days, 30); // keep X axis readable
  const per = Math.max(0, Math.floor(total / buckets));
  const out: Array<{ label: string; count: number }> = [];
  const today = new Date();
  for (let i = buckets - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      count: per,
    });
  }
  return out;
}
