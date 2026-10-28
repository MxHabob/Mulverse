import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Box,
  KeyRound,
  ShieldCheck,
  Clock3,
  GitBranch,
  Building2,
  Users,
  History,
  Settings,
  Server,
  PanelLeftClose,
} from 'lucide-react';
import { Sheet, SheetBody, SheetContent } from '@mulverse/ui/components/sheet';
import { useProductsQuery, useOrganizationsQuery, usePublicKeyQuery } from '@/lib/queries';
import { canAccess, useAccessContextQuery, type AccessPermission } from '@/lib/access';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'products' | 'identity';
  permission: AccessPermission;
}

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Workspace',
    items: [{ path: '/overview', label: 'Overview', icon: LayoutDashboard, permission: 'analytics:read' }],
  },
  {
    label: 'Products',
    items: [
      { path: '/products', label: 'Products & catalog', icon: Box, badgeKey: 'products', permission: 'products:read' },
      { path: '/releases', label: 'Releases & binaries', icon: GitBranch, permission: 'releases:read' },
    ],
  },
  {
    label: 'Customers',
    items: [
      { path: '/customers', label: 'Customer directory', icon: Building2, badgeKey: 'identity', permission: 'organizations:read' },
      { path: '/customers/products', label: 'Products & deployments', icon: Box, permission: 'organizations:read' },
      { path: '/customers/access', label: 'Customer access', icon: Users, permission: 'members:read' },
      { path: '/customers/employees', label: 'Customer employees', icon: Users, permission: 'employees:read' },
      { path: '/customers/roles', label: 'Customer roles', icon: ShieldCheck, permission: 'organization_roles:read' },
    ],
  },
  {
    label: 'Licensing',
    items: [
      { path: '/licenses', label: 'Licenses', icon: ShieldCheck, permission: 'licenses:read' },
      { path: '/keys', label: 'Product keys', icon: KeyRound, permission: 'keys:read' },
      { path: '/trials', label: 'Trial devices', icon: Clock3, permission: 'trials:read' },
    ],
  },
  {
    label: 'Platform access',
    items: [
      { path: '/access/users', label: 'Platform user accounts', icon: Users, permission: 'users:read' },
      { path: '/company', label: 'Internal teams & roles', icon: Building2, permission: 'company:read' },
    ],
  },
  {
    label: 'Platform operations',
    items: [
      { path: '/audit', label: 'Audit trail', icon: History, permission: 'audit:read' },
      { path: '/settings', label: 'Platform settings', icon: Settings, permission: 'settings:read' },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collapsed: boolean;
  onClose: () => void;
}

const NavigationContents: React.FC<{
  collapsed?: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
}> = ({
  collapsed = false,
  onNavigate,
  onClose,
}) => {
  const accessQuery = useAccessContextQuery();
  const { data: products = [] } = useProductsQuery(
    canAccess(accessQuery.data, 'products:read'),
  );
  const { data: organizations = [] } = useOrganizationsQuery(
    canAccess(accessQuery.data, 'organizations:read'),
  );
  const { isSuccess: authorityConnected, isError: authorityError, isFetching } = usePublicKeyQuery();
  const authorityStatus = authorityError
    ? 'Offline'
    : authorityConnected
      ? 'Ready'
      : isFetching
        ? 'Connecting'
        : 'Waiting';

  return (
    <div className="flex h-full min-h-0 flex-col select-none">
      <div className={`flex h-16 shrink-0 items-center border-b border-border ${collapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
        <div className="flex items-center gap-2.5">
          <div title="Mulverse License Engine" className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-black text-primary-foreground shadow-xs">
            M
          </div>
          {!collapsed && <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">MULVERSE</span>
            <span className="text-[9px] font-mono tracking-tight text-muted-foreground">LICENSE ENGINE</span>
          </div>}
        </div>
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

      <nav aria-label="Main navigation" className={`sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 ${collapsed ? 'px-2' : 'px-3'}`}>
        <div className="space-y-5">
          {accessQuery.isLoading && (
            <p role="status" className={`px-3 py-2 text-[11px] text-muted-foreground ${collapsed ? 'sr-only' : ''}`}>
              Loading access…
            </p>
          )}
          {accessQuery.isError && !collapsed && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
              Access could not be verified. Navigation is locked.
            </p>
          )}
          {accessQuery.data && navGroups.map((group) => {
            const visibleItems = group.items.filter((item) =>
              canAccess(accessQuery.data, item.permission),
            );
            if (visibleItems.length === 0) return null;

            return (
            <div key={group.label} className="space-y-1.5">
              {!collapsed && <div className="px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/75">{group.label}</div>}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path !== '/customers'}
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
                        <Icon
                          className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                            isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                          }`}
                        />
                        {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
                        {!collapsed && item.badgeKey === 'products' && products.length > 0 && (
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">
                            {products.length}
                          </span>
                        )}
                        {!collapsed && item.badgeKey === 'identity' && organizations.length > 0 && (
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">
                            {organizations.length}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
            );
          })}
        </div>
      </nav>

      <div className={`shrink-0 border-t border-border py-3 ${collapsed ? 'px-2' : 'px-4'}`}>
        <div title={`Authority node: ${authorityStatus}`} className={`flex items-center rounded-xl bg-muted/30 ${collapsed ? 'justify-center p-2.5' : 'gap-2.5 px-3 py-2.5'}`}>
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border bg-background ${authorityError ? 'text-destructive' : authorityConnected ? 'text-emerald-500' : 'text-muted-foreground'}`}>
            <Server className="h-3.5 w-3.5" />
          </span>
          {!collapsed && <span className="min-w-0 flex-1">
            <span className="flex items-center justify-between gap-2">
              <span className="truncate text-[11px] font-semibold text-foreground">Authority node</span>
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${authorityError ? 'bg-destructive' : authorityConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            </span>
            <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{authorityStatus} · Ed25519</span>
          </span>}
        </div>
      </div>
    </div>
  );
};

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  onOpenChange,
  collapsed,
  onClose,
}) => (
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
