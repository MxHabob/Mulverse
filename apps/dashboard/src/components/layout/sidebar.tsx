import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Box,
  KeyRound,
  ShieldCheck,
  Laptop,
  GitBranch,
  Users,
  History,
  Settings,
  Server,
  Sparkles,
} from 'lucide-react';
import { useProductsQuery, useOrganizationsQuery, usePublicKeyQuery } from '@/lib/queries';
import { Badge } from '@mulverse/ui/components/badge';

interface NavItem {
  path: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeKey?: 'products' | 'identity';
}

const navItems: NavItem[] = [
  { path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { path: '/products', label: 'Products & Catalog', icon: Box, badgeKey: 'products' },
  { path: '/licenses', label: 'Licenses & Grants', icon: ShieldCheck },
  { path: '/activations', label: 'Device Seats', icon: Laptop },
  { path: '/keys', label: 'Product Keys', icon: KeyRound },
  { path: '/releases', label: 'Releases & Updates', icon: GitBranch },
  { path: '/identity', label: 'Identity & RBAC', icon: Users, badgeKey: 'identity' },
  { path: '/audit', label: 'Audit Trail', icon: History },
  { path: '/settings', label: 'Settings & Security', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { isSuccess: isBackendConnected } = usePublicKeyQuery();

  return (
    <aside className="w-64 border-r border-border bg-card/40 backdrop-blur-xl flex flex-col justify-between shrink-0 select-none">
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center px-6 border-b border-border gap-3">
          <div className="h-9 w-9 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-foreground">MULVERSE</span>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-primary/40 text-primary bg-primary/10">
                PRO
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">Platform Console</p>
          </div>
        </div>

        {/* Navigation items */}
        <div className="px-3 py-4 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
            Core Modules
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                    isActive
                      ? 'bg-primary/15 text-primary border border-primary/30 shadow-xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 transition-colors ${
                        isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                      }`}
                    />
                    <span className="flex-1 text-left">{item.label}</span>
                    {item.badgeKey === 'products' && products.length > 0 && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
                        {products.length}
                      </span>
                    )}
                    {item.badgeKey === 'identity' && organizations.length > 0 && (
                      <span className="text-[11px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-mono">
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

      {/* Footer System Health Status */}
      <div className="p-4 border-t border-border m-3 rounded-xl bg-muted/40 border">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs font-semibold text-foreground">Engine Node</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                isBackendConnected
                  ? 'bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                  : 'bg-amber-500'
              }`}
            />
            <span className="text-[11px] text-muted-foreground font-mono">
              {isBackendConnected ? 'Online' : 'Standby'}
            </span>
          </div>
        </div>
        <div className="text-[11px] text-muted-foreground flex items-center justify-between">
          <span>Port 8080</span>
          <span className="font-mono">v0.1.0-dalek</span>
        </div>
      </div>
    </aside>
  );
};
