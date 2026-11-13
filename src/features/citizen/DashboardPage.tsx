import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, FileText, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/data/EmptyState';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { grievanceApi } from '@/lib/api';
import { formatDate, formatRelative } from '@/lib/dates';

const PAGE_SIZE = 10; // WHY: 10 fits common laptop viewport without scrolling the shell.

export default function CitizenDashboardPage(): JSX.Element {
  const [page, setPage] = useState(0);

  const query = useQuery({
    queryKey: ['my-grievances', page],
    queryFn: () => grievanceApi.listMine({ page, size: PAGE_SIZE }),
  });

  const data = query.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Grievances</h1>
          <p className="text-sm text-muted-foreground">
            Track the status of grievances you have submitted.
          </p>
        </div>
        <Button asChild>
          <Link to="/citizen/submit">
            <Plus className="h-4 w-4" aria-hidden />
            New grievance
          </Link>
        </Button>
      </div>

      {query.isPending ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      ) : query.isError ? (
        <EmptyState
          title="Could not load grievances"
          description="Please refresh the page or try again shortly."
        />
      ) : !data || data.content.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-10 w-10" />}
          title="No grievances yet"
          description="File your first grievance to get started."
          action={
            <Button asChild>
              <Link to="/citizen/submit">File a grievance</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {data.content.map((g) => (
              <Card
                key={g.id}
                className="transition-shadow hover:shadow-md"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="line-clamp-2 text-base">{g.title}</CardTitle>
                    <PriorityBadge priority={g.priority} />
                  </div>
                  <CardDescription className="font-mono text-xs">
                    {g.trackingNumber}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 pb-3 text-sm">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={g.status} />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {g.departmentName ? <>Dept: {g.departmentName} · </> : null}
                    Filed {formatRelative(g.createdAt)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Last update: {formatDate(g.updatedAt)}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link to={`/citizen/grievances/${g.id}`}>View details</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>

          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <div className="text-sm text-muted-foreground">
                Page {data.page + 1} of {data.totalPages} · {data.totalElements} total
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={data.first}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={data.last}
                >
                  Next <ChevronRight className="h-4 w-4" aria-hidden />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
