import React from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  RefreshCw,
  Building2,
  Lock,
  User,
  Settings,
  LogOut,
} from 'lucide-react';
import { usePlatform } from '../../context/platform-context';
import { useAuth } from '../../context/auth-context';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';

export const Header: React.FC = () => {
  const {
    organizations,
    selectedOrgId,
    setSelectedOrgId,
    publicKeyInfo,
    isBackendConnected,
    refreshData,
    isLoading,
    searchQuery,
    setSearchQuery,
  } = usePlatform();

  const { user, logout } = useAuth();

  return (
    <header className="h-16 border-b border-slate-800/80 bg-slate-950/40 backdrop-blur-xl px-6 flex items-center justify-between gap-4 shrink-0">
      {/* Search Input */}
      <div className="relative w-80 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
        <Input
          type="text"
          placeholder="Quick search products, keys, licenses..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-9 bg-slate-900/60 border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 rounded-lg focus-visible:ring-indigo-500"
        />
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-3">
        {/* Organization Switcher */}
        {organizations.length > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
            <Building2 className="h-3.5 w-3.5 text-indigo-400" />
            <select
              value={selectedOrgId || ''}
              onChange={(e) => setSelectedOrgId(e.target.value || null)}
              className="bg-transparent text-slate-200 outline-none text-xs cursor-pointer"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id} className="bg-slate-900 text-slate-200">
                  {org.name} ({org.slug})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Cryptographic Key Badge */}
        {publicKeyInfo && (
          <div className="hidden lg:flex items-center gap-2 px-2.5 py-1 rounded-md bg-cyan-950/40 border border-cyan-800/40 text-cyan-300 text-[11px] font-mono">
            <Lock className="h-3 w-3 text-cyan-400" />
            <span>Ed25519: {publicKeyInfo.kid.slice(0, 10)}...</span>
          </div>
        )}

        {/* Refresh button */}
        <Button
          variant="outline"
          size="sm"
          onClick={() => refreshData()}
          disabled={isLoading}
          className="h-8 gap-1.5 text-xs border-slate-800 bg-slate-900/60 hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin text-indigo-400' : 'text-slate-400'}`} />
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
          {isBackendConnected ? 'LIVE' : 'OFFLINE'}
        </Badge>

        {/* User Profile / Settings Link */}
        <div className="flex items-center gap-1 pl-2 border-l border-slate-800">
          <Link to="/settings">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-2.5 gap-2 text-xs text-slate-300 hover:text-white hover:bg-slate-800/60"
            >
              <div className="h-5 w-5 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white">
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
            className="h-8 w-8 text-slate-400 hover:text-rose-400 hover:bg-slate-800/60"
          >
            <LogOut className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </header>
  );
};

