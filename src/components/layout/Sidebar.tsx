import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  FileText,
  Inbox,
  LayoutDashboard,
  PlusCircle,
  Users,
  User as UserIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Role } from '@/types/api';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  CITIZEN: [
    { to: '/citizen/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/citizen/submit', label: 'Submit Grievance', icon: PlusCircle },
    { to: '/citizen/profile', label: 'Profile', icon: UserIcon },
  ],
  OFFICER: [
    { to: '/officer/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/officer/queue', label: 'Queue', icon: Inbox },
  ],
  ADMIN: [
    { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/departments', label: 'Departments', icon: Building2 },
    { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    { to: '/admin/grievances', label: 'All Grievances', icon: FileText },
  ],
};

export interface SidebarProps {
  role: Role;
  /** When true, the sidebar renders inline instead of being hidden on small screens
   *  (used by the mobile drawer in AppShell). */
  forceVisible?: boolean;
  /** Called when any nav link is clicked — lets the mobile drawer close itself. */
  onNavigate?: () => void;
}

export function Sidebar({ role, forceVisible, onNavigate }: SidebarProps): JSX.Element {
  const items = NAV_BY_ROLE[role];
  return (
    <aside
      className={cn(
        'w-64 shrink-0 border-r bg-background flex-col',
        forceVisible ? 'flex h-full' : 'hidden md:flex',
      )}
    >
      {!forceVisible ? (
        <div className="flex h-14 items-center border-b px-6 font-semibold">
          {import.meta.env.VITE_APP_NAME ?? 'Grievance System'}
        </div>
      ) : null}
      <nav className="flex-1 space-y-1 p-3">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => onNavigate?.()}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-accent text-accent-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t p-3 text-xs text-muted-foreground">Role: {role}</div>
    </aside>
  );
}
