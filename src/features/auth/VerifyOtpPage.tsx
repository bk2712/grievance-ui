import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { authApi } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import { verifyOtpSchema, type VerifyOtpFormValues } from '@/types/schemas';

/**
 * Two-mode page:
 *  - If URL has ?email=, user is here to verify an OTP sent to that email.
 *  - Otherwise, user asks us to send an OTP by entering their email (forgot-password flow).
 */
export default function VerifyOtpPage(): JSX.Element {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const emailFromUrl = params.get('email') ?? '';

  const [stage, setStage] = useState<'request' | 'verify'>(emailFromUrl ? 'verify' : 'request');
  const [email, setEmail] = useState(emailFromUrl);
  const [sending, setSending] = useState(false);

  const form = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: { email: emailFromUrl, otp: '' },
  });

  // Keep schema's email field in sync with the resolved email.
  useEffect(() => {
    form.setValue('email', email);
  }, [email, form]);

  const requestOtp = async () => {
    if (!email) {
      toast({
        title: 'Email required',
        description: 'Enter the email you registered with.',
        variant: 'destructive',
      });
      return;
    }
    setSending(true);
    try {
      await authApi.forgotPassword(email);
      toast({ title: 'Code sent', description: `We sent a 6-digit code to ${email}.` });
      setStage('verify');
    } catch {
      // Response interceptor already surfaces a toast.
    } finally {
      setSending(false);
    }
  };

  const onVerify = async (values: VerifyOtpFormValues) => {
    try {
      await authApi.verifyOtp({ email: values.email, otp: values.otp });
      navigate(`/reset-password?email=${encodeURIComponent(values.email)}&otp=${values.otp}`);
    } catch (err) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Invalid or expired code';
      form.setError('otp', { message });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4 sm:p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <CardTitle>{stage === 'request' ? 'Reset password' : 'Enter one-time code'}</CardTitle>
          <CardDescription>
            {stage === 'request'
              ? "We'll send a 6-digit code to your email."
              : `We sent a 6-digit code to ${email}.`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {stage === 'request' ? (
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <Button className="w-full" onClick={requestOtp} disabled={sending}>
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Send code'}
              </Button>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onVerify)} className="space-y-4" noValidate>
                <FormField
                  control={form.control}
                  name="otp"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>6-digit code</FormLabel>
                      <FormControl>
                        <OtpInput value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Verify code'
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs"
                  onClick={requestOtp}
                  disabled={sending}
                >
                  {sending ? 'Resending…' : 'Resend code'}
                </Button>
              </form>
            </Form>
          )}
        </CardContent>

        <CardFooter className="justify-center text-sm text-muted-foreground">
          <Link to="/login" className="font-medium text-primary hover:underline">
            Back to sign in
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}

/**
 * 6-digit split OTP input. Auto-advances on digit entry, backspaces to previous
 * on empty, supports paste of a 6-digit code into any cell.
 */
function OtpInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}): JSX.Element {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? '');

  const setDigit = (idx: number, digit: string) => {
    const sanitized = digit.replace(/\D/g, '').slice(0, 1);
    const next = digits.slice();
    next[idx] = sanitized;
    onChange(next.join(''));
    if (sanitized && idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (text.length > 0) {
      e.preventDefault();
      onChange(text);
      refs.current[Math.min(text.length, 5)]?.focus();
    }
  };

  return (
    <div className="flex justify-between gap-2">
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={1}
          value={d}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          className="h-12 w-12 rounded-md border border-input bg-transparent text-center text-lg font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}
