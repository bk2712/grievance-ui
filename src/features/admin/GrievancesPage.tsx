import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { DataTable, type Column } from '@/components/data/DataTable';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { adminApi, departmentApi } from '@/lib/api';
import { formatRelative } from '@/lib/dates';
import type { ApplicationStatus, GrievancePriority, GrievanceSummary } from '@/types/api';

const PAGE_SIZE = 20;
const ALL = '__all__';

const STATUSES: ApplicationStatus[] = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
  'REOPENED',
  'ESCALATED',
  'CLOSED',
];
const PRIORITIES: GrievancePriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export default function AdminGrievancesPage(): JSX.Element {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState<string>(ALL);
  const [priority, setPriority] = useState<string>(ALL);
  const [dept, setDept] = useState<string>(ALL);
  const [search, setSearch] = useState('');

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentApi.list(),
  });

  const query = useQuery({
    queryKey: ['admin-grievances', page, status, priority, dept, search],
    queryFn: () =>
      adminApi.listGrievances({
        page,
        size: PAGE_SIZE,
        status: status === ALL ? undefined : status,
        priority: priority === ALL ? undefined : priority,
        departmentId: dept === ALL ? undefined : Number(dept),
        search: search.trim() || undefined,
      }),
  });

  const rows = query.data?.content ?? [];

  const columns: Column<GrievanceSummary>[] = useMemo(
    () => [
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
      {
        key: 'priority',
        header: 'Priority',
        cell: (g) => <PriorityBadge priority={g.priority} />,
      },
      {
        key: 'department',
        header: 'Department',
        cell: (g) => (
          <span className="text-sm text-muted-foreground">{g.departmentName ?? '—'}</span>
        ),
      },
      {
        key: 'assigned',
        header: 'Assigned to',
        cell: (g) => (
          <span className="text-sm text-muted-foreground">
            {g.assignedOfficerId ? g.assignedOfficerId.slice(0, 8) : <em>Unassigned</em>}
          </span>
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
        cell: () => (
          <Button size="sm" variant="outline" tabIndex={-1}>
            Open
          </Button>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>All Grievances</CardTitle>
          <CardDescription>
            Oversight across every department. Click a row to view detail and assign an officer.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                placeholder="Search title or description…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                className="pl-8"
              />
            </div>
            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(0);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All statuses</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace(/_/g, ' ').toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={priority}
              onValueChange={(v) => {
                setPriority(v);
                setPage(0);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All priorities</SelectItem>
                {PRIORITIES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Select
            value={dept}
            onValueChange={(v) => {
              setDept(v);
              setPage(0);
            }}
          >
            <SelectTrigger className="max-w-xs">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All departments</SelectItem>
              {(departmentsQuery.data ?? []).map((d) => (
                <SelectItem key={d.id} value={String(d.id)}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DataTable
            columns={columns}
            rows={rows}
            loading={query.isPending}
            getRowId={(g) => g.id}
            onRowClick={(g) => navigate(`/admin/grievances/${g.id}`)}
            emptyTitle="No grievances match your filters"
            emptyDescription="Try adjusting the filters above."
          />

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
        </CardContent>
      </Card>
    </div>
  );
}
