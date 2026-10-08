import React, { useState } from 'react';
import { useAuth } from '../../context/auth-context';
import { usePlatform } from '../../context/platform-context';
import {
  User,
  Shield,
  Key,
  Lock,
  Mail,
  Building2,
  Server,
  LogOut,
  Sparkles,
  CheckCircle2,
  Globe,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';

export const SettingsPage: React.FC = () => {
  const { user, logout, token } = useAuth();
  const { publicKeyInfo, isBackendConnected, organizations, refreshData, isLoading } = usePlatform();
  const [copiedKey, setCopiedKey] = useState(false);

  const handleCopyKey = () => {
    if (publicKeyInfo?.public_key_b64) {
      navigator.clipboard.writeText(publicKeyInfo.public_key_b64);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <User className="h-5 w-5 text-indigo-400" />
            <span>Account & Platform Settings</span>
          </h1>
          <p className="text-xs text-slate-400">
            Manage your central identity profile, cryptographic authority tokens, and engine configuration.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
          <Button
            variant="destructive"
            size="sm"
            onClick={() => logout()}
            className="h-8 gap-1.5 text-xs bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card */}
        <Card className="lg:col-span-1 bg-slate-900/40 border-slate-800/80">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-indigo-400" />
              <CardTitle className="text-sm font-semibold text-white">Central Identity Profile</CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-400">
              Authenticated user credentials
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/20 shrink-0">
                {user ? user.first_name?.[0] || user.email[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-slate-200 text-sm truncate">
                  {user ? `${user.first_name} ${user.last_name}` : 'Administrator'}
                </div>
                <div className="text-xs text-slate-400 truncate font-mono">
                  {user ? user.email : 'admin@mulverse.io'}
                </div>
                <Badge variant="outline" className="mt-1 text-[10px] border-indigo-500/40 text-indigo-300 bg-indigo-500/10">
                  {user?.status ? user.status.toUpperCase() : 'ROOT ADMIN'}
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-slate-500" /> Timezone
                </span>
                <span className="text-slate-200 font-mono">{user?.timezone || 'UTC'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-slate-500" /> Locale
                </span>
                <span className="text-slate-200 font-mono">{user?.locale || 'en-US'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-950/40 border border-slate-800/60">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-slate-500" /> Organizations
                </span>
                <span className="text-slate-200 font-mono">{organizations.length} Assigned</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cryptographic Authority & Node Security */}
        <Card className="lg:col-span-2 bg-slate-900/40 border-slate-800/80">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-cyan-400" />
              <CardTitle className="text-sm font-semibold text-white">Cryptographic Node Configuration</CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-400">
              Asymmetric Ed25519 signing key authority for offline tokens & binary updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Node Status</span>
                <Badge
                  variant="outline"
                  className={`text-[10px] ${
                    isBackendConnected
                      ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                      : 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                  }`}
                >
                  {isBackendConnected ? 'Active Engine (Port 8080)' : 'Connecting Engine...'}
                </Badge>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-400 font-medium">Public Key (Base64)</label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={publicKeyInfo?.public_key_b64 || 'Ed25519 Public Key Rotating...'}
                    className="bg-slate-900 border-slate-800 text-xs font-mono text-cyan-300 h-9"
                  />
                  <Button
                    onClick={handleCopyKey}
                    variant="outline"
                    className="h-9 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800 shrink-0"
                  >
                    {copiedKey ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> : <Key className="h-3.5 w-3.5 text-slate-400" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <span className="text-slate-500 text-[11px] block">Key ID (KID)</span>
                  <span className="font-mono text-slate-300 text-xs truncate block">
                    {publicKeyInfo?.kid || 'kid_primary_ed25519'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-[11px] block">Cryptographic Algorithm</span>
                  <span className="font-mono text-indigo-400 text-xs block">Ed25519 (dalek 2.1)</span>
                </div>
              </div>
            </div>

            {/* Session Token Info */}
            <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">Active Bearer Session Token</span>
                <Badge variant="outline" className="text-[10px] border-indigo-500/40 text-indigo-300">
                  HTTP Bearer
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500">
                Injected automatically into all SDK HTTP requests via fetch interceptor.
              </p>
              <div className="font-mono text-[11px] text-slate-400 bg-slate-900/80 p-2 rounded-lg border border-slate-800/60 truncate">
                {token ? `Bearer ${token}` : 'No active session token'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
