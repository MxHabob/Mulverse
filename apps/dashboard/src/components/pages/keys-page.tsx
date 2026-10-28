import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Plus,
  Ban,
  Copy,
  Check,
  Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useProductsQuery,
  useOrganizationsQuery,
  useKeysByProductQuery,
  useLicensesByProductQuery,
  useRevokeKeyMutation,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { useSearchFilter, useStatusFilter, useProductFilter } from '@/lib/filters';
import { DataFilterBar } from '@/components/layout/data-filter-bar';
import { TableSkeleton } from '@/components/loading/data-skeletons';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { extractErrorMessage } from '@/lib/api';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@mulverse/ui/components/table';

export const KeysPage: React.FC = () => {
  const { productId: scopedProductId } = useParams<{ productId: string }>();
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { selectedProductId, selectedOrgId, setSelectedProductId } = usePlatformStore();

  const [search, setSearch] = useSearchFilter('q', '');
  const [statusFilter, setStatusFilter] = useStatusFilter('status', 'all');
  const [productParam, setProductParam] = useProductFilter('productId', '');
  const [issuanceFilter, setIssuanceFilter] = useState<'all' | 'direct' | 'reseller'>('all');

  const currentProductId = scopedProductId || productParam || selectedProductId || products[0]?.id || null;
  const currentOrgId = organizations.some((organization) => organization.id === selectedOrgId)
    ? selectedOrgId
    : null;
  const {
    data: keys = [],
    isLoading: loadingKeys,
    isError: keysError,
    error: keysErrorDetails,
  } = useKeysByProductQuery(currentProductId, currentOrgId);
  const { data: licenses = [] } = useLicensesByProductQuery(currentProductId, currentOrgId);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const revokeMutation = useRevokeKeyMutation();

  const filteredKeys = keys.filter((k) => {
    if (currentOrgId && k.issued_to_organization_id !== currentOrgId) return false;
    const isExpired =
      k.status !== 'activated' && k.expires_at && new Date(k.expires_at).getTime() <= Date.now();
    const displayStatus = isExpired ? 'expired' : k.status;
    if (statusFilter !== 'all' && displayStatus !== statusFilter.toLowerCase()) {
      return false;
    }
    const keyType = k.key_type === 'redeemable' ? 'reseller' : 'direct';
    if (issuanceFilter !== 'all' && issuanceFilter !== keyType) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    const organizationName = organizations.find(
      (organization) => organization.id === k.issued_to_organization_id,
    )?.name.toLowerCase() ?? '';
    return (
      k.id.toLowerCase().includes(q) ||
      (k.key_prefix && k.key_prefix.toLowerCase().includes(q)) ||
      organizationName.includes(q) ||
      keyType.includes(q)
    );
  });

  const handleRevoke = async (id: string) => {
    const reason = prompt('Enter a reason for revoking this product key:')?.trim();
    if (!reason) return;
    try {
      await revokeMutation.mutateAsync({ keyId: id, reason });
      toast.success('Key revoked');
    } catch (err: unknown) {
      toast.error('Failed to revoke key', {
        description: extractErrorMessage(err, 'Failed to revoke key.'),
      });
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(text);
      toast.info('Copied key ID');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (error: unknown) {
      toast.error('Failed to copy key ID', {
        description: extractErrorMessage(error, 'Clipboard access is unavailable.'),
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* DataFilterBar with Generate Key Action */}
      <DataFilterBar
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter product keys..."
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={[
          { label: 'All Statuses', value: 'all' },
          { label: 'Generated', value: 'generated' },
          { label: 'Issued', value: 'issued' },
          { label: 'Activated', value: 'activated' },
          { label: 'Revoked', value: 'revoked' },
          { label: 'Expired', value: 'expired' },
        ]}
        productFilter={scopedProductId ? undefined : currentProductId || ''}
        onProductChange={scopedProductId ? undefined : (id) => {
          setProductParam(id);
          setSelectedProductId(id || null);
        }}
        productOptions={scopedProductId ? [] : products.map((p) => ({ label: p.name, value: p.id }))}
        totalCount={keys.length}
        filteredCount={filteredKeys.length}
        resourceName="keys"
        onReset={() => setIssuanceFilter('all')}
      >
        <Button
          onClick={() => openSheet('generate-key', { productId: currentProductId || undefined })}
          size="sm"
          className="h-8.5 gap-1.5 text-xs rounded-lg font-medium shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Generate Key</span>
        </Button>
      </DataFilterBar>

      <div className="flex flex-wrap items-center gap-2 px-1" role="group" aria-label="Filter keys by issuance type">
        {([
          ['all', 'All key types'],
          ['direct', 'Organization-bound'],
          ['reseller', 'Reseller / retail'],
        ] as const).map(([value, label]) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={issuanceFilter === value ? 'secondary' : 'ghost'}
            aria-pressed={issuanceFilter === value}
            onClick={() => setIssuanceFilter(value)}
            className="h-7 rounded-full px-3 text-[11px]"
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Keys Table Card */}
      <Card className="bg-card border-border overflow-hidden rounded-xl">
        <CardContent className="p-0">
          {loadingKeys ? (
            <TableSkeleton columns={8} rows={5} />
          ) : keysError ? (
            <div className="p-8 text-center text-xs text-destructive">
              {extractErrorMessage(keysErrorDetails, 'Failed to load product keys.')}
            </div>
          ) : filteredKeys.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground font-mono">
              No keys match these filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Key / ID</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Type</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Organization</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Status</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">License term</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Created</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4">Expires</TableHead>
                  <TableHead className="font-mono uppercase text-[10px] text-muted-foreground h-9 px-4 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-border">
                {filteredKeys.map((k) => {
                  const isExpired =
                    k.status !== 'activated' && k.expires_at && new Date(k.expires_at).getTime() <= Date.now();
                  const displayStatus = isExpired ? 'expired' : k.status;
                  const isKeyValid = ['generated', 'issued', 'activated'].includes(displayStatus);
                  const linkedLicense = licenses.find((license) => license.product_key_id === k.id);
                  return (
                    <TableRow key={k.id} className="hover:bg-muted/30 border-border">
                      <TableCell className="px-4 py-2.5 font-mono text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-foreground">{k.key_prefix || k.id.slice(0, 14)}...</span>
                          <button
                            onClick={() => handleCopy(k.id)}
                            className="text-muted-foreground hover:text-foreground"
                            title="Copy Key ID"
                          >
                            {copiedKey === k.id ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
                          </button>
                        </div>
                      </TableCell>
                      <TableCell className="px-4 py-2.5">
                        <Badge
                          variant="outline"
                          className={`text-[10px] border ${
                            k.issued_to_organization_id
                              ? 'border-sky-500/30 text-sky-600 dark:text-sky-400'
                              : 'border-violet-500/30 text-violet-600 dark:text-violet-400'
                          }`}
                        >
                          {k.key_type === 'redeemable' ? 'Reseller / retail' : 'Organization-bound'}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4 py-2.5 text-muted-foreground text-xs">
                        {k.issued_to_organization_id
                          ? organizations.find((organization) => organization.id === k.issued_to_organization_id)?.name
                            ?? `Organization ${k.issued_to_organization_id.slice(0, 8)}`
                          : k.key_type === 'redeemable' ? 'Unclaimed' : '—'}
                      </TableCell>
                      <TableCell className="px-4 py-2.5">
                        <Badge
                          variant={isKeyValid ? 'outline' : 'secondary'}
                          className={`text-[10px] px-1.5 py-0 border font-mono uppercase ${
                            isKeyValid
                              ? 'border-emerald-500/30 text-emerald-500'
                              : 'border-border text-muted-foreground'
                          }`}
                        >
                          {linkedLicense ? 'license issued' : displayStatus}
                        </Badge>
                      </TableCell>
                    <TableCell className="px-4 py-2.5 text-muted-foreground text-xs font-sans">
                      {k.license_validity_days ? `${k.license_validity_days} days` : 'Lifetime'}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-muted-foreground text-xs font-sans">
                      {new Date(k.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-muted-foreground text-xs font-sans">
                      {k.expires_at ? new Date(k.expires_at).toLocaleDateString() : 'Never'}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-sans">
                      {k.status !== 'revoked' && (
                        <div className="inline-flex items-center">
                          {(k.status === 'generated' || k.status === 'issued') && (
                            <Button
                              onClick={() => openSheet('edit-key', { edit: k })}
                              variant="ghost"
                              size="sm"
                              aria-label="Edit product key"
                              title="Edit key"
                              className="h-7 w-7 p-0 text-muted-foreground"
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                          )}
                          <Button
                            onClick={() => handleRevoke(k.id)}
                            disabled={revokeMutation.isPending}
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-destructive hover:bg-destructive/10 text-xs rounded-lg"
                          >
                            <Ban className="h-3 w-3 mr-1" />
                            <span>Revoke</span>
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
