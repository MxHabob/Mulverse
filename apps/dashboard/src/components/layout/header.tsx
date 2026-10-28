import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  RefreshCw,
  Building2,
  Lock,
  LogOut,
  User as UserIcon,
  Plus,
  Box,
  ShieldCheck,
  KeyRound,
  GitBranch,
  Menu,
  PanelLeftOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { useOrganizationsQuery, useProductsQuery, usePublicKeyQuery } from '@/lib/queries';
import { usePlatformStore, useAuthStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@mulverse/ui/components/dropdown-menu';

interface HeaderProps {
  onOpenNavigation: () => void;
  onShowSidebar: () => void;
  sidebarCollapsed: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenNavigation,
  onShowSidebar,
  sidebarCollapsed,
}) => {
  const {
    data: organizations = [],
    refetch: refetchOrgs,
    isFetching: isFetchingOrganizations,
    isError: organizationsError,
  } = useOrganizationsQuery();
  const { data: products = [] } = useProductsQuery();
  const {
    data: publicKeyInfo = null,
    isSuccess: isBackendConnected,
    isError: authorityError,
    isFetching: isFetchingAuthority,
    refetch: refetchPK,
  } = usePublicKeyQuery();
  
  const { selectedOrgId, setSelectedOrgId } = usePlatformStore();
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const applicationMatch = location.pathname.match(/^\/applications\/([^/]+)/);
  const applicationId = applicationMatch?.[1];
  const application = products.find((product) => product.id === applicationId);
  const isApplicationContext = Boolean(applicationMatch);
  const applicationSection = applicationMatch
    ? location.pathname.slice(applicationMatch[0].length).split('/').filter(Boolean)[0]
    : undefined;
  const applicationTitles: Record<string, string> = {
    customers: 'Customers',
    plans: 'Plans & catalog',
    licenses: 'Licenses',
    keys: 'Product keys',
    trials: 'Trial devices',
    releases: 'Releases',
  };
  const isFetching = isFetchingAuthority || isFetchingOrganizations;
  const authorityIsOnline = isBackendConnected && !authorityError;
  const pageTitle = isApplicationContext
    ? applicationTitles[applicationSection ?? ''] || 'Overview'
    : location.pathname.startsWith('/customers')
      ? 'Customers'
      : location.pathname === '/access/users'
        ? 'Platform users'
        : location.pathname === '/company'
          ? 'Internal teams & roles'
          : location.pathname === '/overview'
            ? 'Overview'
            : location.pathname === '/products'
              ? 'Products & catalog'
              : location.pathname === '/licenses'
                ? 'Licenses'
                : location.pathname === '/keys'
                  ? 'Product keys'
                  : location.pathname === '/trials'
                    ? 'Trial devices'
                    : location.pathname === '/releases'
                      ? 'Releases'
                      : location.pathname === '/audit'
                        ? 'Audit trail'
                        : 'Platform settings';

  const handleSync = async () => {
    try {
      await Promise.all([
        refetchOrgs({ throwOnError: true }),
        refetchPK({ throwOnError: true }),
      ]);
      toast.success('Engine state synchronized', {
        description: 'Authority status and organization data are up to date.',
      });
    } catch (error: unknown) {
      toast.error('Sync failed', {
        description: error instanceof Error ? error.message : 'Could not reach the platform services.',
      });
    }
  };

  const activeOrgId = organizations.some((organization) => organization.id === selectedOrgId)
    ? selectedOrgId
    : null;
  const currentOrg = organizations.find((organization) => organization.id === activeOrgId);
  const quickActions = [
    { label: 'New application', icon: <Box className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-product' as const },
    { label: 'Issue License', icon: <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'issue-license' as const },
    { label: 'Generate Product Key', icon: <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'generate-key' as const },
    { label: 'Draft Release', icon: <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-release' as const },
    { label: 'New Customer', icon: <Building2 className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-organization' as const },
    { label: 'New User', icon: <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />, sheet: 'create-user' as const },
  ];

  useEffect(() => {
    if (!isFetchingOrganizations && selectedOrgId && !currentOrg) {
      setSelectedOrgId(null);
    }
  }, [currentOrg, isFetchingOrganizations, selectedOrgId, setSelectedOrgId]);

  return (
    <header className="relative z-10 flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-background/90 px-3 py-2 backdrop-blur-xl sm:flex-nowrap sm:gap-4 sm:px-5 sm:py-0 lg:px-7">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        {sidebarCollapsed && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open sidebar"
            title="Open sidebar"
            onClick={onShowSidebar}
            className="hidden h-9 w-9 shrink-0 md:inline-flex"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open navigation"
          onClick={onOpenNavigation}
          className="h-9 w-9 shrink-0 md:hidden"
        >
          <Menu className="h-4 w-4" />
        </Button>
        <div className="hidden min-w-0 flex-1 sm:block sm:flex-initial">
          <div className="truncate text-sm font-semibold text-foreground">{pageTitle}</div>
          <div className="mt-0.5 truncate text-[10px] text-muted-foreground">
            Mulverse <span className="px-1 text-border">/</span>{' '}
            {isApplicationContext ? application?.name || 'Application' : 'Applications'}
          </div>
        </div>
        {!isApplicationContext && <div className="min-w-0 flex-1 sm:flex-initial">
          {organizations.length > 0 ? (
            <Select
              value={activeOrgId || 'all'}
              onValueChange={(val) => {
                setSelectedOrgId(val === 'all' ? null : val);
                toast.info(val === 'all' ? 'Showing all organizations' : 'Switched organization context');
              }}
            >
              <SelectTrigger
                aria-label="Customer context"
                className="h-9 w-full min-w-0 gap-2 truncate rounded-lg border-border bg-card/80 text-xs font-medium text-foreground sm:w-auto sm:min-w-40 sm:max-w-64"
              >
                <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue className="truncate" placeholder="Organization scope">
                  {currentOrg ? currentOrg.name : 'All customers'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All customers</SelectItem>
                {organizations.map((org) => (
                  <SelectItem key={org.id} value={org.id} className="text-xs">
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="flex h-9 min-w-36 items-center gap-2 rounded-lg border border-border bg-card/40 px-3 text-xs text-muted-foreground">
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              {isFetchingOrganizations
                ? 'Loading organizations'
                : organizationsError
                  ? 'Organizations unavailable'
                  : 'All customers'}
            </div>
          )}
        </div>}

        {publicKeyInfo && (
          <div className="hidden items-center gap-1.5 rounded-lg border border-border bg-muted/30 px-2.5 py-2 text-[10px] font-mono text-muted-foreground lg:flex">
            <Lock className="h-3 w-3 text-emerald-500" />
            <span>KID: {publicKeyInfo.kid.slice(0, 8)}...</span>
          </div>
        )}
      </div>

      <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto sm:gap-2">
        {quickActions.length > 0 && <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="h-9 w-9 gap-1.5 rounded-lg px-2 text-xs shadow-xs sm:w-auto sm:px-3">
              <Plus className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {quickActions.map((action, index) => (
              <React.Fragment key={action.sheet}>
                {index === 4 && <DropdownMenuSeparator />}
                <DropdownMenuItem
                  onClick={() => openSheet(action.sheet, action.sheet === 'issue-license' && activeOrgId ? { orgId: activeOrgId } : undefined)}
                  className="gap-2 text-xs cursor-pointer"
                >
                  {action.icon}
                  <span>{action.label}</span>
                </DropdownMenuItem>
              </React.Fragment>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>}

        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={isFetching}
          className="h-9 w-9 gap-1.5 rounded-lg border-border bg-card/60 text-xs shadow-2xs hover:bg-muted sm:w-auto sm:px-3"
        >
          <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
          <span className="hidden sm:inline">Sync</span>
        </Button>

        <Badge
          variant="outline"
          className="h-9 gap-1.5 rounded-lg border-border bg-card/40 px-2 text-[10px] font-mono sm:px-2.5"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${authorityIsOnline ? 'animate-pulse bg-emerald-500' : authorityError ? 'bg-destructive' : 'bg-amber-500'}`} />
          {authorityIsOnline ? 'LIVE' : authorityError ? 'OFFLINE' : 'CONNECTING'}
        </Badge>

        <div className="flex items-center gap-1 border-l border-border pl-1.5 sm:pl-2">
          <Link to="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="h-9 gap-2 rounded-lg px-2 text-xs text-foreground hover:bg-muted sm:px-2.5"
            >
              <div className="h-5 w-5 rounded-full bg-primary/10 border border-border flex items-center justify-center text-[10px] font-semibold text-foreground">
                {user?.first_name ? user.first_name[0]?.toUpperCase() : <UserIcon className="h-3 w-3" />}
              </div>
              <span className="hidden sm:inline-block max-w-25 truncate text-xs font-medium">
                {user ? user.first_name || user.email : 'Account'}
              </span>
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              logout();
              toast.info('Signed out of session');
            }}
            title="Sign out"
            className="h-8.5 w-8.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
