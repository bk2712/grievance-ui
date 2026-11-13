import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Breadcrumbs } from './Breadcrumbs';
import { ErrorBoundary } from '@/components/data/ErrorBoundary';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import type { Role } from '@/types/api';

export function AppShell(): JSX.Element {
  const { user } = useAuth();
  const role: Role = user?.role ?? 'CITIZEN';
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Close the mobile drawer whenever the route changes so navigation feels natural.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex h-full">
      <Sidebar role={role} />

      {/* Mobile drawer: a Dialog serves as a lightweight off-canvas since we
          don't have a dedicated Sheet primitive yet. */}
      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent className="left-0 top-0 h-full w-72 max-w-full translate-x-0 translate-y-0 rounded-none p-0 sm:rounded-none">
          <DialogHeader className="px-4 py-3">
            <DialogTitle>Navigation</DialogTitle>
          </DialogHeader>
          <div className="h-[calc(100%-56px)] overflow-auto">
            <Sidebar role={role} forceVisible onNavigate={() => setMobileOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center md:hidden">
          <Button
            variant="ghost"
            size="icon"
            className="ml-2 mt-2"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" aria-hidden />
          </Button>
          <div className="flex-1">
            <Topbar />
          </div>
        </div>
        <div className="hidden md:block">
          <Topbar />
        </div>

        <main className="flex-1 overflow-y-auto bg-muted/20 p-4 md:p-6">
          <Breadcrumbs className="mb-4" />
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
