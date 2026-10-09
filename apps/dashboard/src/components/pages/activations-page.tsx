import React, { useState } from 'react';
import {
  Ban,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useOrganizationsQuery,
  useLicensesByOrgQuery,
  useLicenseDetailsQuery,
  usePlansQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { useSearchFilter, useStatusFilter } from '@/lib/filters';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { TableSkeleton } from '@/components/loading/data-skeletons';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@mulverse/ui/components/table';
import { listActivationsByLicense, publicDeactivate, type Activation } from '@mulverse/sdk';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { extractErrorMessage } from '@/lib/api';

export const ActivationsPage: React.FC = () => {
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedOrgId } = usePlatformStore();
  const currentOrgId = organizations.some((organization) => organization.id === selectedOrgId)
    ? selectedOrgId
    : organizations[0]?.id || null;

  const [search, setSearch] = useSearchFilter('q', '');
  const [statusFilter, setStatusFilter] = useStatusFilter('status', 'all');

  const { data: licenses = [], isError: licensesError } = useLicensesByOrgQuery(currentOrgId);
  const { data: plans = [] } = usePlansQuery(licenses[0]?.product_id);
  const [selectedLicenseId, setSelectedLicenseId] = useState<string>('');

  const activeLicenseId = licenses.some((license) => license.id === selectedLicenseId)
    ? selectedLicenseId
    : licenses[0]?.id || '';

  const qc = useQueryClient();

  const {
    data: activations = [],
    isLoading: loadingActivations,
    isError: activationsError,
    error: activationsErrorDetails,
    refetch,
  } = useQuery({
    queryKey: ['activations', activeLicenseId],
    queryFn: async () => {
      if (!activeLicenseId) return [];
      const resp = await listActivationsByLicense({ path: { id: activeLicenseId } });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to load device seats'));
      return resp.data ?? [];
    },
    enabled: !!activeLicenseId,
  });

  const deactivateMutation = useMutation({
    mutationFn: async (act: Activation) => {
      const resp = await publicDeactivate({
        body: {
          installation_id: act.installation_id,
          license_id: act.license_id,
        },
      });
      if (resp.error) throw new Error(extractErrorMessage(resp.error, 'Failed to release device seat'));
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['activations', activeLicenseId] });
      qc.invalidateQueries({ queryKey: ['audit'] });
    },
  });

  const filteredActivations = activations.filter((act) => {
    if (statusFilter !== 'all' && act.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (act.machine_label && act.machine_label.toLowerCase().includes(q)) ||
      act.installation_id.toLowerCase().includes(q) ||
      (act.platform && act.platform.toLowerCase().includes(q))
    );
  });

  const handleDeactivate = async (act: Activation) => {
    if (!confirm(`Release seat for machine "${act.machine_label || act.installation_id}"?`)) return;
    toast.promise(deactivateMutation.mutateAsync(act), {
      loading: 'Releasing seat...',
      success: 'Seat released',
      error: 'Failed to release seat',
    });
  };

  const selectedLicense = licenses.find((l) => l.id === activeLicenseId) || licenses[0];
  const { data: licenseDetails } = useLicenseDetailsQuery(activeLicenseId);
  const deviceLimit = licenseDetails?.limits.find((limit) => limit.limit_key === 'devices.max')?.max_value;

  return (
    <div className="space-y-4">
      {/* License selector & refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DataFilterBar
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Filter device seats..."
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          statusOptions={[
            { label: 'All Statuses', value: 'all' },
            { label: 'Active', value: 'active' },
            { label: 'Deactivated', value: 'deactivated' },
          ]}
          totalCount={activations.length}
          filteredCount={filteredActivations.length}
          resourceName="seats"
        />

        <div className="flex items-center gap-2">
          {licenses.length > 0 && (
            <Select
              value={activeLicenseId}
              onValueChange={(val) => setSelectedLicenseId(val)}
            >
              <SelectTrigger className="h-8.5 text-xs bg-card/80 border-border font-medium text-foreground gap-1.5 rounded-lg max-w-55">
                <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Select License">
                  {selectedLicense ? `Lic: ${selectedLicense.id.slice(0, 8)}... (${deviceLimit ?? 'Unlimited'} devices)` : 'Select License'}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {licenses.map((lic) => (
                  <SelectItem key={lic.id} value={lic.id} className="text-xs">
                    License {lic.id.slice(0, 8)}... <span className="text-muted-foreground">({plans.find((plan) => plan.id === lic.plan_id)?.name || (lic.plan_id ? 'Plan' : 'Custom')})</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetch();
              toast.info('Refreshed');
            }}
            className="h-8.5 gap-1.5 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {/* Activations List Table */}
      <Card className="bg-card border-border overflow-hidden rounded-xl">
        <CardContent className="p-0">
          {licensesError || activationsError ? (
            <div className="p-8 text-center text-xs text-destructive">
              {extractErrorMessage(activationsErrorDetails, 'Failed to load organization licenses or device seats.')}
            </div>
          ) : loadingActivations ? (
            <TableSkeleton columns={5} rows={5} />
          ) : filteredActivations.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">
              No active seats
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Machine / Node</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Platform</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Status</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Activated</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border">
                {filteredActivations.map((act) => (
                  <TableRow key={act.id} className="hover:bg-muted/30 border-border">
                    <TableCell className="px-4 py-2.5">
                      <div className="font-semibold text-xs text-foreground font-sans">{act.machine_label || 'Workstation Node'}</div>
                      <div className="text-[10px] text-muted-foreground font-mono truncate max-w-45">
                        {act.installation_id}
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-muted-foreground text-xs">
                      {act.platform}
                    </TableCell>
                    <TableCell className="px-4 py-2.5">
                      <Badge
                        variant={act.status === 'active' ? 'outline' : 'secondary'}
                        className={`text-[10px] px-1.5 py-0 border font-mono uppercase ${
                          act.status === 'active'
                            ? 'border-emerald-500/30 text-emerald-500'
                            : 'border-border text-muted-foreground'
                        }`}
                      >
                        {act.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-muted-foreground text-xs font-sans">
                      {new Date(act.activated_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-sans">
                      {act.status === 'active' && (
                        <Button
                          onClick={() => handleDeactivate(act)}
                          disabled={deactivateMutation.isPending}
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-destructive hover:bg-destructive/10 text-xs rounded-lg"
                        >
                          <Ban className="h-3 w-3 mr-1" />
                          <span>Deactivate</span>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
