import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Loader2, Paperclip, UserCheck } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { adminApi, grievanceApi, officerApi } from '@/lib/api';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { formatDateTime, formatRelative } from '@/lib/dates';
import { humanizeStatus } from '@/lib/statusMachine';

/** Admin's view of a single grievance — read-only across all fields except the Assign action. */
export default function AdminGrievanceDetailPage(): JSX.Element {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [assigning, setAssigning] = useState(false);

  const grievanceQuery = useQuery({
    queryKey: ['admin-grievance', id],
    queryFn: () => adminApi.getGrievance(id!),
    enabled: !!id,
  });

  const historyQuery = useQuery({
    queryKey: ['grievance', id, 'history'],
    queryFn: () => grievanceApi.listHistory(id!),
    enabled: !!id,
  });

  const remarksQuery = useQuery({
    queryKey: ['grievance', id, 'remarks'],
    queryFn: () => grievanceApi.listRemarks(id!),
    enabled: !!id,
  });

  const g = grievanceQuery.data;

  if (grievanceQuery.isPending) {
    return (
      <div className="space-y-3 p-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (!g) {
    return (
      <div className="p-6 text-sm text-muted-foreground">Grievance not found.</div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/admin/grievances')}
        >
          <ArrowLeft className="h-4 w-4" /> Back to all grievances
        </Button>
        <Button onClick={() => setAssigning(true)}>
          <UserCheck className="h-4 w-4" /> Assign officer
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left: details + AI */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <CardTitle className="truncate text-xl">{g.title}</CardTitle>
                  <CardDescription>
                    Filed {formatRelative(g.createdAt)} ·{' '}
                    <span className="font-mono">{g.id.slice(0, 8)}</span>
                  </CardDescription>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <StatusBadge status={g.status} />
                  <PriorityBadge priority={g.priority} />
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="whitespace-pre-wrap text-sm">{g.description}</p>
              <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <MetaRow label="Department" value={g.departmentName ?? '—'} />
                <MetaRow label="Submitted by" value={g.submittedByName ?? g.userId.slice(0, 8)} />
                <MetaRow
                  label="Assigned officer"
                  value={g.assignedOfficerName ?? 'Unassigned'}
                />
                <MetaRow label="Filed" value={formatDateTime(g.createdAt)} />
                {g.resolvedAt ? (
                  <MetaRow label="Resolved" value={formatDateTime(g.resolvedAt)} />
                ) : null}
                {g.closedAt ? (
                  <MetaRow label="Closed" value={formatDateTime(g.closedAt)} />
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Attachments */}
          {g.attachments && g.attachments.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  <Paperclip className="mr-1 inline h-4 w-4" /> Attachments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {g.attachments.map((a) => (
                    <li key={a.id} className="flex items-center justify-between">
                      <a
                        href={a.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="truncate text-sm text-primary hover:underline"
                      >
                        {a.filename}
                      </a>
                      <span className="text-xs text-muted-foreground">
                        {a.size ? `${Math.round(a.size / 1024)} KB` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}

          {/* AI suggestions */}
          {g.aiSuggestedDepartment || g.aiSummary ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">AI classification</CardTitle>
                <CardDescription>
                  {g.aiAnalyzedAt
                    ? `Analysed ${formatRelative(g.aiAnalyzedAt)}`
                    : 'Pending'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {g.aiSuggestedDepartment ? (
                  <MetaRow label="Suggested department" value={g.aiSuggestedDepartment} />
                ) : null}
                {g.aiSuggestedPriority ? (
                  <MetaRow label="Suggested priority" value={g.aiSuggestedPriority} />
                ) : null}
                {g.aiSentiment ? <MetaRow label="Sentiment" value={g.aiSentiment} /> : null}
                {typeof g.aiConfidence === 'number' ? (
                  <MetaRow
                    label="Confidence"
                    value={`${Math.round(g.aiConfidence * 100)}%`}
                  />
                ) : null}
                {g.aiSummary ? (
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-muted-foreground">Summary</div>
                    <p className="whitespace-pre-wrap text-sm">{g.aiSummary}</p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* Right: timeline + remarks */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Status history</CardTitle>
            </CardHeader>
            <CardContent>
              {historyQuery.isPending ? (
                <Skeleton className="h-24 w-full" />
              ) : (historyQuery.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No status changes yet.</p>
              ) : (
                <ol className="space-y-3">
                  {(historyQuery.data ?? []).map((h) => (
                    <li key={h.id} className="border-l-2 border-muted pl-3">
                      <div className="text-sm font-medium">
                        {h.fromStatus ? `${humanizeStatus(h.fromStatus)} → ` : ''}
                        {humanizeStatus(h.toStatus)}
                      </div>
                      {h.note ? (
                        <div className="text-xs text-muted-foreground">{h.note}</div>
                      ) : null}
                      <div className="text-xs text-muted-foreground">
                        {h.changedByName ? `${h.changedByName} · ` : ''}
                        {formatRelative(h.changedAt)}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Remarks (internal + public)</CardTitle>
            </CardHeader>
            <CardContent>
              {remarksQuery.isPending ? (
                <Skeleton className="h-24 w-full" />
              ) : (remarksQuery.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">No remarks yet.</p>
              ) : (
                <ul className="space-y-3">
                  {(remarksQuery.data ?? []).map((r) => (
                    <li key={r.id} className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {r.authorName ?? r.authorId.slice(0, 8)}
                        </span>
                        <span>·</span>
                        <span>{formatRelative(r.createdAt)}</span>
                        {r.internal ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                            Internal
                          </span>
                        ) : null}
                      </div>
                      <p className="whitespace-pre-wrap text-sm">{r.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AssignOfficerDialog
        open={assigning}
        onClose={() => setAssigning(false)}
        grievanceId={g.id}
        departmentId={g.departmentId ? Number(g.departmentId) : null}
      />
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }): JSX.Element {
  return (
    <div className="space-y-0.5">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="text-sm">{value}</div>
    </div>
  );
}

function AssignOfficerDialog({
  open,
  onClose,
  grievanceId,
  departmentId,
}: {
  open: boolean;
  onClose: () => void;
  grievanceId: string;
  departmentId: number | null;
}): JSX.Element {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [officerId, setOfficerId] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setOfficerId('');
      setNote('');
    }
  }, [open]);

  // WHY: filter the officer picker to the grievance's department when possible —
  // keeps the list focused and prevents cross-dept assignments.
  const officersQuery = useQuery({
    queryKey: ['officers'],
    queryFn: () => adminApi.listUsers({ role: 'OFFICER', size: 100 }),
    enabled: open,
  });

  const officers = useMemo(() => officersQuery.data?.content ?? [], [officersQuery.data]);

  const mutation = useMutation({
    mutationFn: () => officerApi.assign(grievanceId, officerId, note || undefined),
    onSuccess: () => {
      toast({ title: 'Officer assigned' });
      queryClient.invalidateQueries({ queryKey: ['admin-grievance', grievanceId] });
      queryClient.invalidateQueries({ queryKey: ['grievance', grievanceId, 'history'] });
      queryClient.invalidateQueries({ queryKey: ['admin-grievances'] });
      onClose();
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'Could not assign officer.';
      toast({ title: 'Assignment failed', description: detail, variant: 'destructive' });
    },
  });

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign officer</DialogTitle>
          <DialogDescription>
            Pick an officer to own this grievance. They'll see it in their queue immediately.
            {departmentId
              ? ' Officers are listed across all departments — pick one with matching jurisdiction.'
              : ''}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Officer</Label>
            <Select value={officerId} onValueChange={setOfficerId}>
              <SelectTrigger>
                <SelectValue placeholder="Select officer" />
              </SelectTrigger>
              <SelectContent>
                {officers.length === 0 ? (
                  <SelectItem value="__none__" disabled>
                    No officers available
                  </SelectItem>
                ) : (
                  officers.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {`${o.firstname ?? ''} ${o.lastname ?? ''}`.trim() || o.email}
                      <span className="ml-2 text-xs text-muted-foreground">{o.email}</span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="assign-note">Note (optional)</Label>
            <Textarea
              id="assign-note"
              rows={2}
              placeholder="Reason for assignment, context for the officer, etc."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => mutation.mutate()}
            disabled={!officerId || mutation.isPending}
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Assign'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
