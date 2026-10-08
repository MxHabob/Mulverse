import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Building2,
  Lock,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { useOrganizationsQuery, usePublicKeyQuery } from '@/lib/queries';
import { usePlatformStore, useAuthStore } from '@/lib/store';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';

export const Header: React.FC = () => {
  const { data: organizations = [], refetch: refetchOrgs } = useOrganizationsQuery();
  const { data: publicKeyInfo = null, isSuccess: isBackendConnected, isFetching, refetch: refetchPK } = usePublicKeyQuery();
  
  const { selectedOrgId, setSelectedOrgId, searchQuery, setSearchQuery } = usePlatformStore();
  const { user, logout } = useAuthStore();

  const handleSync = () => {
    refetchOrgs();
    refetchPK();
  };

  return (
    <header className="h-16 border-b border-border bg-background px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Search Input */}
      <div className="relative w-80 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Filter resources, keys, licenses..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-8.5 h-8.5 bg-muted/40 border-border text-xs text-foreground placeholder:text-muted-foreground rounded-md focus-visible:ring-1 focus-visible:ring-ring"
        />
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-2.5">
        {/* Organization Switcher */}
        {organizations.length > 0 && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/40 border border-border text-xs">
            <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={selectedOrgId || organizations[0]?.id || ''}
              onChange={(e) => setSelectedOrgId(e.target.value || null)}
              className="bg-transparent text-foreground outline-none text-xs cursor-pointer"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id} className="bg-popover text-popover-foreground">
                  {org.name} ({org.slug})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Cryptographic Key Badge */}
        {publicKeyInfo && (
          <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/40 border border-border text-muted-foreground text-[11px] font-mono">
            <Lock className="h-3 w-3 text-muted-foreground" />
            <span>KID: {publicKeyInfo.kid.slice(0, 10)}...</span>
          </div>
        )}

        {/* Refresh button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={isFetching}
          className="h-8 gap-1.5 text-xs border-border bg-muted/40 hover:bg-muted"
        >
          <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
          <span>Sync</span>
        </Button>

        {/* Node Status */}
        <Badge
          variant="outline"
          className="h-7 px-2 text-[10px] font-mono gap-1.5 border-border"
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {isBackendConnected ? 'LIVE' : 'STANDBY'}
        </Badge>

        {/* User Account / Settings Link */}
        <div className="flex items-center gap-1 pl-2 border-l border-border">
          <Link to="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2.5 gap-2 text-xs text-foreground hover:bg-muted"
            >
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="hidden sm:inline-block max-w-[120px] truncate text-xs">
                {user ? user.first_name || user.email : 'Account'}
              </span>
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="icon"
            onClick={logout}
            title="Sign out"
            className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
