import { useQuery } from '@tanstack/react-query';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/data/DataTable';
import { departmentApi } from '@/lib/api';
import type { DepartmentResponse } from '@/types/api';

export default function AdminDepartmentsPage(): JSX.Element {
  const query = useQuery({
    queryKey: ['departments-admin'],
    queryFn: () => departmentApi.list(),
  });

  const columns: Column<DepartmentResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      cell: (d) => <span className="font-medium">{d.name}</span>,
    },
    {
      key: 'code',
      header: 'Code',
      cell: (d) => (
        <span className="font-mono text-xs text-muted-foreground">{d.code ?? '—'}</span>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      cell: (d) => (
        <span className="text-sm text-muted-foreground">{d.description ?? '—'}</span>
      ),
    },
    {
      key: 'active',
      header: 'Status',
      cell: (d) =>
        d.active ? (
          <Badge variant="success">Active</Badge>
        ) : (
          <Badge variant="secondary">Inactive</Badge>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Departments</CardTitle>
          <CardDescription>
            Departments that grievances can be routed to.
            {/* TODO: needs backend endpoint — POST/PATCH department CRUD. Read-only MVP. */}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={columns}
            rows={query.data}
            loading={query.isPending}
            getRowId={(d) => d.id}
            emptyTitle="No departments configured"
            emptyDescription="Add departments from the backend to enable routing."
          />
        </CardContent>
      </Card>
    </div>
  );
}
