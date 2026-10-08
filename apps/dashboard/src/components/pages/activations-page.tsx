import React, { useState } from 'react';
import {
  Laptop,
  CheckCircle2,
  XCircle,
  Clock,
  Ban,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import {
  useOrganizationsQuery,
  useLicensesByOrgQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { listActivationsByLicense, publicDeactivate, type Activation } from '@mulverse/sdk';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

export const ActivationsPage: React.FC = () => {
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedOrgId, setSelectedOrgId } = usePlatformStore();
  const currentOrgId = selectedOrgId || organizations[0]?.id || null;

  const { data: licenses = [] } = useLicensesByOrgQuery(currentOrgId);
  const [selectedLicenseId, setSelectedLicenseId] = useState<string>('');

  const activeLicenseId = selectedLicenseId || licenses[0]?.id || '';

  const qc = useQueryClient();

  const { data: activations = [], isLoading: loadingActivations, refetch } = useQuery({
    queryKey: ['activations', activeLicenseId],
    queryFn: async () => {
      if (!activeLicenseId) return [];
      const resp = await listActivationsByLicense({ path: { id: activeLicenseId } });
      return resp.data ?? [];
    },
    enabled: !!activeLicenseId,
  });

  const deactivateMutation = useMutation({
    mutationFn: async (act: Activation) => {
      await publicDeactivate({
        body: {
          installation_id: act.installation_id,
          license_id: act.license_id,
        },
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['activations', activeLicenseId] });
      qc.invalidateQueries({ queryKey: ['audit'] });
    },
  });

  const handleDeactivate = async (act: Activation) => {
    if (!confirm(`Are you sure you want to release seat "${act.machine_label || act.installation_id}"?`)) return;
    await deactivateMutation.mutateAsync(act);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Laptop className="h-5 w-5 text-primary" />
            <span>Device Seat Activations</span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Real-time active hardware seats, machine fingerprints, and client runtime heartbeats.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {organizations.length > 0 && (
            <select
              value={currentOrgId || ''}
              onChange={(e) => setSelectedOrgId(e.target.value)}
              className="h-9 rounded-md bg-muted/60 border border-border px-3 text-xs text-foreground outline-none"
            >
              {organizations.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.name}
                </option>
              ))}
            </select>
          )}

          {licenses.length > 0 && (
            <select
              value={activeLicenseId}
              onChange={(e) => setSelectedLicenseId(e.target.value)}
              className="h-9 rounded-md bg-muted/60 border border-border px-3 text-xs text-foreground outline-none"
            >
              {licenses.map((lic) => (
                <option key={lic.id} value={lic.id}>
                  License {lic.id.slice(0, 10)}... ({lic.max_activations || 'Unlimited'} seats)
                </option>
              ))}
            </select>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-9 gap-1 text-xs border-border bg-muted/60 hover:bg-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Activations List */}
      <Card className="bg-card border-border overflow-hidden">
        <CardContent className="p-0">
          {loadingActivations ? (
            <div className="p-12 text-center text-xs text-muted-foreground">Loading device seats...</div>
          ) : activations.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground">
              No active device activations recorded for this license.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">Machine / Installation</th>
                    <th className="p-4">Platform & Version</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Activated Date</th>
                    <th className="p-4">Last Seen</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground font-mono">
                  {activations.map((act) => (
                    <tr key={act.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Cpu className="h-4 w-4 text-primary shrink-0" />
                          <div>
                            <div className="font-bold text-foreground font-sans">{act.machine_label || 'Workstation Node'}</div>
                            <div className="text-[10px] text-muted-foreground truncate max-w-[180px]">
                              ID: {act.installation_id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-muted-foreground">
                        <div>{act.platform}</div>
                        <div className="text-[10px] text-muted-foreground font-sans">v{act.app_version || '1.0.0'}</div>
                      </td>
                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className={`text-[10px] font-sans ${
                            act.status === 'active'
                              ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                              : 'border-rose-500/40 text-rose-400 bg-rose-500/10'
                          }`}
                        >
                          {act.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-4 text-muted-foreground text-[11px] font-sans">
                        {new Date(act.activated_at).toLocaleDateString()}
                      </td>
                      <td className="p-4 text-muted-foreground text-[11px] font-sans">
                        {act.last_seen_at ? new Date(act.last_seen_at).toLocaleTimeString() : 'Recent'}
                      </td>
                      <td className="p-4 text-right">
                        {act.status === 'active' && (
                          <Button
                            onClick={() => handleDeactivate(act)}
                            disabled={deactivateMutation.isPending}
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-rose-400 hover:text-rose-300 hover:bg-destructive/10 text-xs"
                          >
                            <Ban className="h-3 w-3 mr-1" />
                            <span>Deactivate</span>
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
