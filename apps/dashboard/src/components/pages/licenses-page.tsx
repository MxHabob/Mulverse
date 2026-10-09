import React, { useState } from 'react';
import {
  Plus,
  RefreshCw,
  Ban,
  PauseCircle,
  Copy,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useProductsQuery,
  useLicensesByProductQuery,
  useRenewLicenseMutation,
  useRevokeLicenseMutation,
  useSuspendLicenseMutation,
  useOrganizationsQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { useSearchFilter, useStatusFilter, useProductFilter } from '@/lib/filters';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { ListSkeleton } from '@/components/loading/data-skeletons';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { extractErrorMessage } from '@/lib/api';
import type { License } from '@mulverse/sdk';

export const LicensesPage: React.FC = () => {
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedProductId, selectedOrgId, setSelectedProductId } = usePlatformStore();

  const [search, setSearch] = useSearchFilter('q', '');
  const [statusFilter, setStatusFilter] = useStatusFilter('status', 'all');
  const [productParam, setProductParam] = useProductFilter('productId', '');

  const currentProductId = productParam || selectedProductId || products[0]?.id || null;
  const currentOrgId = organizations.some((organization) => organization.id === selectedOrgId)
    ? selectedOrgId
    : organizations[0]?.id || null;
  const {
    data: licenses = [],
    isLoading: loadingLicenses,
    isError: licensesError,
    error: licensesErrorDetails,
  } = useLicensesByProductQuery(currentProductId, currentOrgId);
  const organizationLicenses = licenses.filter(
    (license) => !currentOrgId || license.organization_id === currentOrgId,
  );

  // Selected License for details
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);

  // Revoke state
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  // Mutations
  const renewMutation = useRenewLicenseMutation();
  const revokeMutation = useRevokeLicenseMutation();
  const suspendMutation = useSuspendLicenseMutation();

  const filteredLicenses = organizationLicenses.filter((lic) => {
    if (statusFilter !== 'all' && lic.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (!search) return true;
    const q = search.toLowerCase();
    const org = organizations.find((o) => o.id === lic.organization_id);
    return (
      lic.id.toLowerCase().includes(q) ||
      (org && org.name.toLowerCase().includes(q)) ||
      (org && org.slug.toLowerCase().includes(q))
    );
  });

  const activeLicense =
    selectedLicense && organizationLicenses.some((l) => l.id === selectedLicense.id)
      ? selectedLicense
      : filteredLicenses[0] || organizationLicenses[0] || null;

  const handleRenew = async () => {
    if (!activeLicense?.id) return;
    const currentEnd = activeLicense.valid_until ? new Date(activeLicense.valid_until) : new Date();
    const nextYear = currentEnd > new Date() ? currentEnd : new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    toast.promise(
      renewMutation.mutateAsync({
        licenseId: activeLicense.id,
        newValidUntil: nextYear.toISOString(),
      }),
      {
        loading: 'Renewing...',
        success: 'License renewed for 1 year',
        error: (err) => extractErrorMessage(err, 'Failed to renew license'),
      }
    );
  };

  const handleRevoke = async () => {
    if (!activeLicense?.id || !revokeReason) return;
    try {
      await revokeMutation.mutateAsync({
        licenseId: activeLicense.id,
        reason: revokeReason,
      });
      toast.success('License revoked');
      setIsRevoking(false);
      setRevokeReason('');
    } catch (err: unknown) {
      toast.error('Failed to revoke license', {
        description: extractErrorMessage(err, 'Failed to revoke license'),
      });
    }
  };

  const handleSuspend = async () => {
    if (!activeLicense?.id) return;
    toast.promise(suspendMutation.mutateAsync(activeLicense.id), {
      loading: 'Updating...',
      success: 'License status updated',
      error: (err) => extractErrorMessage(err, 'Failed to update license status'),
    });
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.info(`Copied ${label}`);
  };

  return (
    <div className="space-y-4">
      {/* Midday DataFilterBar with Issue License Action */}
      <DataFilterBar
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter licenses..."
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { label: 'All Statuses', value: 'all' },
          { label: 'Active', value: 'active' },
          { label: 'Suspended', value: 'suspended' },
          { label: 'Revoked', value: 'revoked' },
          { label: 'Expired', value: 'expired' },
        ]}
        productFilter={currentProductId || ''}
        onProductChange={(id) => {
          setProductParam(id);
          setSelectedProductId(id || null);
        }}
        productOptions={products.map((p) => ({ label: p.name, value: p.id }))}
        totalCount={organizationLicenses.length}
        filteredCount={filteredLicenses.length}
        resourceName="licenses"
      >
        <Button
          onClick={() => openSheet('issue-license', { productId: currentProductId || undefined })}
          size="sm"
          className="h-8.5 gap-1.5 text-xs rounded-lg font-medium shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Issue License</span>
        </Button>
      </DataFilterBar>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Left: Licenses List */}
        <div className="lg:col-span-5 space-y-2">
          {loadingLicenses ? (
            <ListSkeleton rows={4} />
          ) : licensesError ? (
            <Card className="bg-card border-border text-center p-6">
              <p className="text-xs text-destructive">
                {extractErrorMessage(licensesErrorDetails, 'Failed to load licenses.')}
              </p>
            </Card>
          ) : filteredLicenses.length === 0 ? (
            <Card className="bg-card border-border text-center p-6 space-y-2 rounded-xl">
              <p className="text-xs text-muted-foreground">No licenses found.</p>
              <Button
                onClick={() => openSheet('issue-license', { productId: currentProductId || undefined })}
                size="sm"
                className="text-xs h-7 rounded-lg"
              >
                Issue License
              </Button>
            </Card>
          ) : (
            filteredLicenses.map((lic) => {
              const isSelected = activeLicense?.id === lic.id;
              const org = organizations.find((o) => o.id === lic.organization_id);
              return (
                <div
                  key={lic.id}
                  onClick={() => setSelectedLicense(lic)}
                  className={`p-3 rounded-xl border cursor-pointer ${
                    isSelected
                      ? 'bg-card border-primary/50 text-foreground font-medium'
                      : 'bg-card/60 border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3 w-3 text-muted-foreground" />
                      <span className="font-semibold text-xs text-foreground truncate">
                        {org ? org.name : `Org ${lic.organization_id.slice(0, 8)}`}
                      </span>
                    </div>
                    <Badge
                      variant={lic.status === 'active' ? 'outline' : 'secondary'}
                      className={`text-[10px] px-1.5 py-0 border font-mono uppercase ${
                        lic.status === 'active'
                          ? 'border-emerald-500/30 text-emerald-500'
                          : 'border-border text-muted-foreground'
                      }`}
                    >
                      {lic.status}
                    </Badge>
                  </div>

                  <div className="text-[11px] text-muted-foreground font-mono mt-1 flex items-center justify-between">
                    <span>Seats: {lic.max_activations || 'Unlimited'}</span>
                    <span>{lic.id.slice(0, 10)}...</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Selected License Details */}
        <div className="lg:col-span-7">
          {activeLicense ? (
            <Card className="bg-card border-border rounded-xl">
              <CardHeader className="border-b border-border p-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-foreground font-mono truncate max-w-50">
                      {activeLicense.id}
                    </span>
                    <button
                      onClick={() => copyToClipboard(activeLicense.id, 'license ID')}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <Badge
                      variant="outline"
                      className={`text-[10px] border font-mono uppercase ${
                        activeLicense.status === 'active'
                          ? 'border-emerald-500/30 text-emerald-500'
                          : 'border-border text-muted-foreground'
                      }`}
                    >
                      {activeLicense.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      onClick={handleRenew}
                      disabled={renewMutation.isPending || activeLicense.status === 'revoked'}
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <RefreshCw className={`h-3 w-3 ${renewMutation.isPending ? 'animate-spin' : ''}`} />
                      <span>Renew</span>
                    </Button>
                    <Button
                      onClick={handleSuspend}
                      disabled={
                        suspendMutation.isPending ||
                        activeLicense.status === 'suspended' ||
                        activeLicense.status === 'revoked'
                      }
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <PauseCircle className="h-3 w-3" />
                      <span>Suspend</span>
                    </Button>
                    <Button
                      onClick={() => setIsRevoking(true)}
                      variant="ghost"
                      size="sm"
                      className="h-7.5 gap-1 text-xs text-destructive hover:bg-destructive/10 rounded-lg"
                    >
                      <Ban className="h-3 w-3" />
                      <span>Revoke</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {isRevoking && (
                  <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 space-y-2">
                    <div className="text-xs font-semibold text-destructive">Revocation Reason</div>
                    <Input
                      placeholder="Reason..."
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      className="bg-card border-border text-xs rounded-lg h-8"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        onClick={() => setIsRevoking(false)}
                        variant="ghost"
                        size="sm"
                        className="text-xs text-muted-foreground rounded-lg h-7"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleRevoke}
                        disabled={!revokeReason || revokeMutation.isPending}
                        variant="destructive"
                        size="sm"
                        className="text-xs rounded-lg h-7"
                      >
                        Confirm Revoke
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Seats</span>
                    <span className="font-bold text-foreground">{activeLicense.max_activations || 'Unlimited'}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Offline</span>
                    <span className="font-bold text-foreground">{activeLicense.offline_allowed ? 'YES' : 'NO'}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Grace</span>
                    <span className="font-bold text-foreground">{activeLicense.offline_grace_period_days || 0}d</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Valid From</span>
                    <span className="text-foreground">{new Date(activeLicense.valid_from).toLocaleDateString()}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Expires</span>
                    <span className="text-foreground">
                      {activeLicense.valid_until ? new Date(activeLicense.valid_until).toLocaleDateString() : 'Lifetime'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">State</span>
                    <span className="text-foreground uppercase">{activeLicense.renewal_state}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border p-8 text-center text-muted-foreground text-xs font-mono rounded-xl">
              Select a license to view details
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};
