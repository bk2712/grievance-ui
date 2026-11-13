import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, XCircle } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { setStoredUser, setToken, defaultRouteForRole } from '@/lib/auth';
import { authApi } from '@/lib/api';

/**
 * Landing page after an OAuth2 provider redirect. The backend attaches the JWT
 * either as a `token` query param (hash is also tolerated as a fallback). We
 * persist it, fetch the current user via /me, and route to the role-appropriate
 * dashboard.
 */
export default function OAuthSuccessPage(): JSX.Element {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  // WHY: strict-mode double-mount in dev would otherwise fire two /me calls.
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const token =
      params.get('token') ??
      new URLSearchParams(window.location.hash.replace(/^#/, '')).get('token');

    if (!token) {
      setError('No authentication token was returned by the provider.');
      return;
    }

    setToken(token);

    authApi
      .me()
      .then((user) => {
        setStoredUser(user);
        navigate(defaultRouteForRole(user.role), { replace: true });
      })
      .catch(() => {
        setError('Could not load your account. Please sign in again.');
      });
  }, [params, navigate]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4 sm:p-6">
        <Card className="w-full max-w-md">
          <CardHeader className="items-center text-center">
            <XCircle className="h-12 w-12 text-destructive" aria-hidden />
            <CardTitle>Sign-in failed</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent />
          <CardFooter className="justify-center">
            <Button onClick={() => navigate('/login')}>Back to sign in</Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20 p-4 sm:p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
          <CardTitle>Signing you in…</CardTitle>
          <CardDescription>Completing authentication.</CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
