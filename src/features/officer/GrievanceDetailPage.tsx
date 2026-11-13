import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Clock,
  Loader2,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
  User as UserIcon,
  UserCheck,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { AiSuggestionCard } from '@/components/data/AiSuggestionCard';
import { EmptyState } from '@/components/data/EmptyState';
import { grievanceApi, officerApi } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/dates';
import { allowedOfficerTransitions, humanizeStatus } from '@/lib/statusMachine';
import { useLiveNotifications } from '@/hooks/useLiveNotifications';
import { useToast } from '@/components/ui/use-toast';
import {
  grievanceRemarkSchema,
  grievanceStatusUpdateSchema,
  type GrievanceRemarkFormValues,
  type GrievanceStatusUpdateFormValues,
} from '@/types/schemas';
import type { ApplicationStatus } from '@/types/api';

export default function OfficerGrievanceDetailPage(): JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [internalRemark, setInternalRemark] = useState(true);

  const grievanceQuery = useQuery({
    queryKey: ['grievance', id],
    queryFn: () => grievanceApi.getById(id),
    enabled: !!id,
  });
  const historyQuery = useQuery({
    queryKey: ['grievance', id, 'history'],
    queryFn: () => grievanceApi.listHistory(id),
    enabled: !!id,
  });
  const remarksQuery = useQuery({
    queryKey: ['grievance', id, 'remarks'],
    queryFn: () => grievanceApi.listRemarks(id),
    enabled: !!id,
  });

  useLiveNotifications({
    enabled: !!id,
    onNotification: (n) => {
      if (n.grievanceId === id) {
        queryClient.invalidateQueries({ queryKey: ['grievance', id] });
        queryClient.invalidateQueries({ queryKey: ['grievance', id, 'history'] });
        queryClient.invalidateQueries({ queryKey: ['grievance', id, 'remarks'] });
      }
    },
  });

  const statusForm = useForm<GrievanceStatusUpdateFormValues>({
    resolver: zodResolver(grievanceStatusUpdateSchema),
    defaultValues: { status: 'UNDER_REVIEW', note: '' },
  });

  const remarkForm = useForm<GrievanceRemarkFormValues>({
    resolver: zodResolver(grievanceRemarkSchema),
    defaultValues: { message: '' },
  });

  const updateStatus = useMutation({
    // Map the form shape {status, note} to the backend DTO {newStatus, remarks}.
    mutationFn: (body: GrievanceStatusUpdateFormValues) =>
      officerApi.updateStatus(id, { newStatus: body.status, remarks: body.note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grievance', id] });
      queryClient.invalidateQueries({ queryKey: ['grievance', id, 'history'] });
      statusForm.reset({ status: statusForm.getValues('status'), note: '' });
      toast({ title: 'Status updated' });
    },
  });

  const assignSelf = useMutation({
    mutationFn: () => officerApi.assignToSelf(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grievance', id] });
      toast({ title: 'Assigned to you' });
    },
  });

  const addRemark = useMutation({
    mutationFn: (body: GrievanceRemarkFormValues) =>
      grievanceApi.addRemark(id, { message: body.message, internal: internalRemark }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grievance', id, 'remarks'] });
      remarkForm.reset({ message: '' });
      toast({ title: 'Remark added' });
    },
  });

  // When the grievance loads, pre-select the first legal next-status in the form.
  useEffect(() => {
    const g = grievanceQuery.data;
    if (!g) return;
    const options = allowedOfficerTransitions(g.status);
    if (options.length > 0 && !options.includes(statusForm.getValues('status'))) {
      statusForm.setValue('status', options[0]);
    }
  }, [grievanceQuery.data, statusForm]);

  if (grievanceQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-2" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (grievanceQuery.isError || !grievanceQuery.data) {
    return (
      <EmptyState
        title="Grievance not found"
        description="It may have been removed or you don't have access."
        action={
          <Button asChild variant="outline">
            <Link to="/officer/queue">Back to queue</Link>
          </Button>
        }
      />
    );
  }

  const g = grievanceQuery.data;
  const nextStatuses = allowedOfficerTransitions(g.status);
  const canUpdate = nextStatuses.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild aria-label="Back to queue">
            <Link to="/officer/queue">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-xl font-semibold leading-tight sm:text-2xl">{g.title}</h1>
            <p className="font-mono text-xs text-muted-foreground">{g.trackingNumber}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={g.status} />
          <PriorityBadge priority={g.priority} />
          {!g.assignedOfficerId ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => assignSelf.mutate()}
              disabled={assignSelf.isPending}
            >
              <UserCheck className="h-4 w-4" aria-hidden />
              Assign to me
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* LEFT */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Grievance</CardTitle>
              <CardDescription>
                Filed by {g.citizenName ?? 'a citizen'} · {formatRelative(g.createdAt)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="whitespace-pre-wrap">{g.description}</p>
              <Separator />
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <MetaRow icon={Building2} label="Department" value={g.departmentName ?? '—'} />
                <MetaRow
                  icon={UserIcon}
                  label="Assigned officer"
                  value={g.assignedOfficerName ?? 'Unassigned'}
                />
                <MetaRow icon={Clock} label="Filed" value={formatDateTime(g.createdAt)} />
                <MetaRow icon={Clock} label="Last update" value={formatDateTime(g.updatedAt)} />
                {g.resolvedAt ? (
                  <MetaRow icon={Clock} label="Resolved" value={formatDateTime(g.resolvedAt)} />
                ) : null}
              </dl>

              {g.attachments && g.attachments.length > 0 ? (
                <>
                  <Separator />
                  <div>
                    <div className="mb-2 text-xs font-medium text-muted-foreground">
                      Attachments
                    </div>
                    <ul className="space-y-1">
                      {g.attachments.map((a) => (
                        <li key={a.id}>
                          <a
                            href={a.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
                          >
                            <Paperclip className="h-3.5 w-3.5" aria-hidden />
                            {a.filename}
                            {a.size ? (
                              <span className="text-xs text-muted-foreground">
                                ({Math.round(a.size / 1024)} KB)
                              </span>
                            ) : null}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : null}
            </CardContent>
          </Card>

          <AiSuggestionCard
            suggestedDepartment={g.aiSuggestedDepartment}
            suggestedPriority={g.aiSuggestedPriority}
            sentiment={g.aiSentiment}
            summary={g.aiSummary}
            confidence={g.aiConfidence}
            analyzedAt={g.aiAnalyzedAt}
            onAccept={
              g.aiSuggestedPriority
                ? () => {
                    // Pre-fill status update form with the next sensible status.
                    toast({
                      title: 'AI suggestion applied',
                      description:
                        'Pre-filled the status form. Review and save to confirm.',
                    });
                    // TODO: needs backend endpoint — PATCH department/priority on grievance.
                    const first = nextStatuses[0];
                    if (first) statusForm.setValue('status', first);
                  }
                : undefined
            }
            onOverride={() => {
              toast({
                title: 'Override noted',
                description: 'Fill in the status form manually below.',
              });
            }}
          />

          {/* Status update action */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Update status</CardTitle>
              <CardDescription>
                {canUpdate
                  ? 'Choose the next step for this grievance.'
                  : 'No further status transitions are possible from here.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {canUpdate ? (
                <Form {...statusForm}>
                  <form
                    onSubmit={statusForm.handleSubmit((v) => updateStatus.mutate(v))}
                    className="space-y-3"
                  >
                    <FormField
                      control={statusForm.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>New status</FormLabel>
                          <Select
                            value={field.value}
                            onValueChange={(v) => field.onChange(v as ApplicationStatus)}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {nextStatuses.map((s) => (
                                <SelectItem key={s} value={s}>
                                  {humanizeStatus(s)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={statusForm.control}
                      name="note"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Note (optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              rows={2}
                              placeholder="Add context for the citizen or audit trail"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end">
                      <Button type="submit" size="sm" disabled={updateStatus.isPending}>
                        {updateStatus.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <ArrowUpRight className="h-4 w-4" aria-hidden />
                            Save update
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Current status: <StatusBadge status={g.status} />
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: tabbed timeline + remarks (officers see internal) */}
        <div>
          <Tabs defaultValue="remarks">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="remarks">
                <MessageSquare className="h-4 w-4" aria-hidden />
                Remarks
              </TabsTrigger>
              <TabsTrigger value="timeline">
                <Clock className="h-4 w-4" aria-hidden />
                Timeline
              </TabsTrigger>
            </TabsList>

            <TabsContent value="remarks" className="mt-3">
              <Card>
                <CardContent className="space-y-3 p-4">
                  {remarksQuery.isPending ? (
                    <Skeleton className="h-24" />
                  ) : !remarksQuery.data || remarksQuery.data.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No remarks yet.</p>
                  ) : (
                    <ul className="space-y-3">
                      {remarksQuery.data.map((r) => (
                        <li key={r.id} className="flex gap-3">
                          <Avatar className="h-7 w-7 shrink-0">
                            <AvatarFallback className="text-[10px]">
                              {(r.authorName ?? '?').slice(0, 2).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1 rounded-md bg-muted/40 p-2.5 text-sm">
                            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1 truncate font-medium text-foreground">
                                {r.authorName ?? r.authorRole}
                                {r.internal ? (
                                  <Badge variant="secondary" className="h-4 gap-1 px-1 text-[9px]">
                                    <Lock className="h-2.5 w-2.5" aria-hidden />
                                    Internal
                                  </Badge>
                                ) : null}
                              </span>
                              <span>{formatRelative(r.createdAt)}</span>
                            </div>
                            <p className="mt-1 whitespace-pre-wrap">{r.message}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}

                  <Separator />

                  <Form {...remarkForm}>
                    <form
                      onSubmit={remarkForm.handleSubmit((v) => addRemark.mutate(v))}
                      className="space-y-2"
                    >
                      <FormField
                        control={remarkForm.control}
                        name="message"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Textarea rows={3} placeholder="Add a remark…" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">
                          <input
                            type="checkbox"
                            checked={internalRemark}
                            onChange={(e) => setInternalRemark(e.target.checked)}
                            className="h-3.5 w-3.5"
                          />
                          Internal (not visible to citizen)
                        </label>
                        <Button type="submit" size="sm" disabled={addRemark.isPending}>
                          {addRemark.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Send className="h-4 w-4" aria-hidden />
                              Send
                            </>
                          )}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="timeline" className="mt-3">
              <Card>
                <CardContent className="p-4 text-sm">
                  {historyQuery.isPending ? (
                    <Skeleton className="h-24" />
                  ) : !historyQuery.data || historyQuery.data.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No activity yet.</p>
                  ) : (
                    <ol className="space-y-3 border-l pl-4">
                      {historyQuery.data.map((h) => (
                        <li key={h.id} className="relative">
                          <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
                          <div className="text-xs text-muted-foreground">
                            {formatDateTime(h.changedAt)}
                          </div>
                          <div className="font-medium">
                            {h.fromStatus ? `${humanizeStatus(h.fromStatus)} → ` : ''}
                            {humanizeStatus(h.toStatus)}
                          </div>
                          {h.changedByName ? (
                            <div className="text-xs text-muted-foreground">
                              by {h.changedByName}
                            </div>
                          ) : null}
                          {h.note ? (
                            <div className="mt-1 text-xs italic text-muted-foreground">
                              "{h.note}"
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function MetaRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}): JSX.Element {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-4 w-4 text-muted-foreground" aria-hidden />
      <div>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="font-medium">{value}</dd>
      </div>
    </div>
  );
}
