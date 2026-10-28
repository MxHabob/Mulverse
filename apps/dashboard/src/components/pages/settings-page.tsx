import React, { useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Globe,
  Key,
  Lock,
  LogOut,
  RefreshCw,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/lib/store';
import { usePublicKeyQuery, useOrganizationsQuery } from '@/lib/queries';
import { canAccess, useAccessContextQuery } from '@/lib/access';
import { Card, CardContent, CardHeader, CardTitle } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';

export const SettingsPage: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { data: access } = useAccessContextQuery();
  const canReadSigning = canAccess(access, 'signing:read');
  const canReadOrganizations = canAccess(access, 'organizations:read');
  const {
    data: publicKeyInfo = null,
    isSuccess: isBackendConnected,
    isFetching: isFetchingPublicKey,
    refetch: refetchPublicKey,
  } = usePublicKeyQuery(canReadSigning);
  const {
    data: organizations = [],
    isFetching: isFetchingOrganizations,
    refetch: refetchOrganizations,
  } = useOrganizationsQuery(canReadOrganizations);
  const [copiedKey, setCopiedKey] = useState(false);
  const isFetching = isFetchingPublicKey || isFetchingOrganizations;

  const handleCopyKey = async () => {
    if (!publicKeyInfo?.public_key_b64) return;

    try {
      await navigator.clipboard.writeText(publicKeyInfo.public_key_b64);
      setCopiedKey(true);
      toast.info('Copied Ed25519 public key to clipboard');
      setTimeout(() => setCopiedKey(false), 2000);
    } catch (error: unknown) {
      toast.error('Could not copy the public key', {
        description: error instanceof Error ? error.message : 'Clipboard access was denied.',
      });
    }
  };

  const handleSync = async () => {
    try {
      await Promise.all([
        ...(canReadSigning ? [refetchPublicKey({ throwOnError: true })] : []),
        ...(canReadOrganizations ? [refetchOrganizations({ throwOnError: true })] : []),
      ]);
      toast.success('Settings refreshed');
    } catch (error: unknown) {
      toast.error('Sync failed', {
        description: error instanceof Error ? error.message : 'Could not refresh settings.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="text-xs font-semibold font-mono text-foreground">SETTINGS</div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleSync()}
            disabled={isFetching}
            className="h-8 gap-1.5 rounded-lg border-border bg-card/60 text-xs hover:bg-muted"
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
            className="h-8 gap-1.5 rounded-lg text-xs text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-3 w-3" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="rounded-xl border-border bg-card">
          <CardHeader className="border-b border-border p-4">
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-primary" />
              <CardTitle className="text-xs font-semibold text-foreground">Identity Account</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 p-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-xs font-bold text-primary">
                {user ? user.first_name?.[0] || user.email[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-foreground">
                  {user ? `${user.first_name} ${user.last_name}` : 'Administrator'}
                </div>
                <div className="truncate font-mono text-[11px] text-muted-foreground">
                  {user ? user.email : 'No account information'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="h-3 w-3" /> Timezone
                </span>
                <span className="font-mono text-foreground">{user?.timezone || 'UTC'}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Globe className="h-3 w-3" /> Locale
                </span>
                <span className="font-mono text-foreground">{user?.locale || 'en-US'}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/20 p-2">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Building2 className="h-3 w-3" /> Customers
                </span>
                <span className="font-mono text-foreground">
                  {canReadOrganizations ? organizations.length : 'Restricted'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {canReadSigning && (
          <Card className="rounded-xl border-border bg-card lg:col-span-2">
            <CardHeader className="border-b border-border p-4">
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-primary" />
                <CardTitle className="text-xs font-semibold text-foreground">Signing Authority</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 p-4">
              <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">Platform signing service</span>
                  <Badge variant="outline" className="gap-1.5 border-border font-mono text-[10px]">
                    <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {isBackendConnected ? 'Active' : 'Unavailable'}
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Public key (Base64)</label>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={publicKeyInfo?.public_key_b64 || 'Public key unavailable'}
                      className="h-9 rounded-lg border-border bg-card font-mono text-xs text-foreground"
                    />
                    <Button
                      onClick={() => void handleCopyKey()}
                      variant="outline"
                      size="sm"
                      disabled={!publicKeyInfo?.public_key_b64}
                      className="h-9 shrink-0 gap-1.5 rounded-lg border-border bg-card/60 text-xs hover:bg-muted"
                    >
                      {copiedKey
                        ? <Check className="h-3.5 w-3.5 text-emerald-500" />
                        : <Key className="h-3.5 w-3.5 text-muted-foreground" />}
                      <span>{copiedKey ? 'Copied' : 'Copy'}</span>
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-border pt-3 font-mono text-xs sm:grid-cols-2">
                  <div>
                    <span className="mb-1 block font-sans text-[11px] text-muted-foreground">Key ID</span>
                    <span className="block truncate font-semibold text-foreground">
                      {publicKeyInfo?.kid || 'Unavailable'}
                    </span>
                  </div>
                  <div>
                    <span className="mb-1 block font-sans text-[11px] text-muted-foreground">Algorithm</span>
                    <span className="block font-semibold text-foreground">Ed25519</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};
