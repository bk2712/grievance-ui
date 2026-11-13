import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { authApi } from '@/lib/api';

export default function VerifyEmailPage(): JSX.Element {
  const [params] = useSearchParams();
  const token = params.get('token');

  const query = useQuery({
    queryKey: ['verify-email', token],
    queryFn: () => authApi.verifyEmail(token as string),
    enabled: !!token,
    retry: false,
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4 sm:p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          {!token ? (
            <>
              <XCircle className="h-12 w-12 text-destructive" aria-hidden />
              <CardTitle>Missing token</CardTitle>
              <CardDescription>
                The verification link is incomplete. Please use the link from your email.
              </CardDescription>
            </>
          ) : query.isPending ? (
            <>
              <Loader2 className="h-12 w-12 animate-spin text-primary" aria-hidden />
              <CardTitle>Verifying your email…</CardTitle>
              <CardDescription>This should only take a moment.</CardDescription>
            </>
          ) : query.isError ? (
            <>
              <XCircle className="h-12 w-12 text-destructive" aria-hidden />
              <CardTitle>Verification failed</CardTitle>
              <CardDescription>
                The link may have expired or already been used. Try requesting a new one.
              </CardDescription>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-12 w-12 text-emerald-500" aria-hidden />
              <CardTitle>Email verified</CardTitle>
              <CardDescription>You can now sign in to your account.</CardDescription>
            </>
          )}
        </CardHeader>
        <CardContent />
        <CardFooter className="justify-center">
          <Button asChild>
            <Link to="/login">Back to sign in</Link>
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
