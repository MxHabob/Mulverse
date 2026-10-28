import React from 'react';
import { matchPath, NavLink, useLocation } from 'react-router-dom';
import {
  Building2,
  Clock3,
  GitBranch,
  History,
  KeyRound,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';

export const ApplicationNavigation: React.FC = () => {
  const { pathname } = useLocation();
  const productId =
    matchPath('/applications/:productId/*', pathname)?.params.productId ??
    matchPath('/applications/:productId', pathname)?.params.productId;
  const items = productId
    ? [
        { path: `/applications/${productId}`, label: 'Overview', icon: LayoutDashboard, exact: true },
        { path: `/applications/${productId}/customers`, label: 'Customers', icon: Building2 },
        { path: `/applications/${productId}/plans`, label: 'Plans', icon: ShieldCheck },
        { path: `/applications/${productId}/licenses`, label: 'Licenses', icon: ShieldCheck },
        { path: `/applications/${productId}/keys`, label: 'Product keys', icon: KeyRound },
        { path: `/applications/${productId}/releases`, label: 'Releases', icon: GitBranch },
        { path: `/applications/${productId}/trials`, label: 'Trial devices', icon: Clock3 },
      ]
    : [
        { path: '/applications', label: 'Applications', icon: LayoutDashboard, exact: true },
        { path: '/customers', label: 'Customers', icon: Building2 },
        { path: '/access/users', label: 'Team', icon: Users },
        { path: '/trials', label: 'Trial devices', icon: Clock3 },
        { path: '/audit', label: 'Audit trail', icon: History },
        { path: '/company', label: 'Internal teams', icon: ShieldCheck },
        { path: '/settings', label: 'Settings', icon: Settings },
      ];

  return (
    <nav aria-label="Workspace sections" className="border-b border-border bg-background">
      <div className="flex min-h-11 items-center gap-6 overflow-x-auto px-4 sm:px-6">
        {items.map(({ path, label, icon: Icon, exact }) => (
          <NavLink
            key={path}
            to={path}
            end={exact}
            className={({ isActive }) =>
              `relative flex h-11 shrink-0 items-center gap-2 text-sm transition-colors ${
                isActive ? 'font-medium text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {isActive && <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" />}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
};
