import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Hand, Loader2, Search } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataTable, type Column } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { officerApi } from '@/lib/api';
import { formatRelative } from '@/lib/dates';
import { useToast } from '@/components/ui/use-toast';
import type { GrievanceSummary } from '@/types/api';

const PAGE_SIZE = 20;

type QueueMode = 'mine' | 'open';

export default function OfficerQueuePage(): JSX.Element {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<QueueMode>('mine');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');

  // WHY: separate TanStack cache per mode so switching tabs is instant after first fetch.
  const query = useQuery({
    queryKey: ['officer-queue', mode, page],
    queryFn: () => {
      const params = { page, size: PAGE_SIZE };
      return mode === 'mine' ? officerApi.queue(params) : officerApi.openQueue(params);
    },
  });

  // Client-side search filter — backend endpoints don't accept a search param here.
  const rows = useMemo(() => {
    const content = query.data?.content ?? [];
    if (!search.trim()) return content;
    const needle = search.toLowerCase();
    return content.filter((g) => g.title.toLowerCase().includes(needle));
  }, [query.data, search]);

  const pickUp = useMutation({
    mutationFn: (grievanceId: string) => officerApi.assignToSelf(grievanceId),
    onSuccess: () => {
      toast({ title: 'Assigned to you' });
      queryClient.invalidateQueries({ queryKey: ['officer-queue'] });
    },
    onError: (err) => {
      toast({
        title: 'Could not assign',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    },
  });

  const columns: Column<GrievanceSummary>[] = [
    {
      key: 'title',
      header: 'Grievance',
      cell: (g) => (
        <div className="min-w-0">
          <div className="truncate font-medium">{g.title}</div>
          <div className="truncate font-mono text-xs text-muted-foreground">
            {g.id.slice(0, 8)}
          </div>
        </div>
      ),
    },
    { key: 'status', header: 'Status', cell: (g) => <StatusBadge status={g.status} /> },
    { key: 'priority', header: 'Priority', cell: (g) => <PriorityBadge priority={g.priority} /> },
    {
      key: 'department',
      header: 'Department',
      cell: (g) => (
        <span className="text-sm text-muted-foreground">{g.departmentName ?? '—'}</span>
      ),
    },
    {
      key: 'created',
      header: 'Filed',
      cell: (g) => <span className="text-sm">{formatRelative(g.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: '',
      className: 'text-right',
      cell: (g) =>
        mode === 'open' ? (
          <Button
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              pickUp.mutate(g.id);
            }}
            disabled={pickUp.isPending}
          >
            {pickUp.isPending && pickUp.variables === g.id ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                <Hand className="h-4 w-4" aria-hidden /> Pick up
              </>
            )}
          </Button>
        ) : (
          <Button size="sm" variant="outline" tabIndex={-1}>
            Review
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Grievance Queue</CardTitle>
          <CardDescription>
            Work assigned to you, plus unassigned grievances in your department.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Tabs
            value={mode}
            onValueChange={(v) => {
              setMode(v as QueueMode);
              setPage(0);
            }}
          >
            <TabsList>
              <TabsTrigger value="mine">
                My queue
                {query.data && mode === 'mine' ? (
                  <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">
                    {query.data.totalElements}
                  </span>
                ) : null}
              </TabsTrigger>
              <TabsTrigger value="open">
                Open in my department
                {query.data && mode === 'open' ? (
                  <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs">
                    {query.data.totalElements}
                  </span>
                ) : null}
              </TabsTrigger>
            </TabsList>

            <TabsContent value={mode} className="space-y-3">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground"
                  aria-hidden
                />
                <Input
                  placeholder="Search title…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8"
                />
              </div>

              {/* Mobile cards */}
              <div className="space-y-2 md:hidden">
                {query.isPending ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-24 animate-pulse rounded-md bg-muted" />
                  ))
                ) : rows.length === 0 ? (
                  <EmptyBlurb mode={mode} />
                ) : (
                  rows.map((g) => (
                    <div
                      key={g.id}
                      className="rounded-md border bg-card p-3"
                    >
                      <button
                        type="button"
                        onClick={() => navigate(`/officer/grievances/${g.id}`)}
                        className="block w-full text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate font-medium">{g.title}</div>
                            <div className="truncate font-mono text-xs text-muted-foreground">
                              {g.id.slice(0, 8)}
                            </div>
                          </div>
                          <PriorityBadge priority={g.priority} />
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <StatusBadge status={g.status} />
                          <span className="text-xs text-muted-foreground">
                            {formatRelative(g.createdAt)}
                          </span>
                        </div>
                      </button>
                      {mode === 'open' ? (
                        <Button
                          className="mt-2 w-full"
                          size="sm"
                          onClick={() => pickUp.mutate(g.id)}
                          disabled={pickUp.isPending}
                        >
                          <Hand className="h-4 w-4" aria-hidden /> Pick up
                        </Button>
                      ) : null}
                    </div>
                  ))
                )}
              </div>

              {/* Desktop table */}
              <div className="hidden md:block">
                <DataTable
                  columns={columns}
                  rows={rows}
                  loading={query.isPending}
                  getRowId={(g) => g.id}
                  onRowClick={(g) => navigate(`/officer/grievances/${g.id}`)}
                  emptyTitle={mode === 'mine' ? 'Nothing assigned to you yet' : 'No open grievances in your department'}
                  emptyDescription={
                    mode === 'mine'
                      ? 'Switch to "Open in my department" to pick up unassigned work.'
                      : 'Great — the queue is clear.'
                  }
                />
              </div>

              {query.data && query.data.totalPages > 1 ? (
                <div className="flex items-center justify-between pt-2">
                  <div className="text-sm text-muted-foreground">
                    Page {query.data.page + 1} of {query.data.totalPages} ·{' '}
                    {query.data.totalElements} total
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      disabled={query.data.first}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage((p) => p + 1)}
                      disabled={query.data.last}
                    >
                      Next <ChevronRight className="h-4 w-4" aria-hidden />
                    </Button>
                  </div>
                </div>
              ) : null}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function EmptyBlurb({ mode }: { mode: QueueMode }): JSX.Element {
  return (
    <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
      {mode === 'mine'
        ? 'Nothing is assigned to you right now. Switch to "Open in my department" to pick up work.'
        : 'No open grievances in your department.'}
    </div>
  );
}
