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
  Copy,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/lib/store';
import { usePublicKeyQuery, useOrganizationsQuery } from '@/lib/queries';
import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/card';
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
      toast.info('Copied Ed25519 Public Key to clipboard');
      setTimeout(() => setCopiedKey(false), 2000);
    }
  };

  const handleCopyToken = () => {
    if (token) {
      navigator.clipboard.writeText(token);
      toast.info('Copied Bearer Token to clipboard');
    }
  };

  const handleSync = async () => {
    try {
      await Promise.all([refetchPK(), refetchOrgs()]);
      toast.success('Settings and node credentials refreshed');
    } catch {
      toast.error('Sync failed');
    }
  };

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold text-foreground font-mono">
          SETTINGS
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSync}
            disabled={isFetching}
            className="h-8 gap-1.5 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
          >
            <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin text-primary' : 'text-muted-foreground'}`} />
            <span>Sync</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              logout();
              toast.info('Signed out of session');
            }}
            className="h-8 gap-1.5 text-xs text-destructive hover:bg-destructive/10 rounded-lg"
          >
            <LogOut className="h-3 w-3" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Profile Card */}
        <Card className="lg:col-span-1 bg-card border-border rounded-xl">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-primary" />
              <CardTitle className="text-xs font-semibold text-foreground">Identity Account</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/20 border border-border">
              <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs border border-primary/20 shrink-0">
                {user ? user.first_name?.[0] || user.email[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-foreground text-xs truncate">
                  {user ? `${user.first_name} ${user.last_name}` : 'Administrator'}
                </div>
                <div className="text-[11px] text-muted-foreground truncate font-mono">
                  {user ? user.email : 'admin@mulverse.io'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3 w-3" /> Timezone
                </span>
                <span className="text-foreground font-mono">{user?.timezone || 'UTC'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Globe className="h-3 w-3" /> Locale
                </span>
                <span className="text-foreground font-mono">{user?.locale || 'en-US'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3 w-3" /> Orgs
                </span>
                <span className="text-foreground font-mono">{organizations.length}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cryptographic Authority & Node Security */}
        <Card className="lg:col-span-2 bg-card border-border rounded-xl">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-primary" />
              <CardTitle className="text-xs font-semibold text-foreground">Cryptographic Authority</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="p-4.5 rounded-xl bg-muted/30 border border-border space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Node Engine Authority</span>
                <Badge
                  variant="outline"
                  className="text-[10px] border-border font-mono gap-1.5"
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  {isBackendConnected ? 'Active (Port 8080)' : 'Connecting...'}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-muted-foreground font-medium">Public Key (Base64)</label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={publicKeyInfo?.public_key_b64 || 'Ed25519 Public Key Standing By...'}
                    className="bg-card border-border text-xs font-mono text-foreground h-9 rounded-lg"
                  />
                  <Button
                    onClick={handleCopyKey}
                    variant="outline"
                    size="sm"
                    className="h-9 text-xs border-border bg-card/60 hover:bg-muted shrink-0 rounded-lg"
                  >
                    {copiedKey ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Key className="h-3.5 w-3.5 text-muted-foreground" />}
                    <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 font-mono border-t border-border">
                <div>
                  <span className="text-muted-foreground text-[11px] font-sans block mb-1">Key ID (KID)</span>
                  <span className="text-foreground text-xs font-semibold truncate block">
                    {publicKeyInfo?.kid || 'kid_primary_ed25519'}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px] font-sans block mb-1">Algorithm</span>
                  <span className="text-foreground text-xs font-semibold block">Ed25519 Asymmetric</span>
                </div>
              </div>
            </div>

            {/* Session Token Info */}
            <div className="p-4 rounded-xl bg-muted/20 border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Active Session Bearer</span>
                <button
                  onClick={handleCopyToken}
                  className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 font-sans"
                >
                  <Copy className="h-3 w-3" />
                  <span>Copy Token</span>
                </button>
              </div>
              <div className="font-mono text-[11px] text-muted-foreground bg-muted/40 p-2.5 rounded-lg border border-border truncate">
                {token ? `Bearer ${token}` : 'No session token'}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
