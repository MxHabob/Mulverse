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
  Terminal,
  PanelLeftClose,
} from 'lucide-react';
import { Sheet, SheetBody, SheetContent } from '@mulverse/ui/components/sheet';
import { useProductsQuery, useOrganizationsQuery } from '@/lib/queries';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'products' | 'identity';
}

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'Workspace',
    items: [{ path: '/overview', label: 'Overview', icon: LayoutDashboard }],
  },
  {
    label: 'Catalog',
    items: [
      { path: '/products', label: 'Products & Catalog', icon: Box, badgeKey: 'products' },
      { path: '/releases', label: 'Releases & Binaries', icon: GitBranch },
    ],
  },
  {
    label: 'Organization management',
    items: [
      { path: '/organizations', label: 'Customer organizations', icon: Building2, badgeKey: 'identity' },
      { path: '/company', label: 'Company teams & access', icon: Users },
    ],
  },
  {
    label: 'Commercial access',
    items: [
      { path: '/licenses', label: 'Commercial Licenses', icon: ShieldCheck },
      { path: '/keys', label: 'Product Keys', icon: KeyRound },
    ],
  },
  {
    label: 'Devices',
    items: [{ path: '/trials', label: 'Trial Devices', icon: Clock3 }],
  },
  {
    label: 'Operations',
    items: [
      { path: '/audit', label: 'Audit Trail', icon: History },
      { path: '/settings', label: 'Engine Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  collapsed: boolean;
  onClose: () => void;
}

const NavigationContents: React.FC<{ onNavigate?: () => void; onClose?: () => void }> = ({
  onNavigate,
  onClose,
}) => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();

  return (
    <div className="flex h-full min-h-0 flex-col select-none">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-black text-primary-foreground shadow-xs">
            M
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-foreground">
              MULVERSE
            </span>
            <span className="text-[9px] font-mono tracking-tight text-muted-foreground">
              LICENSE ENGINE
            </span>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            aria-label="Close sidebar"
            title="Close sidebar"
            onClick={onClose}
            className="hidden h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground md:flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className="sidebar-nav-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        <div className="space-y-3">
          {navGroups.map((group) => (
            <div key={group.label} className="space-y-1">
              <div className="px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path !== '/organizations'}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `group flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all duration-150 ${
                        isActive
                          ? 'border-primary/20 bg-primary/10 font-semibold text-foreground shadow-2xs'
                          : 'border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className={`h-4 w-4 shrink-0 transition-colors ${
                            isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                          }`}
                        />
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.badgeKey === 'products' && products.length > 0 && (
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted-foreground">
                            {products.length}
                          </span>
                        )}
                        {item.badgeKey === 'identity' && organizations.length > 0 && (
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
          ))}
        </div>
      </nav>

      {/* Footer System Node Status */}
      <div className="mx-4 shrink-0 space-y-2 border-t border-border px-1 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Server className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-foreground">Node Authority</span>
          </div>
          <span className="text-[10px] font-mono text-emerald-500 font-medium">Ready</span>
        </div>
        <div className="text-[10px] text-muted-foreground font-mono flex items-center justify-between pt-1 border-t border-border">
          <span className="flex items-center gap-1">
            <Terminal className="h-3 w-3" />
            Ed25519 Engine
          </span>
          <span>v1.0.0</span>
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
    {!collapsed && (
      <aside className="hidden h-full min-h-0 w-64 shrink-0 overflow-hidden border-r border-border bg-card/30 backdrop-blur-xs md:flex">
        <NavigationContents onClose={onClose} />
      </aside>
    )}
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" variant="edge" className="w-[min(82vw,20rem)] overflow-hidden p-0 md:hidden">
        <SheetBody className="min-h-0 flex-1 overflow-hidden p-0">
          <NavigationContents onNavigate={() => onOpenChange(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  </>
);
