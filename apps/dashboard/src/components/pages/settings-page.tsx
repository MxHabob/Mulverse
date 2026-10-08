import React, { useState } from 'react';
import {
  User,
  Key,
  Lock,
  Building2,
  LogOut,
  Check,
  Globe,
  Clock,
  RefreshCw,
} from 'lucide-react';
import { useAuthStore } from '@/lib/store';
import { usePublicKeyQuery, useOrganizationsQuery } from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';

export const SettingsPage: React.FC = () => {
  const { user, logout, token } = useAuthStore();
  const { data: publicKeyInfo = null, isSuccess: isBackendConnected, isFetching, refetch: refetchPK } = usePublicKeyQuery();
  const { data: organizations = [], refetch: refetchOrgs } = useOrganizationsQuery();
  const [copiedKey, setCopiedKey] = useState(false);

  const handleCopyKey = () => {
    if (publicKeyInfo?.public_key_b64) {
      navigator.clipboard.writeText(publicKeyInfo.public_key_b64);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const handleSync = () => {
    refetchPK();
    refetchOrgs();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span>Platform Settings</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Central identity credentials, cryptographic authority tokens, and node configuration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSync}
            disabled={isFetching}
            className="h-8 gap-1.5 text-xs border-border bg-card hover:bg-muted"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
            <span>Sync</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={logout}
            className="h-8 gap-1.5 text-xs text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Profile Card */}
        <Card className="lg:col-span-1 bg-card border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">Identity Account</CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Current authenticated session
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 p-3.5 rounded-md bg-muted/40 border border-border">
              <div className="h-10 w-10 rounded bg-muted text-foreground font-bold flex items-center justify-center text-sm border border-border shrink-0">
                {user ? user.first_name?.[0] || user.email[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-foreground text-sm truncate">
                  {user ? `${user.first_name} ${user.last_name}` : 'Administrator'}
                </div>
                <div className="text-xs text-muted-foreground truncate font-mono">
                  {user ? user.email : 'admin@mulverse.io'}
                </div>
                <Badge variant="outline" className="mt-1 text-[10px] border-border font-mono text-muted-foreground">
                  {user?.status ? user.status.toUpperCase() : 'ACTIVE'}
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-md bg-muted/30 border border-border">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" /> Timezone
                </span>
                <span className="text-foreground font-mono">{user?.timezone || 'UTC'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-muted/30 border border-border">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5" /> Locale
                </span>
                <span className="text-foreground font-mono">{user?.locale || 'en-US'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-md bg-muted/30 border border-border">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" /> Organizations
                </span>
                <span className="text-foreground font-mono">{organizations.length} Assigned</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cryptographic Authority & Node Security */}
        <Card className="lg:col-span-2 bg-card border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">Cryptographic Authority</CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Asymmetric Ed25519 signing key for offline license validation & updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-md bg-muted/40 border border-border space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Node Engine</span>
                <Badge
                  variant="outline"
                  className="text-[10px] border-border font-mono text-muted-foreground"
                >
                  {isBackendConnected ? 'Active (Port 8080)' : 'Connecting...'}
                </Badge>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-muted-foreground font-medium">Public Key (Base64)</label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={publicKeyInfo?.public_key_b64 || 'Ed25519 Public Key Standing By...'}
                    className="bg-card border-border text-xs font-mono text-foreground h-8"
                  />
                  <Button
                    onClick={handleCopyKey}
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs border-border bg-card hover:bg-muted shrink-0"
                  >
                    {copiedKey ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Key className="h-3.5 w-3.5 text-muted-foreground" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1 font-mono">
                <div>
                  <span className="text-muted-foreground text-[11px] font-sans block">Key ID (KID)</span>
                  <span className="text-foreground text-xs truncate block">
                    {publicKeyInfo?.kid || 'kid_primary_ed25519'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px] font-sans block">Algorithm</span>
                  <span className="text-foreground text-xs block">Ed25519 Asymmetric</span>
                </div>
              </div>
            </div>

            {/* Session Token Info */}
            <div className="p-3.5 rounded-md bg-muted/20 border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground">Active Session Bearer</span>
                <Badge variant="outline" className="text-[10px] border-border font-mono text-muted-foreground">
                  HTTP Bearer
                </Badge>
              </div>
              <div className="font-mono text-[11px] text-muted-foreground bg-muted/40 p-2 rounded border border-border truncate">
                {token ? `Bearer ${token}` : 'No session token'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
