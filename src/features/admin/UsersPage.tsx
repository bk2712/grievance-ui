import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Loader2, Pencil, Plus, Search } from 'lucide-react';
import { adminApi as adminApiFull, departmentApi, type CreateStaffRequest } from '@/lib/api';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { DataTable, type Column } from '@/components/data/DataTable';
import { adminApi } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { formatDate } from '@/lib/dates';
import type { Role, UserResponse } from '@/types/api';

const PAGE_SIZE = 20;
const ALL = '__all__';
const ROLES: Role[] = ['CITIZEN', 'OFFICER', 'ADMIN'];

export default function AdminUsersPage(): JSX.Element {
  const [page, setPage] = useState(0);
  const [role, setRole] = useState(ALL);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<UserResponse | null>(null);
  const [creating, setCreating] = useState(false);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ['admin-users', page, role, search],
    queryFn: () =>
      adminApi.listUsers({
        page,
        size: PAGE_SIZE,
        role: role === ALL ? undefined : role,
        search: search || undefined,
      }),
  });

  const toggleEnabled = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) =>
      adminApi.setUserEnabled(id, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ title: 'User updated' });
    },
  });

  const columns = useMemo<Column<UserResponse>[]>(
    () => [
      {
        key: 'name',
        header: 'Name',
        cell: (u) => (
          <div className="min-w-0">
            <div className="truncate font-medium">
              {`${u.firstname} ${u.lastname}`.trim() || '—'}
            </div>
            <div className="truncate text-xs text-muted-foreground">{u.email}</div>
          </div>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        cell: (u) => <Badge variant="secondary">{u.role}</Badge>,
      },
      {
        key: 'enabled',
        header: 'Status',
        cell: (u) =>
          u.enabled ? (
            <Badge variant="success">Active</Badge>
          ) : (
            <Badge variant="destructive">Disabled</Badge>
          ),
      },
      {
        key: 'created',
        header: 'Joined',
        cell: (u) => <span className="text-sm">{formatDate(u.createdAt)}</span>,
      },
      {
        key: 'actions',
        header: '',
        className: 'text-right',
        cell: (u) => (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditing(u)}
              title="Change role"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              size="sm"
              variant={u.enabled ? 'destructive' : 'default'}
              onClick={() => toggleEnabled.mutate({ id: u.id, enabled: !u.enabled })}
              disabled={toggleEnabled.isPending}
            >
              {u.enabled ? 'Disable' : 'Enable'}
            </Button>
          </div>
        ),
      },
    ],
    [toggleEnabled],
  );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
          <div className="space-y-1">
            <CardTitle>Users</CardTitle>
            <CardDescription>Manage citizens, officers, and administrators.</CardDescription>
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" aria-hidden /> New Staff
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground"
                aria-hidden
              />
              <Input
                placeholder="Search by name or email…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                className="pl-8"
              />
            </div>
            <Select
              value={role}
              onValueChange={(v) => {
                setRole(v);
                setPage(0);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All roles</SelectItem>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DataTable
            columns={columns}
            rows={query.data?.content}
            loading={query.isPending}
            getRowId={(u) => u.id}
            emptyTitle="No users match your filters"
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

      <EditRoleDialog
        user={editing}
        onClose={() => setEditing(null)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ['admin-users'] })}
      />

      <CreateStaffDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={() => queryClient.invalidateQueries({ queryKey: ['admin-users'] })}
      />
    </div>
  );
}

function CreateStaffDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}): JSX.Element {
  const { toast } = useToast();
  const [form, setForm] = useState<CreateStaffRequest>({
    email: '',
    firstname: '',
    lastname: '',
    phone: '',
    role: 'OFFICER',
    departmentId: undefined,
    designation: '',
    temporaryPassword: '',
  });

  useEffect(() => {
    if (open) {
      setForm({
        email: '',
        firstname: '',
        lastname: '',
        phone: '',
        role: 'OFFICER',
        departmentId: undefined,
        designation: '',
        temporaryPassword: '',
      });
    }
  }, [open]);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentApi.list(),
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: () => adminApiFull.createStaff(form),
    onSuccess: () => {
      toast({ title: 'Staff account created', description: `${form.email} can now sign in.` });
      onCreated();
      onClose();
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Unable to create staff user.';
      toast({ title: 'Create failed', description: detail, variant: 'destructive' });
    },
  });

  const canSubmit =
    form.email.trim() &&
    form.firstname.trim() &&
    form.lastname.trim() &&
    form.temporaryPassword.length >= 8 &&
    (form.role !== 'OFFICER' || !!form.departmentId);

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New staff account</DialogTitle>
          <DialogDescription>
            Create an officer or administrator. The account is active immediately — share the
            temporary password with the user out-of-band.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="cs-email">Email</Label>
            <Input
              id="cs-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs-first">First name</Label>
            <Input
              id="cs-first"
              value={form.firstname}
              onChange={(e) => setForm((f) => ({ ...f, firstname: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cs-last">Last name</Label>
            <Input
              id="cs-last"
              value={form.lastname}
              onChange={(e) => setForm((f) => ({ ...f, lastname: e.target.value }))}
            />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="cs-phone">Phone (optional)</Label>
            <Input
              id="cs-phone"
              value={form.phone ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Role</Label>
            <Select
              value={form.role}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, role: v as 'OFFICER' | 'ADMIN' }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OFFICER">OFFICER</SelectItem>
                <SelectItem value="ADMIN">ADMIN</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Department {form.role === 'OFFICER' ? '' : '(optional)'}</Label>
            <Select
              value={form.departmentId ? String(form.departmentId) : ''}
              onValueChange={(v) =>
                setForm((f) => ({ ...f, departmentId: v ? Number(v) : undefined }))
              }
              disabled={form.role === 'ADMIN'}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select department" />
              </SelectTrigger>
              <SelectContent>
                {departmentsQuery.data?.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="cs-designation">Designation (optional)</Label>
            <Input
              id="cs-designation"
              value={form.designation ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
            />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label htmlFor="cs-pw">Temporary password</Label>
            <Input
              id="cs-pw"
              type="password"
              placeholder="Min 8 chars incl. upper, lower, digit, special"
              value={form.temporaryPassword}
              onChange={(e) => setForm((f) => ({ ...f, temporaryPassword: e.target.value }))}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={!canSubmit || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditRoleDialog({
  user,
  onClose,
  onSaved,
}: {
  user: UserResponse | null;
  onClose: () => void;
  onSaved: () => void;
}): JSX.Element {
  const { toast } = useToast();
  const [role, setRole] = useState<Role>(user?.role ?? 'CITIZEN');

  // Reset selection when a different user is picked for editing.
  useEffect(() => {
    if (user) setRole(user.role);
  }, [user]);

  const mutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('No user selected');
      return adminApi.updateUserRole(user.id, role);
    },
    onSuccess: () => {
      toast({ title: 'Role updated' });
      onSaved();
      onClose();
    },
  });

  return (
    <Dialog open={!!user} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change role</DialogTitle>
          <DialogDescription>
            {user ? `Update the role for ${user.email}.` : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {/* TODO: needs backend endpoint — PATCH user with department + designation when role=OFFICER. */}
          {role === 'OFFICER' ? (
            <p className="text-xs text-muted-foreground">
              Officer assignments to a department and designation will be configured in a
              follow-up step.
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
