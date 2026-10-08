import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Building2,
  Lock,
  LogOut,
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
    <header className="h-16 border-b border-border bg-card/40 backdrop-blur-xl px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Search Input */}
      <div className="relative w-80 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Quick search products, keys, licenses..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 bg-muted/60 border-border text-xs text-foreground placeholder:text-muted-foreground rounded-lg focus-visible:ring-ring"
        />
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Organization Switcher */}
        {organizations.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/60 border border-border text-xs">
            <Building2 className="h-3.5 w-3.5 text-primary" />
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
          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary text-[11px] font-mono">
            <Lock className="h-3 w-3 text-primary" />
            <span>Ed25519: {publicKeyInfo.kid.slice(0, 10)}...</span>
          </div>
        )}

        {/* Refresh button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleSync}
          disabled={isFetching}
          className="h-8 gap-1.5 text-xs border-border bg-muted/60 hover:bg-muted"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
          <span>Sync</span>
        </Button>

        {/* Platform Status */}
        <Badge
          variant="outline"
          className={`h-7 px-2.5 text-xs font-mono gap-1.5 ${
            isBackendConnected
              ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
              : 'border-amber-500/40 text-amber-400 bg-amber-500/10'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          {isBackendConnected ? 'LIVE' : 'STANDBY'}
        </Badge>

        {/* User Profile / Settings Link */}
        <div className="flex items-center gap-1 pl-2 border-l border-border">
          <Link to="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2.5 gap-2 text-xs text-foreground hover:bg-muted/80"
            >
              <div className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[10px] font-bold">
                {user ? user.first_name?.[0] || user.email[0].toUpperCase() : 'U'}
              </div>
              <span className="hidden sm:inline-block max-w-[120px] truncate text-[11px]">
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
