import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Paperclip, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormDescription,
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
import { departmentApi, grievanceApi } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { grievanceSubmitSchema, type GrievanceSubmitFormValues } from '@/types/schemas';
import type { GrievancePriority } from '@/types/api';

const PRIORITIES: GrievancePriority[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const MAX_FILES = 5; // WHY: backend enforces 5 attachments max per grievance.
const MAX_FILE_SIZE = 10 * 1024 * 1024; // WHY: 10 MB — balances evidence quality with upload time.

export default function SubmitGrievancePage(): JSX.Element {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const departmentsQuery = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentApi.list(),
  });

  const form = useForm<GrievanceSubmitFormValues>({
    resolver: zodResolver(grievanceSubmitSchema),
    defaultValues: { title: '', description: '', departmentId: '', priority: undefined },
  });

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const incoming = Array.from(list);
    const errors: string[] = [];
    const accepted: File[] = [];
    for (const f of incoming) {
      if (f.size > MAX_FILE_SIZE) {
        errors.push(`${f.name} exceeds 10 MB`);
        continue;
      }
      accepted.push(f);
    }
    const combined = [...files, ...accepted].slice(0, MAX_FILES);
    if (files.length + accepted.length > MAX_FILES) {
      errors.push(`Only ${MAX_FILES} files allowed; extras ignored`);
    }
    if (errors.length > 0) {
      toast({
        title: 'Some files were not added',
        description: errors.join('. '),
        variant: 'destructive',
      });
    }
    setFiles(combined);
  };

  const removeFile = (idx: number) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const onSubmit = async (values: GrievanceSubmitFormValues) => {
    setSubmitting(true);
    try {
      // The backend's /submit endpoint accepts the grievance JSON + files in one multipart
      // POST. Our grievanceApi.create() routes to submit() under the hood and passes files.
      const created = await grievanceApi.create(
        {
          title: values.title,
          description: values.description,
          departmentId: values.departmentId || undefined,
          priority: values.priority,
        },
        files.length > 0 ? files : undefined,
      );

      toast({
        title: 'Grievance submitted',
        description: `Tracking: ${created.trackingNumber}`,
      });
      navigate(`/citizen/grievances/${created.id}`, { replace: true });
    } catch (err) {
      const resp = (err as { response?: { data?: { errors?: Record<string, string>; message?: string } } }).response?.data;
      if (resp?.errors) {
        Object.entries(resp.errors).forEach(([field, message]) => {
          form.setError(field as keyof GrievanceSubmitFormValues, { message });
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto max-w-3xl">
      <CardHeader>
        <CardTitle>Submit a grievance</CardTitle>
        <CardDescription>
          Describe the issue clearly. The system will AI-suggest a department and priority if you
          don't choose them.
        </CardDescription>
      </CardHeader>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-5">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Short summary of the issue" {...field} />
                  </FormControl>
                  <FormDescription>At least 10 characters.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={6}
                      placeholder="What happened? When and where? Who was involved?"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>At least 30 characters. Facts and dates help.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="departmentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department (optional)</FormLabel>
                    <Select
                      value={field.value || undefined}
                      onValueChange={(v) => field.onChange(v === '__auto__' ? '' : v)}
                      disabled={departmentsQuery.isPending}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              departmentsQuery.isPending ? 'Loading…' : 'Let AI decide'
                            }
                          />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__auto__">Let AI decide</SelectItem>
                        {departmentsQuery.data
                          ?.filter((d) => d.active)
                          .map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              {d.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority (optional)</FormLabel>
                    <Select
                      value={field.value ?? undefined}
                      onValueChange={(v) => field.onChange(v as GrievancePriority)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Let AI decide" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PRIORITIES.map((p) => (
                          <SelectItem key={p} value={p}>
                            {p.charAt(0) + p.slice(1).toLowerCase()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Attachments (optional)</label>
              <div className="rounded-md border border-dashed p-4">
                <input
                  id="file-input"
                  type="file"
                  multiple
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <label
                  htmlFor="file-input"
                  className="flex cursor-pointer items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
                >
                  <Paperclip className="h-4 w-4" aria-hidden />
                  Choose files (images or PDF, up to {MAX_FILES}, 10 MB each)
                </label>

                {files.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {files.map((f, i) => (
                      <li
                        key={`${f.name}-${i}`}
                        className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-sm"
                      >
                        <span className="truncate pr-2">
                          {f.name}{' '}
                          <span className="text-xs text-muted-foreground">
                            ({(f.size / 1024).toFixed(0)} KB)
                          </span>
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => removeFile(i)}
                          aria-label={`Remove ${f.name}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </CardContent>

          <CardFooter className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Submit grievance'}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
