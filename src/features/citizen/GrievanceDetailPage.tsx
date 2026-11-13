import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Loader2,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Send,
  User as UserIcon,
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form';
import { StatusBadge } from '@/components/data/StatusBadge';
import { PriorityBadge } from '@/components/data/PriorityBadge';
import { AiSuggestionCard } from '@/components/data/AiSuggestionCard';
import { EmptyState } from '@/components/data/EmptyState';
import { grievanceApi, paymentApi } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/dates';
import { humanizeStatus } from '@/lib/statusMachine';
import { useLiveNotifications } from '@/hooks/useLiveNotifications';
import { useToast } from '@/components/ui/use-toast';
import { grievanceRemarkSchema, type GrievanceRemarkFormValues } from '@/types/schemas';

export default function CitizenGrievanceDetailPage(): JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { toast } = useToast();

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
  const paymentQuery = useQuery({
    queryKey: ['grievance', id, 'payment-status'],
    queryFn: () => paymentApi.getPaymentStatus(id),
    enabled: !!id,
  });

  const startCheckout = useMutation({
    mutationFn: () => paymentApi.initiateCheckout(id),
    onSuccess: (resp) => {
      // Full page redirect to Stripe's hosted checkout. User returns to /payment/success or /cancel.
      window.location.href = resp.sessionUrl;
    },
    onError: (err) => {
      toast({
        title: 'Could not start payment',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    },
  });

  const downloadReceipt = async () => {
    try {
      const blob = await paymentApi.downloadReceipt(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        title: 'Could not download receipt',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    }
  };

  // Live refresh: invalidate on any notification referencing this grievance.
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

  const addRemark = useMutation({
    mutationFn: (body: GrievanceRemarkFormValues) =>
      grievanceApi.addRemark(id, { message: body.message, internal: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grievance', id, 'remarks'] });
      remarkForm.reset({ message: '' });
      toast({ title: 'Remark added' });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: () => grievanceApi.reopen(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['grievance', id] });
      queryClient.invalidateQueries({ queryKey: ['grievance', id, 'history'] });
      toast({ title: 'Grievance reopened' });
    },
  });

  const remarkForm = useForm<GrievanceRemarkFormValues>({
    resolver: zodResolver(grievanceRemarkSchema),
    defaultValues: { message: '' },
  });

  useEffect(() => {
    remarkForm.reset({ message: '' });
  }, [id, remarkForm]);

  if (grievanceQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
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
            <Link to="/citizen/dashboard">Back to dashboard</Link>
          </Button>
        }
      />
    );
  }

  const g = grievanceQuery.data;
  // Citizen-visible remarks only — backend filters internal remarks for CITIZEN role,
  // but we also guard client-side as defense-in-depth.
  const visibleRemarks = (remarksQuery.data ?? []).filter((r) => !r.internal);
  const canReopen = g.status === 'RESOLVED' || g.status === 'CLOSED';

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild aria-label="Back to dashboard">
            <Link to="/citizen/dashboard">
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
          {canReopen ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => reopenMutation.mutate()}
              disabled={reopenMutation.isPending}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Reopen
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* LEFT: details + AI suggestions */}
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Description</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <p className="whitespace-pre-wrap">{g.description}</p>

              <Separator />

              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <MetaRow
                  icon={Building2}
                  label="Department"
                  value={g.departmentName ?? '—'}
                />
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
                    <div className="mb-2 text-xs font-medium text-muted-foreground">Attachments</div>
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
          />

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <CreditCard className="h-4 w-4" aria-hidden />
                Processing fee
              </CardTitle>
              <CardDescription>
                A one-time ₹100 fee is required to officially file this grievance.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {paymentQuery.isPending ? (
                <Skeleton className="h-9 w-32" />
              ) : paymentQuery.data?.paid ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" aria-hidden />
                    Paid — receipt is available below
                  </div>
                  <Button variant="outline" size="sm" onClick={downloadReceipt}>
                    <Download className="mr-2 h-4 w-4" aria-hidden />
                    Download receipt (PDF)
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => startCheckout.mutate()}
                  disabled={startCheckout.isPending}
                >
                  {startCheckout.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <CreditCard className="mr-2 h-4 w-4" aria-hidden />
                  )}
                  Pay now
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT: timeline + remarks */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4" aria-hidden />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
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
                        <div className="text-xs text-muted-foreground">by {h.changedByName}</div>
                      ) : null}
                      {h.note ? (
                        <div className="mt-1 text-xs italic text-muted-foreground">"{h.note}"</div>
                      ) : null}
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4" aria-hidden />
                Conversation
              </CardTitle>
              <CardDescription>Messages between you and the department.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {remarksQuery.isPending ? (
                <Skeleton className="h-16" />
              ) : visibleRemarks.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No messages yet. Add a remark below.
                </p>
              ) : (
                <ul className="space-y-3">
                  {visibleRemarks.map((r) => (
                    <li key={r.id} className="flex gap-3">
                      <Avatar className="h-7 w-7 shrink-0">
                        <AvatarFallback className="text-[10px]">
                          {(r.authorName ?? '?').slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1 rounded-md bg-muted/40 p-2.5 text-sm">
                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span className="truncate font-medium text-foreground">
                            {r.authorName ?? r.authorRole}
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
                  <div className="flex justify-end">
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
