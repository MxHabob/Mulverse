import React from 'react';
import { Link } from 'react-router-dom';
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
import { useOrganizationsQuery, usePublicKeyQuery } from '@/lib/queries';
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
  const { data: organizations = [], refetch: refetchOrgs } = useOrganizationsQuery();
  const { data: publicKeyInfo = null, isSuccess: isBackendConnected, isFetching, refetch: refetchPK } = usePublicKeyQuery();
  
  const { selectedOrgId, setSelectedOrgId } = usePlatformStore();
  const { user, logout } = useAuthStore();

  const handleSync = async () => {
    try {
      await Promise.all([
        refetchOrgs({ throwOnError: true }),
        refetchPK({ throwOnError: true }),
      ]);
      toast.success('Engine state synchronized', {
        description: 'Authority certificates and organization cache refreshed.',
      });
    } catch {
      toast.error('Sync failed', {
        description: 'Could not reach backend authority node.',
      });
    }
  };

  const activeOrgId = organizations.some((organization) => organization.id === selectedOrgId)
    ? selectedOrgId
    : null;
  const currentOrg = organizations.find((organization) => organization.id === activeOrgId);

  return (
    <header className="flex min-h-16 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-card/50 px-3 py-2 backdrop-blur-xs sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
      {/* Left: Organization Switcher */}
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial sm:gap-3">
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
        {organizations.length > 0 && (
          <div className="min-w-0 flex-1 sm:flex-initial">
            <Select
              value={activeOrgId || 'all'}
              onValueChange={(val) => {
                setSelectedOrgId(val === 'all' ? null : val);
                toast.info(val === 'all' ? 'Showing all organizations' : 'Switched organization context');
              }}
            >
              <SelectTrigger className="h-9 w-full min-w-0 gap-2 truncate rounded-lg border-border bg-card/80 text-xs font-medium text-foreground sm:w-auto sm:min-w-40 sm:max-w-64">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue className="truncate" placeholder="Organization scope">
                  {currentOrg ? currentOrg.name : 'All organizations'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All organizations</SelectItem>
                {organizations.map((org) => (
                  <SelectItem key={org.id} value={org.id} className="text-xs">
                    {org.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Cryptographic Key Badge */}
        {publicKeyInfo && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/40 border border-border text-muted-foreground text-[11px] font-mono">
            <Lock className="h-3 w-3 text-emerald-500" />
            <span>KID: {publicKeyInfo.kid.slice(0, 8)}...</span>
          </div>
        )}
      </div>

      {/* Right controls */}
      <div className="flex w-full shrink-0 items-center justify-end gap-1.5 sm:w-auto sm:gap-2">
        {/* Quick Action Sheet Trigger Menu (Midday style) */}
        <DropdownMenu>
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
            <DropdownMenuItem onClick={() => openSheet('create-product')} className="gap-2 text-xs cursor-pointer">
              <Box className="h-3.5 w-3.5 text-muted-foreground" />
              <span>New Product</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openSheet('issue-license')} className="gap-2 text-xs cursor-pointer">
              <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Issue License</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openSheet('generate-key')} className="gap-2 text-xs cursor-pointer">
              <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Generate Product Key</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openSheet('create-release')} className="gap-2 text-xs cursor-pointer">
              <GitBranch className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Draft Release</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => openSheet('create-organization')} className="gap-2 text-xs cursor-pointer">
              <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
              <span>New Organization</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openSheet('create-user')} className="gap-2 text-xs cursor-pointer">
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <span>New User</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Refresh / Sync button */}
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

        {/* Node Status */}
        <Badge
          variant="outline"
          className="h-9 gap-1.5 rounded-lg border-border px-2 text-[10px] font-mono sm:px-2.5"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          {isBackendConnected ? 'LIVE' : 'STANDBY'}
        </Badge>

        {/* User Account / Settings Link */}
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
