import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { Skeleton } from '@/components/ui/skeleton';
import { defaultRouteForRole, getUser, isAuthenticated } from '@/lib/auth';
import type { Role } from '@/types/api';

/**
 * The frontend ships as TWO independent portals on different ports:
 *   - Citizen portal (default, port 5173): public — register, login, submit, track grievances.
 *   - Staff portal   (port 5174): internal — officer + admin only. No citizen signup here.
 *
 * The build picks a portal via `import.meta.env.VITE_PORTAL = 'citizen' | 'staff'` so dev
 * (two `npm run` scripts) and prod (two deploy targets) share one codebase but produce
 * independent URL surfaces.
 */

// ---- Lazy pages ----------------------------------------------------
const LoginPage = lazy(() => import('@/features/auth/LoginPage'));
const RegisterPage = lazy(() => import('@/features/auth/RegisterPage'));
const VerifyEmailPage = lazy(() => import('@/features/auth/VerifyEmailPage'));
const VerifyOtpPage = lazy(() => import('@/features/auth/VerifyOtpPage'));
const ResetPasswordPage = lazy(() => import('@/features/auth/ResetPasswordPage'));
const OAuthSuccessPage = lazy(() => import('@/features/auth/OAuthSuccessPage'));

const CitizenDashboard = lazy(() => import('@/features/citizen/DashboardPage'));
const CitizenSubmit = lazy(() => import('@/features/citizen/SubmitGrievancePage'));
const CitizenDetail = lazy(() => import('@/features/citizen/GrievanceDetailPage'));
const CitizenProfile = lazy(() => import('@/features/citizen/ProfilePage'));

const PaymentSuccess = lazy(() => import('@/features/payment/PaymentSuccessPage'));
const PaymentCancel = lazy(() => import('@/features/payment/PaymentCancelPage'));

const OfficerDashboard = lazy(() => import('@/features/officer/DashboardPage'));
const OfficerQueue = lazy(() => import('@/features/officer/QueuePage'));
const OfficerDetail = lazy(() => import('@/features/officer/GrievanceDetailPage'));

const AdminDashboard = lazy(() => import('@/features/admin/DashboardPage'));
const AdminUsers = lazy(() => import('@/features/admin/UsersPage'));
const AdminAnalytics = lazy(() => import('@/features/admin/AnalyticsPage'));
const AdminDepartments = lazy(() => import('@/features/admin/DepartmentsPage'));
const AdminGrievances = lazy(() => import('@/features/admin/GrievancesPage'));
const AdminGrievanceDetail = lazy(() => import('@/features/admin/GrievanceDetailPage'));

function LazyFallback(): JSX.Element {
  return (
    <div className="space-y-3 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
const withSuspense = (node: JSX.Element) => <Suspense fallback={<LazyFallback />}>{node}</Suspense>;

/** Which portal this build serves. Default = citizen (public) if unset. */
export type PortalKind = 'citizen' | 'staff';
export const PORTAL: PortalKind =
  (import.meta.env.VITE_PORTAL as PortalKind | undefined) ?? 'citizen';

/** Role→landing-route picker is portal-aware: on the staff portal we never send a CITIZEN
 *  to /citizen/dashboard (they shouldn't be here); instead we bounce them to the public portal. */
function landingForRole(role: Role, portal: PortalKind): string {
  if (portal === 'staff') {
    return role === 'ADMIN'
      ? '/admin/dashboard'
      : role === 'OFFICER'
        ? '/officer/dashboard'
        : '/not-allowed';          // CITIZEN on staff portal → explicit error page
  }
  return defaultRouteForRole(role);
}

function RootRedirect(): JSX.Element {
  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  const user = getUser();
  return <Navigate to={user ? landingForRole(user.role, PORTAL) : '/login'} replace />;
}

function NotAllowedPage(): JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="max-w-md space-y-3 text-center">
        <h1 className="text-2xl font-semibold">This is the staff portal</h1>
        <p className="text-muted-foreground">
          Citizens can access their account on the public portal.
        </p>
        <a className="text-primary hover:underline" href="http://localhost:5173/">
          Go to the citizen portal →
        </a>
      </div>
    </div>
  );
}

// ---- Citizen portal routes -----------------------------------------
const citizenRoutes: RouteObject[] = [
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: withSuspense(<LoginPage />) },
  { path: '/register', element: withSuspense(<RegisterPage />) },
  { path: '/verify-email', element: withSuspense(<VerifyEmailPage />) },
  { path: '/verify-otp', element: withSuspense(<VerifyOtpPage />) },
  { path: '/reset-password', element: withSuspense(<ResetPasswordPage />) },
  { path: '/oauth2/success', element: withSuspense(<OAuthSuccessPage />) },
  // Payment return pages — public (Stripe may return with no cookies/headers).
  // The pages themselves still call authenticated endpoints via axios.
  { path: '/payment/success', element: withSuspense(<PaymentSuccess />) },
  { path: '/payment/cancel', element: withSuspense(<PaymentCancel />) },
  {
    element: <ProtectedRoute allow={['CITIZEN']} />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/citizen/dashboard', element: withSuspense(<CitizenDashboard />) },
          { path: '/citizen/submit', element: withSuspense(<CitizenSubmit />) },
          { path: '/citizen/grievances/:id', element: withSuspense(<CitizenDetail />) },
          { path: '/citizen/profile', element: withSuspense(<CitizenProfile />) },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

// ---- Staff portal routes -------------------------------------------
const staffRoutes: RouteObject[] = [
  { path: '/', element: <RootRedirect /> },
  { path: '/login', element: withSuspense(<LoginPage />) },
  { path: '/reset-password', element: withSuspense(<ResetPasswordPage />) },
  { path: '/verify-otp', element: withSuspense(<VerifyOtpPage />) },
  { path: '/oauth2/success', element: withSuspense(<OAuthSuccessPage />) },
  { path: '/not-allowed', element: <NotAllowedPage /> },
  {
    element: <ProtectedRoute allow={['OFFICER']} />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/officer/dashboard', element: withSuspense(<OfficerDashboard />) },
          { path: '/officer/queue', element: withSuspense(<OfficerQueue />) },
          { path: '/officer/grievances/:id', element: withSuspense(<OfficerDetail />) },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute allow={['ADMIN']} />,
    children: [
      {
        element: <AppShell />,
        children: [
          { path: '/admin/dashboard', element: withSuspense(<AdminDashboard />) },
          { path: '/admin/users', element: withSuspense(<AdminUsers />) },
          { path: '/admin/analytics', element: withSuspense(<AdminAnalytics />) },
          { path: '/admin/departments', element: withSuspense(<AdminDepartments />) },
          { path: '/admin/grievances', element: withSuspense(<AdminGrievances />) },
          { path: '/admin/grievances/:id', element: withSuspense(<AdminGrievanceDetail />) },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(PORTAL === 'staff' ? staffRoutes : citizenRoutes);
