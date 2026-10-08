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
} from 'lucide-react';
import { useProductsQuery, useOrganizationsQuery, usePublicKeyQuery } from '@/lib/queries';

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
  { path: '/settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { isSuccess: isBackendConnected } = usePublicKeyQuery();

  return (
    <aside className="w-64 border-r border-border bg-background flex flex-col justify-between shrink-0 select-none">
      {/* Brand Header */}
      <div>
        <div className="h-16 flex items-center justify-between px-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-sm tracking-widest text-foreground uppercase">
              MULVERSE
            </span>
            <span className="text-[10px] font-mono text-muted-foreground tracking-tighter">
              [ ENGINE ]
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className="text-[10px] font-mono text-muted-foreground uppercase">
              {isBackendConnected ? 'LIVE' : 'STANDBY'}
            </span>
          </div>
        </div>

        {/* Navigation items */}
        <div className="px-3 py-4 space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-mono text-muted-foreground uppercase tracking-widest">
            Navigation
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-all duration-150 group ${
                    isActive
                      ? 'bg-muted text-foreground font-semibold border border-border'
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
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted-foreground/10 text-muted-foreground font-mono">
                        {products.length}
                      </span>
                    )}
                    {item.badgeKey === 'identity' && organizations.length > 0 && (
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted-foreground/10 text-muted-foreground font-mono">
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
      <div className="p-3 border-t border-border m-3 rounded-md bg-card border">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <Server className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-xs font-medium text-foreground">Node Authority</span>
          </div>
          <span className="text-[10px] font-mono text-muted-foreground">Port 8080</span>
        </div>
        <div className="text-[10px] text-muted-foreground font-mono flex items-center justify-between">
          <span>Ed25519 Engine</span>
          <span>v0.1.0</span>
        </div>
      </div>
    </aside>
  );
};
