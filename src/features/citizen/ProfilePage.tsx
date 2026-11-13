import { useQuery } from '@tanstack/react-query';
import { Mail, MapPin, Phone, Shield, UserCircle2 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { authApi } from '@/lib/api';
import { formatDate } from '@/lib/dates';
import type { UserResponse } from '@/types/api';

export default function CitizenProfilePage(): JSX.Element {
  const { user: cachedUser } = useAuth();

  // WHY: pull canonical user from /me so stale localStorage never shows wrong data.
  const query = useQuery({
    queryKey: ['me'],
    queryFn: () => authApi.me(),
    initialData: cachedUser ?? undefined,
  });

  const user: UserResponse | undefined = query.data;
  const initials =
    `${user?.firstname?.[0] ?? ''}${user?.lastname?.[0] ?? ''}`.toUpperCase() || 'U';

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your account details.</CardDescription>
        </CardHeader>
        <CardContent>
          {!user ? (
            <div className="space-y-3">
              <Skeleton className="h-16" />
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-6 w-56" />
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="text-lg">{initials}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="text-lg font-semibold">
                    {`${user.firstname ?? ''} ${user.lastname ?? ''}`.trim() || '—'}
                  </div>
                  <div className="text-sm text-muted-foreground">{user.email}</div>
                </div>
              </div>

              <Separator />

              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <Row icon={Mail} label="Email" value={user.email} />
                <Row icon={Phone} label="Phone" value={user.phone ?? 'Not provided'} />
                <Row icon={Shield} label="Role" value={user.role} />
                <Row
                  icon={MapPin}
                  label="Location"
                  value={
                    [user.city, user.state].filter(Boolean).join(', ') || 'Not provided'
                  }
                />
                <Row
                  icon={UserCircle2}
                  label="Member since"
                  value={formatDate(user.createdAt)}
                />
                <Row
                  icon={Shield}
                  label="Status"
                  value={user.enabled ? 'Active' : 'Disabled'}
                />
              </dl>
              {/* TODO: needs backend endpoint — profile edit form (name/phone/address). */}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Row({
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
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="truncate font-medium">{value}</dd>
      </div>
    </div>
  );
}
