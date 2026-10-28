import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  RefreshCw,
  Ban,
  PauseCircle,
  Copy,
  Laptop,
  Building2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useApplicationsQuery,
  useLicensesByApplicationQuery,
  useRenewLicenseMutation,
  useRevokeLicenseMutation,
  useSuspendLicenseMutation,
  useCustomersQuery,
  useLicenseDetailsQuery,
  useUpdateLicenseMutation,
  usePlansQuery,
  useLimitsQuery,
  useEntitlementsQuery,
  useKeysByApplicationQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { useSearchFilter, useStatusFilter, useApplicationFilter } from '@/lib/filters';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { ListSkeleton } from '@/components/loading/data-skeletons';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Input } from '@mulverse/ui/components/input';
import { extractErrorMessage } from '@/lib/api';
import type { License, LicenseEntitlement, LicenseLimit } from '@mulverse/sdk';
import { listActivationsByLicense, publicDeactivate, type Activation } from '@mulverse/sdk';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mulverse/ui/components/table';

const LicenseActivationsPanel: React.FC<{ licenseId: string }> = ({ licenseId }) => {
  const queryClient = useQueryClient();
  const {
    data: activations = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['activations', licenseId],
    queryFn: async () => {
      const response = await listActivationsByLicense({ path: { id: licenseId } });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to load license activations'));
      }
      return response.data ?? [];
    },
  });
  const deactivateMutation = useMutation({
    mutationFn: async (activation: Activation) => {
      const response = await publicDeactivate({
        body: { license_id: activation.license_id, installation_id: activation.installation_id },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to release device seat'));
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activations', licenseId] });
      queryClient.invalidateQueries({ queryKey: ['audit'] });
      toast.success('Device seat released');
    },
    onError: (error: unknown) => toast.error('Failed to release device seat', {
      description: extractErrorMessage(error),
    }),
  });

  return (
    <Card className="bg-card border-border overflow-hidden rounded-xl">
      <CardHeader className="border-b border-border p-4">
        <div className="flex items-center gap-2">
          <Laptop className="h-4 w-4 text-muted-foreground" />
          <div>
            <h2 className="text-sm font-semibold">Device activations</h2>
            <p className="text-xs text-muted-foreground">
              Seats consumed by installations on this license.
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-5 text-xs text-muted-foreground">Loading activations...</div>
        ) : isError ? (
          <div role="alert" className="p-5 text-xs text-destructive">
            {extractErrorMessage(error, 'Failed to load license activations.')}
          </div>
        ) : activations.length === 0 ? (
          <div className="p-5 text-xs text-muted-foreground">No device activations for this license.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Installation</TableHead>
                <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Platform</TableHead>
                <TableHead className="px-4 text-[10px] uppercase text-muted-foreground">Status</TableHead>
                <TableHead className="px-4 text-right text-[10px] uppercase text-muted-foreground">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activations.map((activation) => (
                <TableRow key={activation.id} className="border-border">
                  <TableCell className="px-4 py-2.5 text-xs">
                    <div className="font-medium">{activation.machine_label || 'Unnamed device'}</div>
                    <div className="max-w-64 truncate font-mono text-[10px] text-muted-foreground">
                      {activation.installation_id}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-2.5 text-xs text-muted-foreground">
                    {activation.platform}
                  </TableCell>
                  <TableCell className="px-4 py-2.5">
                    <Badge variant="outline" className="text-[10px] uppercase">{activation.status}</Badge>
                  </TableCell>
                  <TableCell className="px-4 py-2.5 text-right">
                    {activation.status === 'active' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deactivateMutation.isPending}
                        onClick={() => {
                          if (window.confirm(`Release seat for "${activation.machine_label || activation.installation_id}"?`)) {
                            deactivateMutation.mutate(activation);
                          }
                        }}
                        className="h-7 text-xs text-destructive"
                      >
                        <Ban className="mr-1 h-3 w-3" />
                        Release seat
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
  );
};

const toLocalDateTime = (value: string) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export const LicensesPage: React.FC = () => {
  const { applicationId: scopedApplicationId } = useParams<{ applicationId: string }>();
  const { data: applications = [] } = useApplicationsQuery();
  const { data: customers = [] } = useCustomersQuery();
  const { selectedApplicationId, selectedCustomerId, setSelectedApplicationId } = usePlatformStore();

  const [search, setSearch] = useSearchFilter('q', '');
  const [statusFilter, setStatusFilter] = useStatusFilter('status', 'all');
  const [applicationParam, setApplicationParam] = useApplicationFilter('applicationId', '');

  const currentApplicationId = scopedApplicationId || applicationParam || selectedApplicationId || applications[0]?.id || null;
  const currentCustomerId = customers.some((customer) => customer.id === selectedCustomerId)
    ? selectedCustomerId
    : null;
  const {
    data: licenses = [],
    isLoading: loadingLicenses,
    isError: licensesError,
    error: licensesErrorDetails,
  } = useLicensesByApplicationQuery(currentApplicationId, currentCustomerId);
  const { data: applicationKeys = [] } = useKeysByApplicationQuery(currentApplicationId);
  const { data: plans = [], isError: plansError } = usePlansQuery(currentApplicationId);
  const {
    data: limitDefinitions = [],
    isError: limitDefinitionsError,
  } = useLimitsQuery(currentApplicationId);
  const {
    data: entitlementDefinitions = [],
    isError: entitlementDefinitionsError,
  } = useEntitlementsQuery(currentApplicationId);
  const customerLicenses = licenses.filter(
    (license) => !currentCustomerId || license.customer_id === currentCustomerId,
  );

  // Selected License for details
  const [selectedLicense, setSelectedLicense] = useState<License | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editPlanId, setEditPlanId] = useState('');
  const [editEditionId, setEditEditionId] = useState('');
  const [editValidFrom, setEditValidFrom] = useState('');
  const [editValidUntil, setEditValidUntil] = useState('');
  const [editLimits, setEditLimits] = useState<
    Array<Pick<LicenseLimit, 'limit_definition_id' | 'max_value'>>
  >([]);
  const [editEntitlements, setEditEntitlements] = useState<
    Array<Pick<LicenseEntitlement, 'entitlement_definition_id' | 'granted'>>
  >([]);

  // Revoke state
  const [revokeReason, setRevokeReason] = useState('');
  const [isRevoking, setIsRevoking] = useState(false);

  // Mutations
  const renewMutation = useRenewLicenseMutation();
  const revokeMutation = useRevokeLicenseMutation();
  const suspendMutation = useSuspendLicenseMutation();

  const filteredLicenses = customerLicenses.filter((lic) => {
    if (statusFilter !== 'all' && lic.status.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }
    if (!search) return true;
    const q = search.toLowerCase();
    const org = customers.find((o) => o.id === lic.customer_id);
    return (
      lic.id.toLowerCase().includes(q) ||
      (org && org.name.toLowerCase().includes(q)) ||
      (org && org.slug.toLowerCase().includes(q))
    );
  });

  const activeLicense =
    (selectedLicense
      ? filteredLicenses.find((license) => license.id === selectedLicense.id)
      : null)
    || filteredLicenses[0]
    || null;
  const {
    data: licenseDetails,
    isLoading: loadingLicenseDetails,
    isError: licenseDetailsError,
  } = useLicenseDetailsQuery(activeLicense?.id);
  const updateMutation = useUpdateLicenseMutation();
  const activeLicenseDetails = licenseDetails?.license.id === activeLicense?.id
    ? licenseDetails
    : null;
  const activeDeviceLimit = activeLicenseDetails?.limits.find(
    (limit) => limit.limit_key === 'devices.max',
  )?.max_value ?? null;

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
    const reason = revokeReason.trim();
    if (!activeLicense?.id || !reason) return;
    try {
      await revokeMutation.mutateAsync({
        licenseId: activeLicense.id,
        reason,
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

  const startEditing = () => {
    if (!activeLicense || !activeLicenseDetails) return;
    setEditPlanId(activeLicense.plan_id || '');
    setEditEditionId(activeLicense.edition_id || '');
    setEditValidFrom(toLocalDateTime(activeLicense.valid_from));
    setEditValidUntil(activeLicense.valid_until ? toLocalDateTime(activeLicense.valid_until) : '');
    setEditLimits(activeLicenseDetails.limits);
    setEditEntitlements(activeLicenseDetails.entitlements);
    setIsEditing(true);
  };

  const handlePlanChange = (planId: string) => {
    setEditPlanId(planId);
    const plan = plans.find((item) => item.id === planId);
    setEditEditionId(plan?.edition_id || '');
    setEditLimits(plan?.limits.map((limit) => ({
      limit_definition_id: limit.limit_definition_id,
      max_value: limit.max_value,
    })) || []);
    setEditEntitlements(plan?.entitlements.map((entitlement) => ({
      entitlement_definition_id: entitlement.entitlement_definition_id,
      granted: entitlement.granted,
    })) || []);
  };

  const handleUpdate = async () => {
    if (!activeLicense || !editValidFrom) return;
    const validFrom = new Date(editValidFrom);
    const validUntil = editValidUntil ? new Date(editValidUntil) : null;
    if (
      Number.isNaN(validFrom.getTime()) ||
      (validUntil && (
        Number.isNaN(validUntil.getTime()) ||
        validUntil.getTime() <= validFrom.getTime()
      ))
    ) {
      toast.error('Enter valid license dates');
      return;
    }
    try {
      await updateMutation.mutateAsync({
        licenseId: activeLicense.id,
        body: {
          edition_id: editEditionId || null,
          plan_id: editPlanId || null,
          valid_from: validFrom.toISOString(),
          valid_until: validUntil?.toISOString() || null,
          max_version: activeLicense.max_version || null,
          min_version: activeLicense.min_version || null,
          offline_allowed: activeLicense.offline_allowed,
          offline_grace_period_days: activeLicense.offline_grace_period_days ?? null,
          verification_interval_hours: activeLicense.verification_interval_hours ?? null,
          entitlements: editEntitlements.map(({ entitlement_definition_id, granted }) => ({
            entitlement_definition_id,
            granted,
          })),
          limits: editLimits.map(({ limit_definition_id, max_value }) => ({
            limit_definition_id,
            max_value,
          })),
        },
      });
      toast.success('License terms updated');
      setIsEditing(false);
    } catch (err: unknown) {
      toast.error('Failed to update license', {
        description: extractErrorMessage(err, 'Failed to update license'),
      });
    }
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.info(`Copied ${label}`);
    } catch (error: unknown) {
      toast.error(`Failed to copy ${label}`, {
        description: extractErrorMessage(error, 'Clipboard access is unavailable.'),
      });
    }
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
        applicationFilter={scopedApplicationId ? undefined : currentApplicationId || ''}
        onApplicationChange={scopedApplicationId ? undefined : (id) => {
          setApplicationParam(id);
          setSelectedApplicationId(id || null);
        }}
        applicationOptions={scopedApplicationId ? [] : applications.map((p) => ({ label: p.name, value: p.id }))}
        totalCount={customerLicenses.length}
        filteredCount={filteredLicenses.length}
        resourceName="licenses"
      >
        <Button
          onClick={() => openSheet('issue-license', {
            applicationId: currentApplicationId || undefined,
            customerId: currentCustomerId || undefined,
          })}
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
                onClick={() => openSheet('issue-license', {
                  applicationId: currentApplicationId || undefined,
                  customerId: currentCustomerId || undefined,
                })}
                size="sm"
                className="text-xs h-7 rounded-lg"
              >
                Issue License
              </Button>
            </Card>
          ) : (
            filteredLicenses.map((lic) => {
              const isSelected = activeLicense?.id === lic.id;
              const org = customers.find((o) => o.id === lic.customer_id);
              return (
                <button
                  type="button"
                  key={lic.id}
                  onClick={() => {
                    setSelectedLicense(lic);
                    setIsEditing(false);
                  }}
                  className={`block w-full p-3 text-start rounded-xl border ${
                    isSelected
                      ? 'bg-card border-primary/50 text-foreground font-medium'
                      : 'bg-card/60 border-border hover:border-muted-foreground/30 text-muted-foreground hover:text-foreground'
                  }`}
                  aria-pressed={isSelected}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="h-3 w-3 text-muted-foreground" />
                      <span className="font-semibold text-xs text-foreground truncate">
                        {org ? org.name : `Org ${lic.customer_id.slice(0, 8)}`}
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
                    <span>
                      {lic.plan_id
                        ? plans.find((plan) => plan.id === lic.plan_id)?.name || 'Plan'
                        : 'Custom license'}
                    </span>
                    <span>{lic.id.slice(0, 10)}...</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                    <span>From {new Date(lic.valid_from).toLocaleDateString()}</span>
                    <span>
                      {lic.valid_until
                        ? `Until ${new Date(lic.valid_until).toLocaleDateString()}`
                        : 'No expiry'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Selected License Details */}
        <div className="lg:col-span-7 space-y-4">
          {activeLicense ? (
            <>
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
                      aria-label="Copy license ID"
                      title="Copy license ID"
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
                      onClick={isEditing ? () => setIsEditing(false) : startEditing}
                      disabled={
                        loadingLicenseDetails ||
                        !activeLicenseDetails ||
                        activeLicense.status === 'revoked' ||
                        updateMutation.isPending
                      }
                      variant="outline"
                      size="sm"
                      className="h-7.5 gap-1 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
                    >
                      <span>{isEditing ? 'Cancel Edit' : 'Edit / Upgrade'}</span>
                    </Button>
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
                      disabled={activeLicense.status === 'revoked' || revokeMutation.isPending}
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
                {licenseDetailsError && (
                  <p role="alert" className="text-xs text-destructive">
                    Failed to load this license's limits and entitlements.
                  </p>
                )}
                {(plansError || limitDefinitionsError || entitlementDefinitionsError) && (
                  <p role="alert" className="text-xs text-destructive">
                    Failed to load catalog settings. License terms cannot be edited safely.
                  </p>
                )}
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
                        disabled={!revokeReason.trim() || revokeMutation.isPending}
                        variant="destructive"
                        size="sm"
                        className="text-xs rounded-lg h-7"
                      >
                        Confirm Revoke
                      </Button>
                    </div>
                  </div>
                )}

                {isEditing && (
                  <div className="rounded-xl border border-border bg-muted/10 p-3 space-y-3">
                    <div className="text-xs font-semibold text-foreground">License Terms</div>
                    <label className="block space-y-1.5">
                      <span className="text-[11px] text-muted-foreground">Commercial Plan</span>
                      <select
                        value={editPlanId}
                        onChange={(event) => handlePlanChange(event.target.value)}
                        className="h-8.5 w-full rounded-lg border border-border bg-card px-2 text-xs text-foreground"
                      >
                        <option value="">Custom terms (no plan)</option>
                        {plans.map((plan) => (
                          <option key={plan.id} value={plan.id}>{plan.name}</option>
                        ))}
                      </select>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block space-y-1.5">
                        <span className="text-[11px] text-muted-foreground">Valid From</span>
                        <Input
                          type="datetime-local"
                          value={editValidFrom}
                          onChange={(event) => setEditValidFrom(event.target.value)}
                          className="h-8.5 text-xs font-mono"
                        />
                      </label>
                      <label className="block space-y-1.5">
                        <span className="text-[11px] text-muted-foreground">Expires (blank for lifetime)</span>
                        <Input
                          type="datetime-local"
                          value={editValidUntil}
                          onChange={(event) => setEditValidUntil(event.target.value)}
                          className="h-8.5 text-xs font-mono"
                        />
                      </label>
                    </div>
                    <div className="space-y-2">
                      <span className="text-[11px] text-muted-foreground">Entitlements</span>
                      {entitlementDefinitions.map((definition) => {
                        const configuredEntitlement = editEntitlements.find(
                          (entitlement) => entitlement.entitlement_definition_id === definition.id,
                        );
                        return (
                          <label key={definition.id} className="flex items-center gap-2 text-xs">
                            <input
                              type="checkbox"
                              checked={configuredEntitlement?.granted ?? false}
                              onChange={(event) => {
                                const granted = event.target.checked;
                                setEditEntitlements((previous) => [
                                  ...previous.filter(
                                    (entitlement) => entitlement.entitlement_definition_id !== definition.id,
                                  ),
                                  { entitlement_definition_id: definition.id, granted },
                                ]);
                              }}
                            />
                            <span className="text-muted-foreground">{definition.name}</span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="space-y-2">
                      <span className="text-[11px] text-muted-foreground">Plan limits and manual overrides</span>
                      {limitDefinitions.map((definition) => {
                        const configuredLimit = editLimits.find(
                          (limit) => limit.limit_definition_id === definition.id,
                        );
                        return (
                          <label key={definition.id} className="grid grid-cols-2 items-center gap-3">
                            <span className="text-xs text-muted-foreground">
                              {definition.name} {definition.unit ? `(${definition.unit})` : ''}
                            </span>
                            <Input
                              type="number"
                              min="0"
                              step="1"
                              value={configuredLimit?.max_value ?? ''}
                              placeholder="Unlimited"
                              className="h-8.5 text-xs"
                              onChange={(event) => {
                                const value = event.target.value === '' ? null : Number(event.target.value);
                                if (value !== null && (!Number.isInteger(value) || value < 0)) return;
                                setEditLimits((previous) => [
                                  ...previous.filter((limit) => limit.limit_definition_id !== definition.id),
                                  { limit_definition_id: definition.id, max_value: value },
                                ]);
                              }}
                            />
                          </label>
                        );
                      })}
                    </div>
                    <div className="flex justify-end">
                      <Button
                        onClick={handleUpdate}
                        disabled={
                          updateMutation.isPending ||
                          !editValidFrom ||
                          plansError ||
                          limitDefinitionsError ||
                          entitlementDefinitionsError
                        }
                        size="sm"
                        className="h-8 text-xs"
                      >
                        {updateMutation.isPending ? 'Saving...' : 'Save License Changes'}
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Application key</span>
                    <span className="font-bold text-foreground" title={activeLicense.application_key_id ?? 'No application key linked'}>
                      {activeLicense.application_key_id
                        ? applicationKeys.find((key) => key.id === activeLicense.application_key_id)?.key_prefix
                          ?? activeLicense.application_key_id.slice(0, 12)
                        : 'Unlinked'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Plan</span>
                    <span className="font-bold text-foreground">
                      {plans.find((plan) => plan.id === activeLicense.plan_id)?.name || 'Custom'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Devices</span>
                    <span className="font-bold text-foreground">
                      {activeLicenseDetails?.limits.find((limit) => limit.limit_key === 'devices.max')?.max_value ?? 'Unlimited'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Offline</span>
                    <span className="font-bold text-foreground">{activeLicense.offline_allowed ? 'YES' : 'NO'}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Active devices</span>
                    <span className="font-bold text-foreground">
                      {activeLicenseDetails?.active_activations_count ?? '—'}
                      {activeDeviceLimit !== null ? ` / ${activeDeviceLimit}` : ''}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Grace</span>
                    <span className="font-bold text-foreground">{activeLicense.offline_grace_period_days || 0}d</span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Valid From</span>
                    <span className="text-foreground">
                      {new Date(activeLicense.valid_from).toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">Expires</span>
                    <span className="text-foreground">
                      {activeLicense.valid_until ? new Date(activeLicense.valid_until).toLocaleString() : 'Lifetime'}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/20 border border-border">
                    <span className="text-muted-foreground text-[11px] block">State</span>
                    <span className="text-foreground uppercase">{activeLicense.renewal_state}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
            <LicenseActivationsPanel licenseId={activeLicense.id} />
            </>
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
