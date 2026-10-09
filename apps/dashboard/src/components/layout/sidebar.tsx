import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Box,
  KeyRound,
  ShieldCheck,
  Laptop,
  Clock3,
  GitBranch,
  Users,
  History,
  Settings,
  Server,
  Terminal,
} from 'lucide-react';
import { Sheet, SheetBody, SheetContent, SheetHeader, SheetTitle } from '@mulverse/ui/components/sheet';
import { useProductsQuery, useOrganizationsQuery } from '@/lib/queries';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'products' | 'identity';
}

const navItems: NavItem[] = [
  { path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { path: '/products', label: 'Products & Catalog', icon: Box, badgeKey: 'products' },
  { path: '/licenses', label: 'Commercial Licenses', icon: ShieldCheck },
  { path: '/activations', label: 'Device Seats', icon: Laptop },
  { path: '/trials', label: 'Trial Devices', icon: Clock3 },
  { path: '/keys', label: 'Product Keys', icon: KeyRound },
  { path: '/releases', label: 'Releases & Binaries', icon: GitBranch },
  { path: '/identity', label: 'Identity & RBAC', icon: Users, badgeKey: 'identity' },
  { path: '/audit', label: 'Audit Trail', icon: History },
  { path: '/settings', label: 'Engine Settings', icon: Settings },
];

interface SidebarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const NavigationContents: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();

  return (
    <div className="flex h-full flex-col justify-between select-none">
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-primary text-primary-foreground flex items-center justify-center font-black text-xs shadow-xs">
              M
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-xs tracking-wider text-foreground uppercase">
                MULVERSE
              </span>
              <span className="text-[9px] font-mono text-muted-foreground tracking-tight">
                LICENSE ENGINE
              </span>
            </div>
          </div>
        </div>

        {/* Navigation items */}
        <div className="px-3 py-4 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
            Platform
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all duration-150 group ${
                    isActive
                      ? 'bg-primary/10 text-foreground font-semibold border border-primary/20 shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50 border border-transparent'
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
                    <span className="flex-1 text-left truncate">{item.label}</span>
                    {item.badgeKey === 'products' && products.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono font-medium">
                        {products.length}
                      </span>
                    )}
                    {item.badgeKey === 'identity' && organizations.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono font-medium">
                        {organizations.length}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </div>

      {/* Footer System Node Status */}
      <div className="p-3 border border-border m-3 rounded-xl bg-card shadow-2xs space-y-2">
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

export const Sidebar: React.FC<SidebarProps> = ({ open, onOpenChange }) => (
  <>
    <aside className="hidden w-64 shrink-0 border-r border-border bg-card/30 backdrop-blur-xs md:flex">
      <NavigationContents />
    </aside>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        variant="edge"
        className="w-[min(82vw,20rem)] p-0 md:hidden"
      >
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-xs font-black text-primary-foreground">M</span>
            <span className="text-xs font-bold tracking-wider">MULVERSE</span>
          </SheetTitle>
        </SheetHeader>
        <SheetBody className="p-0">
          <NavigationContents onNavigate={() => onOpenChange(false)} />
        </SheetBody>
      </SheetContent>
    </Sheet>
  </>
);
