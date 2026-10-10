import React, { useMemo } from 'react';
import { Ban, RefreshCw, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  listTrialDevices,
  updateTrialDeviceOrganization,
  updateTrialDeviceStatus,
  type TrialDeviceDto,
} from '@mulverse/sdk';
import { useOrganizationsQuery } from '@/lib/queries';
import { Badge } from '@mulverse/ui/components/badge';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent } from '@mulverse/ui/components/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mulverse/ui/components/table';
import { TableSkeleton } from '@/components/loading/data-skeletons';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { useSearchFilter, useStatusFilter } from '@/lib/filters';
import { extractErrorMessage } from '@/lib/api';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';

export const TrialsPage: React.FC = () => {
  const [search, setSearch] = useSearchFilter('q', '');
  const [statusFilter, setStatusFilter] = useStatusFilter('status', 'all');
  const queryClient = useQueryClient();
  const { data: organizations = [] } = useOrganizationsQuery();
  const {
    data: devices = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['trial-devices'],
    queryFn: async () => {
      const response = await listTrialDevices();
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to load trial devices'));
      }
      return response.data?.devices ?? [];
    },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ device, status }: { device: TrialDeviceDto; status: string }) => {
      const response = await updateTrialDeviceStatus({
        path: { id: device.id },
        body: { status },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to update trial device'));
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trial-devices'] }),
    onError: (mutationError) => toast.error('Failed to update trial device', {
      description: extractErrorMessage(mutationError),
    }),
  });

  const organizationMutation = useMutation({
    mutationFn: async ({ device, organizationId }: { device: TrialDeviceDto; organizationId: string | null }) => {
      const response = await updateTrialDeviceOrganization({
        path: { id: device.id },
        body: { organization_id: organizationId },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to update trial organization'));
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trial-devices'] }),
    onError: (mutationError) => toast.error('Failed to update trial organization', {
      description: extractErrorMessage(mutationError),
    }),
  });

  const filteredDevices = useMemo(() => devices.filter((device) => {
    if (statusFilter !== 'all' && device.status.toLowerCase() !== statusFilter) return false;
    if (!search) return true;
    const query = search.toLowerCase();
    return [device.machine_label, device.installation_id, device.organization_id, device.platform]
      .some((value) => value?.toLowerCase().includes(query));
  }), [devices, search, statusFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <DataFilterBar
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Filter trial devices..."
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          statusOptions={[
            { label: 'All Statuses', value: 'all' },
            { label: 'Active', value: 'active' },
            { label: 'Revoked', value: 'revoked' },
            { label: 'Expired', value: 'expired' },
          ]}
          totalCount={devices.length}
          filteredCount={filteredDevices.length}
          resourceName="trial devices"
        />
        <Button variant="outline" size="sm" onClick={() => refetch()} className="h-8.5 gap-1.5 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <Card className="bg-card border-border overflow-hidden rounded-xl">
        <CardContent className="p-0">
          {isError ? (
            <div className="p-8 text-center text-xs text-destructive">
              {extractErrorMessage(error, 'Failed to load trial devices.')}
            </div>
          ) : isLoading ? (
            <TableSkeleton columns={6} rows={5} />
          ) : filteredDevices.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">No trial devices found</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>Device</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Platform / Version</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Trial ends</TableHead>
                  <TableHead>Last seen</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredDevices.map((device) => {
                  return (
                    <TableRow key={device.id} className="border-border">
                      <TableCell>
                        <div className="text-xs font-semibold">{device.machine_label || 'Windows device'}</div>
                        <div className="max-w-48 truncate font-mono text-[10px] text-muted-foreground">
                          {device.installation_id}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        <div className="flex min-w-40 items-center gap-2">
                          <span className="min-w-0 flex-1 truncate">
                            {organizations.find((organization) => organization.id === device.organization_id)?.name
                              ?? (device.organization_id || 'Unassigned')}
                          </span>
                          <Select
                            value={device.organization_id ?? 'none'}
                            onValueChange={(value) => organizationMutation.mutate({
                              device,
                              organizationId: value === 'none' ? null : value,
                            })}
                            disabled={organizationMutation.isPending}
                          >
                            <SelectTrigger
                              className="h-7 w-36 shrink-0 border-transparent px-1 text-xs"
                              aria-label="Change trial organization"
                              title="Change trial organization"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="none">Unassigned</SelectItem>
                              {organizations
                                .filter((organization) =>
                                  organization.status === 'active' || organization.id === device.organization_id,
                                )
                                .map((organization) => (
                                  <SelectItem key={organization.id} value={organization.id}>
                                    {organization.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {device.platform} / {device.app_version}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={device.status === 'active'
                          ? 'border-emerald-500/30 text-emerald-500'
                          : 'border-border text-muted-foreground'}>
                          {device.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">{new Date(device.trial_expires_at).toLocaleString()}</TableCell>
                      <TableCell className="text-xs">{new Date(device.last_seen_at).toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        {device.status === 'active' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() => statusMutation.mutate({ device, status: 'revoked' })}
                            className="text-xs text-destructive"
                          >
                            <Ban className="mr-1 h-3 w-3" /> Revoke
                          </Button>
                        ) : device.status === 'revoked' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={statusMutation.isPending}
                            onClick={() => statusMutation.mutate({ device, status: 'active' })}
                            className="text-xs"
                          >
                            <RotateCcw className="mr-1 h-3 w-3" /> Reactivate
                          </Button>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
