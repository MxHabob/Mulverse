import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, KeyRound, ShieldOff } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@mulverse/ui/components/button';
import { extractErrorMessage } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

interface OrbisApiKeyInfo {
  id: string;
  organization_id: string;
  product_organization_id: string;
  created_at: string;
  revoked_at: string | null;
}

interface GeneratedOrbisApiKey extends OrbisApiKeyInfo {
  raw_key: string;
}

interface OrbisApiKeyManagerProps {
  organizationId: string;
  productOrganizationId: string;
}

const keysQueryKey = (organizationId: string, productOrganizationId: string) =>
  ['orbis-api-keys', organizationId, productOrganizationId] as const;

export const OrbisApiKeyManager: React.FC<OrbisApiKeyManagerProps> = ({
  organizationId,
  productOrganizationId,
}) => {
  const token = useAuthStore((state) => state.token);
  const queryClient = useQueryClient();
  const [revealedKey, setRevealedKey] = useState<GeneratedOrbisApiKey | null>(null);
  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'https://api.mulverse.com').replace(
    /\/+$/,
    '',
  );
  const endpoint =
    `${apiBaseUrl}/api/v1/admin/organizations/${encodeURIComponent(organizationId)}` +
    `/products/${encodeURIComponent(productOrganizationId)}/orbis-api-keys`;

  const request = async <T,>(url: string, init?: RequestInit): Promise<T> => {
    const response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token ?? ''}`,
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    });
    if (!response.ok) {
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        body = response.statusText;
      }
      throw new Error(extractErrorMessage(body, `Request failed (${response.status})`));
    }
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  };

  const keysQuery = useQuery({
    queryKey: keysQueryKey(organizationId, productOrganizationId),
    queryFn: () => request<OrbisApiKeyInfo[]>(endpoint),
  });

  const issueMutation = useMutation({
    mutationFn: () =>
      request<GeneratedOrbisApiKey>(endpoint, {
        method: 'POST',
        body: '{}',
      }),
    onSuccess: async (key) => {
      setRevealedKey(key);
      await queryClient.invalidateQueries({
        queryKey: keysQueryKey(organizationId, productOrganizationId),
      });
      toast.success('Orbis API key issued', {
        description: 'Copy it now. The full key will not be shown again.',
      });
    },
    onError: (error: unknown) =>
      toast.error('Failed to issue Orbis API key', { description: extractErrorMessage(error) }),
  });

  const revokeMutation = useMutation({
    mutationFn: (id: string) =>
      request<void>(
        `${apiBaseUrl}/api/v1/admin/orbis-api-keys/${encodeURIComponent(id)}/revoke`,
        { method: 'POST' },
      ),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: keysQueryKey(organizationId, productOrganizationId),
      });
      toast.success('Orbis API key revoked');
    },
    onError: (error: unknown) =>
      toast.error('Failed to revoke Orbis API key', { description: extractErrorMessage(error) }),
  });

  const copyKey = async () => {
    if (!revealedKey) return;
    try {
      await navigator.clipboard.writeText(revealedKey.raw_key);
      toast.success('API key copied');
    } catch (error) {
      toast.error('Could not copy API key', { description: extractErrorMessage(error) });
    }
  };

  return (
    <section className="mt-2 space-y-2 rounded-md border border-border bg-muted/20 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <KeyRound className="h-3.5 w-3.5 text-primary" />
          <p className="text-xs font-semibold">Orbis Mobile connection keys</p>
        </div>
        <Button
          type="button"
          size="sm"
          className="h-8 text-xs"
          disabled={issueMutation.isPending}
          onClick={() => issueMutation.mutate()}
        >
          {issueMutation.isPending ? 'Issuing…' : 'Issue key'}
        </Button>
      </div>
      <p className="text-[11px] leading-5 text-muted-foreground">
        The key is scoped to this organization and its Orbis product. It is displayed only once;
        paste it into this institution’s Orbis Desktop settings.
      </p>

      {revealedKey && (
        <div className="space-y-2 rounded-md border border-primary/30 bg-background p-3">
          <p className="text-[11px] font-medium text-primary">Copy this key now — it cannot be viewed again.</p>
          <code className="block break-all text-xs text-foreground">{revealedKey.raw_key}</code>
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={copyKey}>
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy key
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-8 text-xs" onClick={() => setRevealedKey(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {keysQuery.isLoading ? (
        <p className="text-xs text-muted-foreground">Loading key status…</p>
      ) : keysQuery.isError ? (
        <div role="alert" className="space-y-1 text-xs text-destructive">
          <p>{extractErrorMessage(keysQuery.error, 'Failed to load API key status')}</p>
          <button type="button" className="underline" onClick={() => void keysQuery.refetch()}>
            Retry
          </button>
        </div>
      ) : keysQuery.data?.length ? (
        <ul className="divide-y divide-border">
          {keysQuery.data.map((key) => (
            <li key={key.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div className="text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  {key.revoked_at ? 'Revoked' : 'Active'}
                </span>
                {' · '}
                {new Date(key.created_at).toLocaleString()}
              </div>
              {!key.revoked_at && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs text-destructive hover:text-destructive"
                  disabled={revokeMutation.isPending}
                  onClick={() => {
                    if (window.confirm('Revoke this key? Orbis Desktop will lose Mulverse access.')) {
                      revokeMutation.mutate(key.id);
                    }
                  }}
                >
                  <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">No Orbis API keys have been issued.</p>
      )}
    </section>
  );
};
