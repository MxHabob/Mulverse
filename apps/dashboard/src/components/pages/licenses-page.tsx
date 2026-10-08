import React, { useState } from 'react';
import {
  ShieldCheck,
  Plus,
  RefreshCw,
  Ban,
  PauseCircle,
  Clock,
  Laptop,
  Layers,
  KeyRound,
  Sparkles,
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
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span>Commercial License Management</span>
          </h1>
          <p className="text-xs text-slate-400">
            Issue cryptographically verifiable licenses, enforce hardware seat limits, and manage renewal lifecycles.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {products.length > 0 && (
            <select
              value={currentProductId || ''}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="h-9 rounded-md bg-slate-900 border border-slate-800 px-3 text-xs text-slate-200 outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <Button
            onClick={() => setIsIssueSheetOpen(true)}
            className="h-9 gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs shadow-lg shadow-emerald-500/20 shrink-0"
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
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Issued Licenses ({licenses.length})
            </span>
          </div>

          {loadingLicenses ? (
            <div className="p-8 text-center text-xs text-slate-500">Loading licenses...</div>
          ) : licenses.length === 0 ? (
            <Card className="bg-slate-900/30 border-slate-800 text-center p-6 space-y-3">
              <ShieldCheck className="h-8 w-8 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">No licenses issued for this product.</p>
              <Button
                onClick={() => setIsIssueSheetOpen(true)}
                size="sm"
                className="bg-emerald-600 text-xs h-8"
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
                    className={`p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-600/10 border-emerald-500/40 shadow-sm shadow-emerald-500/10 ring-1 ring-emerald-500/20'
                        : 'bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-semibold text-sm text-slate-100">
                        {org ? org.name : `Org ${lic.organization_id.slice(0, 8)}...`}
                      </span>
                      <Badge
                        variant="outline"
                        className={`text-[10px] ${
                          lic.status === 'active'
                            ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                            : 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                        }`}
                      >
                        {lic.status.toUpperCase()}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400 font-mono mt-2">
                      <div className="flex items-center gap-1">
                        <Laptop className="h-3 w-3 text-slate-500" />
                        <span>Seats: {lic.max_activations || 'Unlimited'}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-500" />
                        <span>Grace: {lic.offline_grace_period_days || 0}d</span>
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-500 font-mono mt-2 truncate">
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
            <Card className="bg-slate-900/40 border-slate-800 space-y-4">
              <CardHeader className="border-b border-slate-800/80 pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold text-white">License Details</CardTitle>
                      <Badge
                        variant="outline"
                        className={`text-xs ${
                          activeLicense.status === 'active'
                            ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                            : 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                        }`}
                      >
                        {activeLicense.status.toUpperCase()}
                      </Badge>
                    </div>
                    <CardDescription className="text-xs text-slate-400 mt-1 font-mono">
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
                      className="h-8 gap-1 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800"
                    >
                      <RefreshCw className={`h-3 w-3 ${renewMutation.isPending ? 'animate-spin' : 'text-emerald-400'}`} />
                      <span>Renew 1Y</span>
                    </Button>
                    <Button
                      onClick={handleSuspend}
                      disabled={suspendMutation.isPending}
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1 text-xs border-slate-700 bg-slate-900 hover:bg-slate-800"
                    >
                      <PauseCircle className="h-3 w-3 text-amber-400" />
                      <span>Suspend</span>
                    </Button>
                    <Button
                      onClick={() => setIsRevoking(true)}
                      variant="destructive"
                      size="sm"
                      className="h-8 gap-1 text-xs bg-rose-600/20 text-rose-300 border border-rose-500/30 hover:bg-rose-600 hover:text-white"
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
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-3">
                    <div className="text-xs font-semibold text-rose-300">Confirm License Revocation</div>
                    <Input
                      placeholder="Reason for revocation (e.g. Terms breach)..."
                      value={revokeReason}
                      onChange={(e) => setRevokeReason(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-slate-200"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        onClick={() => setIsRevoking(false)}
                        variant="ghost"
                        size="sm"
                        className="text-xs text-slate-400"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleRevoke}
                        disabled={!revokeReason || revokeMutation.isPending}
                        size="sm"
                        className="bg-rose-600 hover:bg-rose-500 text-xs text-white"
                      >
                        {revokeMutation.isPending ? 'Revoking...' : 'Confirm Revoke'}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Parameters Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 text-[11px] block">Max Activation Seats</span>
                    <span className="font-bold text-sm text-slate-200">
                      {activeLicense.max_activations || 'Unlimited'}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 text-[11px] block">Offline Allowed</span>
                    <span className="font-bold text-sm text-slate-200 font-mono">
                      {activeLicense.offline_allowed ? 'TRUE' : 'FALSE'}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 text-[11px] block">Offline Grace Window</span>
                    <span className="font-bold text-sm text-slate-200">
                      {activeLicense.offline_grace_period_days || 0} Days
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 text-[11px] block">Valid From</span>
                    <span className="font-mono text-xs text-slate-300">
                      {new Date(activeLicense.valid_from).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 text-[11px] block">Expiration</span>
                    <span className="font-mono text-xs text-slate-300">
                      {activeLicense.valid_until
                        ? new Date(activeLicense.valid_until).toLocaleDateString()
                        : 'Lifetime (No Expiry)'}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <span className="text-slate-500 text-[11px] block">Renewal State</span>
                    <span className="font-mono text-xs text-slate-300">
                      {activeLicense.renewal_state}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-slate-900/20 border-slate-800 p-12 text-center text-slate-500 text-xs">
              Select a license to view cryptographic details and manage lifecycle.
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
