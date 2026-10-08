import React, { useState, useEffect, useCallback } from 'react';
import {
  Laptop,
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  Shield,
  Monitor,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import {
  listLicensesByOrg,
  listActivationsByLicense,
  publicDeactivate,
  type License,
  type Activation,
} from '@mulverse/sdk';
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';

export const ActivationsPage: React.FC = () => {
  const { selectedOrgId } = usePlatform();
  const [licenses, setLicenses] = useState<License[]>([]);
  const [selectedLicenseId, setSelectedLicenseId] = useState<string>('');
  const [activations, setActivations] = useState<Activation[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load licenses
  useEffect(() => {
    if (!selectedOrgId) return;
    listLicensesByOrg({ path: { id: selectedOrgId } }).then((resp) => {
      if (resp.data && resp.data.length > 0) {
        setLicenses(resp.data);
        if (!selectedLicenseId) {
          setSelectedLicenseId(resp.data[0].id);
        }
      } else {
        setLicenses([]);
        setSelectedLicenseId('');
        setActivations([]);
      }
    });
  }, [selectedOrgId, selectedLicenseId]);

  // Load activations for selected license
  const loadActivations = useCallback(async () => {
    if (!selectedLicenseId) return;
    setIsLoading(true);
    try {
      const resp = await listActivationsByLicense({ path: { id: selectedLicenseId } });
      if (resp.data) {
        setActivations(resp.data);
      }
    } catch (e) {
      console.error('Failed to load activations:', e);
    } finally {
      setIsLoading(false);
    }
  }, [selectedLicenseId]);

  useEffect(() => {
    loadActivations();
  }, [loadActivations]);

  const handleDeactivate = async (act: Activation) => {
    if (!confirm(`Are you sure you want to release seat for machine "${act.machine_name || act.machine_id}"?`)) return;
    try {
      await publicDeactivate({
        body: {
          license_key: licenses.find((l) => l.id === selectedLicenseId)?.license_key || '',
          machine_id: act.machine_id,
        },
      });
      loadActivations();
    } catch (err) {
      alert('Failed to deactivate seat: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
            <Laptop className="h-5 w-5 text-cyan-400" />
            Device Seat Activations
          </h1>
          <p className="text-xs text-slate-400">
            Real-time active hardware seats, machine fingerprints, and client application heartbeats.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {licenses.length > 0 && (
            <select
              value={selectedLicenseId}
              onChange={(e) => setSelectedLicenseId(e.target.value)}
              className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 outline-none cursor-pointer"
            >
              {licenses.map((lic) => (
                <option key={lic.id} value={lic.id}>
                  {lic.license_key} (Seats: {lic.max_seats})
                </option>
              ))}
            </select>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={loadActivations}
            disabled={isLoading}
            className="h-8 text-xs border-slate-800 bg-slate-900/60"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${isLoading ? 'animate-spin text-cyan-400' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Activations list */}
      <Card className="bg-slate-900/40 border-slate-800/80">
        <CardHeader className="border-b border-slate-800/80 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">Active Machine Seats</CardTitle>
            <span className="text-xs text-slate-400">{activations.length} Registered Devices</span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {activations.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-400">
              No active seats registered for this license yet. Run the client application to activate a seat.
            </div>
          ) : (
            <div className="divide-y divide-slate-800/60">
              {activations.map((act) => {
                const isActive = act.status === 'active';
                return (
                  <div
                    key={act.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Monitor className="h-4 w-4 text-cyan-400" />
                        <span className="font-semibold text-sm text-white">
                          {act.machine_name || 'Generic Device'}
                        </span>
                        <Badge
                          variant="outline"
                          className={`text-[10px] uppercase font-mono ${
                            isActive
                              ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                              : 'border-slate-700 text-slate-400'
                          }`}
                        >
                          {act.status}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono flex flex-wrap gap-x-4 gap-y-1">
                        <span>Hardware ID: <strong className="text-slate-300">{act.machine_id}</strong></span>
                        <span>OS: <strong className="text-slate-300">{act.platform || 'Unknown'}</strong></span>
                        <span>App Version: <strong className="text-slate-300">{act.app_version || '1.0.0'}</strong></span>
                        <span>Last Heartbeat: <strong className="text-slate-300">{new Date(act.last_verified_at).toLocaleString()}</strong></span>
                      </div>
                    </div>

                    {/* Actions */}
                    {isActive && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeactivate(act)}
                        className="h-8 text-xs border-slate-700 hover:border-red-500/40 text-red-400 shrink-0"
                      >
                        <Ban className="h-3 w-3 mr-1" />
                        Release Seat
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
