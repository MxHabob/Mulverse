import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Plus,
  Ban,
  PauseCircle,
  RotateCcw,
  Clock,
  Laptop,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';
import {
  listLicensesByOrg,
  createLicense,
  getLicenseDetails,
  revokeLicense,
  suspendLicense,
  renewLicense,
  type License,
  type LicenseDetails,
} from '@mulverse/sdk';
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mulverse/ui/components/dialog';

export const LicensesPage: React.FC = () => {
  const { organizations, products, selectedOrgId } = usePlatform();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [selectedLicenseDetails, setSelectedLicenseDetails] = useState<LicenseDetails | null>(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // Creation form state
  const [targetOrgId, setTargetOrgId] = useState<string>('');
  const [targetProductId, setTargetProductId] = useState<string>('');
  const [maxSeats, setMaxSeats] = useState<number>(5);
  const [offlineGraceDays, setOfflineGraceDays] = useState<number>(30);
  const [validDays, setValidDays] = useState<number>(365);

  // Load licenses for current org
  const loadLicenses = useCallback(async () => {
    if (!selectedOrgId) return;
    try {
      const resp = await listLicensesByOrg({ path: { id: selectedOrgId } });
      if (resp.data) {
        setLicenses(resp.data);
      }
    } catch (err) {
      console.error('Failed to load licenses:', err);
    }
  }, [selectedOrgId]);

  useEffect(() => {
    loadLicenses();
  }, [loadLicenses]);

  useEffect(() => {
    if (organizations.length > 0 && !targetOrgId) {
      setTargetOrgId(selectedOrgId || organizations[0].id);
    }
    if (products.length > 0 && !targetProductId) {
      setTargetProductId(products[0].id);
    }
  }, [organizations, products, selectedOrgId, targetOrgId, targetProductId]);

  const handleCreateLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetOrgId || !targetProductId) return;
    try {
      const resp = await createLicense({
        body: {
          organization_id: targetOrgId,
          product_id: targetProductId,
          max_seats: Number(maxSeats),
          max_offline_days: Number(offlineGraceDays),
          valid_for_days: Number(validDays),
        },
      });
      if (resp.data) {
        setIsCreateModalOpen(false);
        loadLicenses();
      }
    } catch (err) {
      alert('Failed to issue license: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleViewDetails = async (id: string) => {
    try {
      const resp = await getLicenseDetails({ path: { id } });
      if (resp.data) {
        setSelectedLicenseDetails(resp.data);
        setIsDetailsModalOpen(true);
      }
    } catch (err) {
      alert('Failed to load details: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleRevoke = async (id: string) => {
    const reason = prompt('Enter revocation reason:');
    if (!reason) return;
    try {
      await revokeLicense({
        path: { id },
        body: { reason },
      });
      loadLicenses();
      setIsDetailsModalOpen(false);
    } catch (err) {
      alert('Failed to revoke license: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleSuspend = async (id: string) => {
    if (!confirm('Are you sure you want to suspend this commercial license?')) return;
    try {
      await suspendLicense({ path: { id } });
      loadLicenses();
      setIsDetailsModalOpen(false);
    } catch (err) {
      alert('Failed to suspend license: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleRenew = async (id: string) => {
    const daysStr = prompt('Enter number of days to renew for:', '365');
    if (!daysStr) return;
    const days = parseInt(daysStr, 10);
    try {
      await renewLicense({
        path: { id },
        body: { extend_days: days },
      });
      loadLicenses();
      setIsDetailsModalOpen(false);
    } catch (err) {
      alert('Failed to renew license: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            Commercial Licenses & Grants
          </h1>
          <p className="text-xs text-slate-400">
            Issue, manage, renew, and inspect cryptographic license grants for organizations.
          </p>
        </div>
        <Button
          onClick={() => setIsCreateModalOpen(true)}
          className="h-9 gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-xs shadow-md shadow-emerald-500/20"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Issue License</span>
        </Button>
      </div>

      {/* Licenses Table / Grid */}
      <Card className="bg-slate-900/40 border-slate-800/80">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">Issued Licenses</CardTitle>
            <span className="text-xs text-slate-400">{licenses.length} Total</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {licenses.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              No licenses found for the selected organization. Click "Issue License" to grant access.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {licenses.map((lic) => {
                const isExpired = lic.expires_at && new Date(lic.expires_at) < new Date();
                const statusBadgeVariant =
                  lic.status === 'active' && !isExpired
                    ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                    : lic.status === 'suspended'
                    ? 'border-amber-500/40 text-amber-400 bg-amber-500/10'
                    : 'border-red-500/40 text-red-400 bg-red-500/10';

                return (
                  <div
                    key={lic.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-200">
                          {lic.license_key}
                        </span>
                        <Badge variant="outline" className={`text-[10px] uppercase font-mono ${statusBadgeVariant}`}>
                          {lic.status}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Max Seats: <strong className="text-slate-200">{lic.max_seats}</strong></span>
                        <span>Offline Grace: <strong className="text-slate-200">{lic.max_offline_days} days</strong></span>
                        <span>
                          Expires:{' '}
                          <strong className={isExpired ? 'text-red-400' : 'text-slate-200'}>
                            {lic.expires_at ? new Date(lic.expires_at).toLocaleDateString() : 'Perpetual'}
                          </strong>
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewDetails(lic.id)}
                        className="h-8 text-xs border-slate-700 bg-slate-800/60 hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Details
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleRenew(lic.id)}
                        className="h-8 text-xs border-slate-700 hover:border-emerald-500/40 text-emerald-400"
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        Renew
                      </Button>
                      {lic.status === 'active' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSuspend(lic.id)}
                          className="h-8 text-xs border-slate-700 hover:border-amber-500/40 text-amber-400"
                        >
                          <PauseCircle className="h-3 w-3 mr-1" />
                          Suspend
                        </Button>
                      )}
                      {lic.status !== 'revoked' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRevoke(lic.id)}
                          className="h-8 text-xs border-slate-700 hover:border-red-500/40 text-red-400"
                        >
                          <Ban className="h-3 w-3 mr-1" />
                          Revoke
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal: Issue License */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Issue Commercial License</DialogTitle>
            <DialogDescription className="text-xs text-slate-400">
              Grant cryptographically signed capability entitlements to an organization.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateLicense} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-300">Target Organization</label>
              <select
                value={targetOrgId}
                onChange={(e) => setTargetOrgId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                required
              >
                {organizations.map((org) => (
                  <option key={org.id} value={org.id}>
                    {org.name} ({org.slug})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-300">Product</label>
              <select
                value={targetProductId}
                onChange={(e) => setTargetProductId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 outline-none"
                required
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.slug})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-300">Max Seats</label>
                <Input
                  type="number"
                  min="1"
                  value={maxSeats}
                  onChange={(e) => setMaxSeats(parseInt(e.target.value) || 1)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Offline Days</label>
                <Input
                  type="number"
                  min="0"
                  value={offlineGraceDays}
                  onChange={(e) => setOfflineGraceDays(parseInt(e.target.value) || 0)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                  required
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-300">Validity (Days)</label>
                <Input
                  type="number"
                  min="1"
                  value={validDays}
                  onChange={(e) => setValidDays(parseInt(e.target.value) || 365)}
                  className="mt-1 bg-slate-900 border-slate-800 text-xs font-mono"
                  required
                />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="text-xs bg-emerald-600 hover:bg-emerald-500">
                Generate & Sign License
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal: License Details */}
      <Dialog open={isDetailsModalOpen} onOpenChange={setIsDetailsModalOpen}>
        <DialogContent className="bg-slate-950 border-slate-800 text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>License Details & Granted Capabilities</DialogTitle>
            <DialogDescription className="text-xs text-slate-400 font-mono">
              Key: {selectedLicenseDetails?.license.license_key}
            </DialogDescription>
          </DialogHeader>
          {selectedLicenseDetails && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-900/60 rounded-lg border border-slate-800">
                <div>
                  <span className="text-slate-400">Status:</span>{' '}
                  <span className="font-semibold text-emerald-400 uppercase">
                    {selectedLicenseDetails.license.status}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Max Seats:</span>{' '}
                  <span className="font-semibold text-white">
                    {selectedLicenseDetails.license.max_seats}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Offline Grace:</span>{' '}
                  <span className="font-semibold text-white">
                    {selectedLicenseDetails.license.max_offline_days} days
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Renewal State:</span>{' '}
                  <span className="font-semibold text-cyan-300">
                    {selectedLicenseDetails.license.renewal_state}
                  </span>
                </div>
              </div>

              {/* Entitlement capabilities */}
              <div>
                <h4 className="font-semibold text-slate-300 mb-2">Granted Feature Capabilities</h4>
                {selectedLicenseDetails.entitlements.length === 0 ? (
                  <p className="text-slate-400 italic">All baseline product features enabled.</p>
                ) : (
                  <div className="space-y-1.5">
                    {selectedLicenseDetails.entitlements.map((e) => (
                      <div
                        key={e.id}
                        className="p-2 rounded bg-slate-900/40 border border-slate-800 flex items-center justify-between"
                      >
                        <span className="font-mono text-cyan-300">{e.entitlement_key}</span>
                        <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30">
                          {e.is_enabled ? 'ENABLED' : 'DISABLED'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter className="mt-4">
            <Button onClick={() => setIsDetailsModalOpen(false)} className="text-xs">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
