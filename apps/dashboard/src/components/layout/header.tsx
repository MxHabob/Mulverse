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

export const Header: React.FC = () => {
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
    : organizations[0]?.id || '';
  const currentOrg = organizations.find((organization) => organization.id === activeOrgId);

  return (
    <header className="h-16 border-b border-border bg-card/50 backdrop-blur-xs px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Organization Switcher */}
      <div className="flex items-center gap-3">
        {organizations.length > 0 && (
          <div className="flex items-center gap-2">
            <Select
              value={activeOrgId}
              onValueChange={(val) => {
                setSelectedOrgId(val || null);
                toast.info(`Switched active organization`);
              }}
            >
              <SelectTrigger className="h-8 text-xs bg-card/80 border-border font-medium text-foreground gap-2 rounded-lg">
                <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Select Organization">
                  {currentOrg ? `${currentOrg.name}` : 'Select Organization'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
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
      <div className="flex items-center gap-2">
        {/* Quick Action Sheet Trigger Menu (Midday style) */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="h-8.5 px-3 gap-1.5 text-xs rounded-lg shadow-xs">
              <Plus className="h-3.5 w-3.5" />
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
          className="h-8.5 gap-1.5 text-xs border-border bg-card/60 hover:bg-muted rounded-lg shadow-2xs"
        >
          <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
          <span className="hidden sm:inline">Sync</span>
        </Button>

        {/* Node Status */}
        <Badge
          variant="outline"
          className="h-8 px-2.5 text-[10px] font-mono gap-1.5 border-border rounded-lg"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          {isBackendConnected ? 'LIVE' : 'STANDBY'}
        </Badge>

        {/* User Account / Settings Link */}
        <div className="flex items-center gap-1 pl-2 border-l border-border">
          <Link to="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="h-8.5 px-2.5 gap-2 text-xs text-foreground hover:bg-muted rounded-lg"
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
