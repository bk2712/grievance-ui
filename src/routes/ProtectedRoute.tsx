import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { defaultRouteForRole, getUser, isAuthenticated } from '@/lib/auth';
import type { Role } from '@/types/api';

export interface ProtectedRouteProps {
  /** Allowed roles. Omit to allow any authenticated role. */
  allow?: Role[];
}

/**
 * Guards a nested route tree. Redirects:
 *   - unauthenticated users → /login (preserving `from`)
 *   - authenticated users with wrong role → their default dashboard
 */
export function ProtectedRoute({ allow }: ProtectedRouteProps): JSX.Element {
  const location = useLocation();
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (allow && allow.length > 0) {
    const user = getUser();
    if (!user || !allow.includes(user.role)) {
      return <Navigate to={user ? defaultRouteForRole(user.role) : '/login'} replace />;
    }
  }
  return <Outlet />;
}

export default ProtectedRoute;
