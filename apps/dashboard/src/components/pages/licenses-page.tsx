import React, { useState } from 'react';
import {
  ShieldCheck,
  Plus,
  RefreshCw,
  Ban,
  PauseCircle,
  Clock,
  Laptop,
} from 'lucide-react';
import {
  useProductsQuery,
  useLicensesByProductQuery,
  useRenewLicenseMutation,
  useRevokeLicenseMutation,
  useSuspendLicenseMutation,
  useOrganizationsQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { IssueLicenseSheet } from '@/components/sheets/issue-license-sheet';
import type { License } from '@mulverse/sdk';

export const LicensesPage: React.FC = () => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedProductId, setSelectedProductId } = usePlatformStore();

  const currentProductId = selectedProductId || products[0]?.id || null;
  const { data: licenses = [], isLoading: loadingLicenses } = useLicensesByProductQuery(currentProductId);

  // Selected License for details
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);

  // Sheet & Modal states
  const [isIssueSheetOpen, setIsIssueSheetOpen] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  // Mutations
  const renewMutation = useRenewLicenseMutation(selectedLicense?.id || '', currentProductId || undefined);
  const revokeMutation = useRevokeLicenseMutation(selectedLicense?.id || '', currentProductId || undefined);
  const suspendMutation = useSuspendLicenseMutation(selectedLicense?.id || '', currentProductId || undefined);

  const activeLicense = selectedLicense || licenses[0] || null;

  const handleRenew = async () => {
    if (!activeLicense) return;
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    await renewMutation.mutateAsync(nextYear.toISOString());
  };

  const handleRevoke = async () => {
    if (!activeLicense || !revokeReason) return;
    await revokeMutation.mutateAsync(revokeReason);
    setIsRevoking(false);
    setRevokeReason('');
  };

  const handleSuspend = async () => {
    if (!activeLicense) return;
    await suspendMutation.mutateAsync();
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            <span>Commercial Licenses</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Issue cryptographically verifiable licenses, enforce seat limits, and manage renewals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <select
              value={currentProductId || ''}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="h-8 rounded-md bg-muted/40 border border-border px-3 text-xs text-foreground outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id} className="bg-popover text-popover-foreground">
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <Button
            onClick={() => setIsIssueSheetOpen(true)}
            size="sm"
            className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Issue License</span>
          </Button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Licenses List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Issued Licenses ({licenses.length})
            </span>
          </div>

          {loadingLicenses ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">Loading licenses...</div>
          ) : licenses.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-3">
              <ShieldCheck className="h-8 w-8 text-muted-foreground mx-auto" />
              <p className="text-xs text-muted-foreground">No licenses issued for this product.</p>
              <Button
                onClick={() => setIsIssueSheetOpen(true)}
                size="sm"
                className="text-xs h-8"
              >
                Issue First License
              </Button>
            </Card>
          ) : (
            <div className="space-y-2">
              {licenses.map((lic) => {
                const isSelected = activeLicense?.id === lic.id;
                const org = organizations.find((o) => o.id === lic.organization_id);
                return (
                  <div
                    key={lic.id}
                    onClick={() => setSelectedLicense(lic)}
                    className={`p-3.5 rounded-md border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-muted border-foreground/30 text-foreground font-medium'
                        : 'bg-card border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-sm text-foreground">
                        {org ? org.name : `Org ${lic.organization_id.slice(0, 8)}...`}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] border-border font-mono text-muted-foreground"
                      >
                        {lic.status.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground font-mono mt-1.5">
                      <div className="flex items-center gap-1">
                        <Laptop className="h-3 w-3" />
                        <span>Seats: {lic.max_activations || 'Unlimited'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>Grace: {lic.offline_grace_period_days || 0}d</span>
                      </div>
                    </div>

                    <div className="text-[10px] text-muted-foreground font-mono mt-1.5 truncate">
                      ID: {lic.id}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected License Details & Management Actions */}
        <div className="lg:col-span-7">
          {activeLicense ? (
            <Card className="bg-card border-border space-y-4">
              <CardHeader className="border-b border-border pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-foreground">License Details</CardTitle>
                      <Badge
                        variant="outline"
                        className="text-xs border-border font-mono text-muted-foreground"
                      >
                        {activeLicense.status.toUpperCase()}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-muted-foreground mt-1 font-mono">
                      License ID: {activeLicense.id}
                    </CardDescription>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={handleRenew}
                      disabled={renewMutation.isPending}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-xs border-border bg-card hover:bg-muted"
                    >
                      <RefreshCw className={`h-3 w-3 ${renewMutation.isPending ? 'animate-spin' : ''}`} />
                      <span>Renew 1Y</span>
                    </Button>
                    <Button
                      onClick={handleSuspend}
                      disabled={suspendMutation.isPending}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-xs border-border bg-card hover:bg-muted"
                    >
                      <PauseCircle className="h-3 w-3" />
                      <span>Suspend</span>
                    </Button>
                    <Button
                      onClick={() => setIsRevoking(true)}
                      variant="ghost"
                      size="sm"
                      className="h-8 gap-1 text-xs text-destructive hover:bg-destructive/10"
                    >
                      <Ban className="h-3 w-3" />
                      <span>Revoke</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-6 space-y-6">
                {/* Revocation form modal if active */}
                {isRevoking && (
                  <div className="p-4 rounded-md bg-destructive/10 border border-destructive/20 space-y-3">
                    <div className="text-xs font-semibold text-destructive">Confirm License Revocation</div>
                    <Input
                      placeholder="Reason for revocation..."
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      className="bg-card border-border text-xs"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        onClick={() => setIsRevoking(false)}
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleRevoke}
                        disabled={!revokeReason || revokeMutation.isPending}
                        variant="destructive"
                        size="sm"
                        className="text-xs"
                      >
                        {revokeMutation.isPending ? 'Revoking...' : 'Confirm Revoke'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Parameters Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono">
                  <div className="p-3 rounded-md bg-muted/30 border border-border">
                    <span className="text-muted-foreground text-[11px] font-sans block">Max Seats</span>
                    <span className="font-bold text-sm text-foreground">
                      {activeLicense.max_activations || 'Unlimited'}
                    </span>
                  </div>

                  <div className="p-3 rounded-md bg-muted/30 border border-border">
                    <span className="text-muted-foreground text-[11px] font-sans block">Offline Allowed</span>
                    <span className="font-bold text-sm text-foreground">
                      {activeLicense.offline_allowed ? 'TRUE' : 'FALSE'}
                    </span>
                  </div>

                  <div className="p-3 rounded-md bg-muted/30 border border-border">
                    <span className="text-muted-foreground text-[11px] font-sans block">Grace Window</span>
                    <span className="font-bold text-sm text-foreground">
                      {activeLicense.offline_grace_period_days || 0} Days
                    </span>
                  </div>

                  <div className="p-3 rounded-md bg-muted/30 border border-border">
                    <span className="text-muted-foreground text-[11px] font-sans block">Valid From</span>
                    <span className="text-xs text-foreground">
                      {new Date(activeLicense.valid_from).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="p-3 rounded-md bg-muted/30 border border-border">
                    <span className="text-muted-foreground text-[11px] font-sans block">Expiration</span>
                    <span className="text-xs text-foreground">
                      {activeLicense.valid_until
                        ? new Date(activeLicense.valid_until).toLocaleDateString()
                        : 'Lifetime'}
                    </span>
                  </div>

                  <div className="p-3 rounded-md bg-muted/30 border border-border">
                    <span className="text-muted-foreground text-[11px] font-sans block">Renewal State</span>
                    <span className="text-xs text-foreground">
                      {activeLicense.renewal_state}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border p-12 text-center text-muted-foreground text-xs font-mono">
              [ SELECT A LICENSE TO VIEW CRYPTOGRAPHIC DETAILS ]
            </Card>
          )}
        </div>
      </div>

      {/* Slide-over Issue Sheet */}
      <IssueLicenseSheet
        defaultProductId={currentProductId}
        open={isIssueSheetOpen}
        onOpenChange={setIsIssueSheetOpen}
      />
    </div>
  );
};
