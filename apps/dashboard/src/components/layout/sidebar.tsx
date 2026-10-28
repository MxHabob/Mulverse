import React from 'react';
import { Link, NavLink, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Box,
  Building2,
  Clock3,
  GitBranch,
  History,
  KeyRound,
  LayoutDashboard,
  PanelLeftClose,
  Server,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Sheet, SheetBody, SheetContent } from '@mulverse/ui/components/sheet';
import { useProductsQuery, usePublicKeyQuery } from '@/lib/queries';

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collapsed: boolean;
  onClose: () => void;
}

interface NavigationItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  badge?: number;
}

const NavigationContents: React.FC<{
  collapsed?: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
}> = ({ collapsed = false, onNavigate, onClose }) => {
  const { pathname } = useLocation();
  const { productId } = useParams<{ productId: string }>();
  const { data: products = [] } = useProductsQuery();
  const { isSuccess: authorityConnected, isError: authorityError, isFetching } = usePublicKeyQuery();
  const product = products.find((candidate) => candidate.id === productId);
  const isApplicationContext = pathname.startsWith('/applications/') && Boolean(productId);
  const authorityStatus = authorityError
    ? 'Offline'
    : authorityConnected
      ? 'Ready'
      : isFetching
        ? 'Connecting'
        : 'Waiting';

  const applicationBase = productId
    ? `/applications/${encodeURIComponent(productId)}`
    : '/applications';
  const groups: { label: string; items: NavigationItem[] }[] = isApplicationContext
    ? [
        {
          label: product?.name || 'Application',
          items: [
            { path: applicationBase, label: 'Overview', icon: LayoutDashboard, exact: true },
            { path: `${applicationBase}/customers`, label: 'Customers', icon: Building2 },
            { path: `${applicationBase}/plans`, label: 'Plans & catalog', icon: Box },
            { path: `${applicationBase}/licenses`, label: 'Licenses', icon: ShieldCheck },
            { path: `${applicationBase}/keys`, label: 'Product keys', icon: KeyRound },
            { path: `${applicationBase}/releases`, label: 'Releases', icon: GitBranch },
          ],
        },
      ]
    : [
        {
          label: 'Workspace',
          items: [
            { path: '/applications', label: 'Applications', icon: Box, exact: true, badge: products.length },
            { path: '/customers', label: 'Customers', icon: Building2 },
          ],
        },
        {
          label: 'Platform',
          items: [
            { path: '/access/users', label: 'Platform users', icon: Users },
            { path: '/company', label: 'Internal teams', icon: ShieldCheck },
            { path: '/trials', label: 'Trial devices', icon: Clock3 },
            { path: '/audit', label: 'Audit trail', icon: History },
            { path: '/settings', label: 'Settings', icon: Settings },
          ],
        },
      ];

  return (
    <div className="flex h-full min-h-0 flex-col select-none">
      <div className={`flex h-16 shrink-0 items-center border-b border-border ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <Link to="/applications" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5">
          <div
            title="Mulverse License Engine"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-black text-primary-foreground shadow-xs"
          >
            M
          </div>
          {!collapsed && (
            <div className="flex min-w-0 flex-col">
              <span className="text-xs font-bold uppercase tracking-wider text-foreground">MULVERSE</span>
              <span className="truncate text-[9px] font-mono tracking-tight text-muted-foreground">
                {isApplicationContext ? product?.name || 'APPLICATION' : 'APPLICATIONS'}
              </span>
            </div>
          )}
        </Link>
        {onClose && (
          <button
            type="button"
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            onClick={onClose}
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground md:flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav
        aria-label="Main navigation"
        className={`sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 ${collapsed ? 'px-2' : 'px-3'}`}
      >
        {isApplicationContext && (
          <Link
            to="/applications"
            onClick={onNavigate}
            title={collapsed ? 'All applications' : undefined}
            className={`mb-4 flex items-center rounded-xl border border-transparent py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'}`}
          >
            <ArrowLeft className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && <span>All applications</span>}
          </Link>
        )}
        <div className="space-y-5">
          {groups.map((group) => (
            <div key={group.label} className="space-y-1.5">
              {!collapsed && (
                <div className="truncate px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/75">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.exact}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      `group relative flex w-full items-center rounded-xl border py-2.5 text-xs font-medium transition-all duration-150 ${
                        collapsed ? 'justify-center px-0' : 'gap-3 px-3'
                      } ${
                        isActive
                          ? 'border-primary/15 bg-primary/10 font-semibold text-foreground'
                          : 'border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`h-[18px] w-[18px] shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`} />
                        {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
                        {!collapsed && item.badge !== undefined && item.badge > 0 && (
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </div>
      </nav>

      <div className={`shrink-0 border-t border-border py-3 ${collapsed ? 'px-2' : 'px-4'}`}>
        <div title={`Authority node: ${authorityStatus}`} className={`flex items-center rounded-xl bg-muted/30 ${collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2.5'}`}>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background ${authorityError ? 'text-destructive' : authorityConnected ? 'text-emerald-500' : 'text-muted-foreground'}`}>
            <Server className="h-3.5 w-3.5" />
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-[11px] font-semibold text-foreground">Authority node</span>
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${authorityError ? 'bg-destructive' : authorityConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              </span>
              <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{authorityStatus} · Ed25519</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({ open, onOpenChange, collapsed, onClose }) => (
  <>
    <aside className={`hidden h-full min-h-0 shrink-0 overflow-hidden border-r border-border bg-card/30 transition-[width] duration-200 md:flex ${collapsed ? 'w-[4.25rem]' : 'w-64'}`}>
      <NavigationContents collapsed={collapsed} onClose={collapsed ? undefined : onClose} />
    </aside>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" variant="edge" className="w-[min(82vw,20rem)] overflow-hidden p-0 md:hidden">
        <SheetBody className="min-h-0 flex-1 overflow-hidden p-0">
          <NavigationContents onNavigate={() => onOpenChange(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  </>
);
