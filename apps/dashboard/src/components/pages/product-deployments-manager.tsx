import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  create as createDeployment,
  createEndpoint,
  listEndpoints,
  listForOrganization,
  update as updateDeployment,
  updateEndpoint,
  type DeploymentEndpoint,
  type EndpointStatus,
  type ProductDeployment,
} from '@mulverse/sdk';
import { toast } from 'sonner';
import { extractErrorMessage } from '@/lib/api';
import { Badge } from '@mulverse/ui/components/badge';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mulverse/ui/components/select';

interface ProductDeploymentsManagerProps {
  organizationId: string;
  productOrganizationId: string;
}

const deploymentsKey = (organizationId: string, productOrganizationId: string) =>
  ['product-deployments', organizationId, productOrganizationId] as const;

const endpointKey = (deploymentId: string) => ['deployment-endpoints', deploymentId] as const;

export const ProductDeploymentsManager: React.FC<ProductDeploymentsManagerProps> = ({
  organizationId,
  productOrganizationId,
}) => {
  const [name, setName] = useState('');
  const [environment, setEnvironment] = useState('production');
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: deploymentsKey(organizationId, productOrganizationId),
    queryFn: async () => {
      const response = await listForOrganization({
        path: { org_id: organizationId, product_organization_id: productOrganizationId },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to load deployments'));
      }
      return response.data ?? [];
    },
    enabled: isOpen,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const response = await createDeployment({
        path: { org_id: organizationId, product_organization_id: productOrganizationId },
        body: { name, environment },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to create deployment'));
      }
      return response.data;
    },
    onSuccess: () => {
      setName('');
      void queryClient.invalidateQueries({
        queryKey: deploymentsKey(organizationId, productOrganizationId),
      });
      toast.success('Deployment created as pending verification');
    },
    onError: (error: unknown) =>
      toast.error('Failed to create deployment', { description: extractErrorMessage(error) }),
  });

  return (
    <details
      className="min-w-56"
      onToggle={(event) => {
        setIsOpen((event.currentTarget as HTMLDetailsElement).open);
      }}
    >
      <summary className="cursor-pointer text-xs font-medium text-primary">
        Manage server instances
      </summary>
      <div className="mt-3 min-w-72 space-y-3 rounded-lg border border-border bg-muted/20 p-3">
        <form
          className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            createMutation.mutate();
          }}
        >
          <Input
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Instance name"
            aria-label="Deployment instance name"
            className="h-8 text-xs"
          />
          <Input
            required
            maxLength={100}
            value={environment}
            onChange={(event) => setEnvironment(event.target.value)}
            placeholder="Environment"
            aria-label="Deployment environment"
            className="h-8 text-xs"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!name.trim() || !environment.trim() || createMutation.isPending}
            className="h-8 text-xs"
          >
            {createMutation.isPending ? 'Creating…' : 'Add instance'}
          </Button>
        </form>

        {query.isLoading ? (
          <p className="text-xs text-muted-foreground">Loading server instances…</p>
        ) : query.isError ? (
          <div role="alert" className="space-y-2 text-xs text-destructive">
            <p>{extractErrorMessage(query.error, 'Failed to load server instances')}</p>
            <Button type="button" size="sm" variant="outline" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </div>
        ) : query.data?.length ? (
          <div className="space-y-2">
            {query.data.map((deployment) => (
              <DeploymentCard key={deployment.id} deployment={deployment} />
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No server instances have been registered.</p>
        )}
      </div>
    </details>
  );
};

const DeploymentCard: React.FC<{ deployment: ProductDeployment }> = ({ deployment }) => {
  const [endpointUrl, setEndpointUrl] = useState('');
  const [networkScope, setNetworkScope] = useState<'public' | 'local_network'>('public');
  const queryClient = useQueryClient();
  const endpointQuery = useQuery({
    queryKey: endpointKey(deployment.id),
    queryFn: async () => {
      const response = await listEndpoints({ path: { id: deployment.id } });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to load endpoints'));
      }
      return response.data ?? [];
    },
  });

  const refreshQueries = () => {
    void queryClient.invalidateQueries({ queryKey: endpointKey(deployment.id) });
    void queryClient.invalidateQueries({ queryKey: ['product-deployments'] });
  };

  const endpointMutation = useMutation({
    mutationFn: async () => {
      const response = await createEndpoint({
        path: { id: deployment.id },
        body: { url: endpointUrl, network_scope: networkScope },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to add endpoint'));
      }
      return response.data;
    },
    onSuccess: () => {
      setEndpointUrl('');
      refreshQueries();
      toast.success('Endpoint added as pending verification');
    },
    onError: (error: unknown) =>
      toast.error('Failed to add endpoint', { description: extractErrorMessage(error) }),
  });

  const deploymentMutation = useMutation({
    mutationFn: async (status: 'active' | 'suspended' | 'revoked') => {
      const response = await updateDeployment({
        path: { id: deployment.id },
        body: { status },
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to update deployment'));
      }
      return response.data;
    },
    onSuccess: (_data, status) => {
      refreshQueries();
      toast.success(status === 'revoked' ? 'Deployment revoked' : `Deployment ${status}`);
    },
    onError: (error: unknown) =>
      toast.error('Failed to update deployment', { description: extractErrorMessage(error) }),
  });

  return (
    <section className="space-y-2 rounded-md border border-border bg-background p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">{deployment.name}</p>
          <p className="text-[10px] text-muted-foreground">{deployment.environment}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-[10px]">
            {deployment.status}
          </Badge>
          <Badge variant="outline" className="text-[10px]">
            {deployment.verification_status === 'verified'
              ? 'Verified'
              : deployment.verification_status === 'failed'
                ? 'Verification failed'
                : 'Pending verification'}
          </Badge>
          {deployment.status !== 'revoked' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deploymentMutation.isPending}
              onClick={() => {
                const nextStatus = deployment.status === 'active' ? 'suspended' : 'active';
                if (deployment.status === 'suspended' &&
                  !window.confirm('Reactivate this deployment? Its endpoint still requires verification.')) {
                  return;
                }
                deploymentMutation.mutate(nextStatus);
              }}
              className="h-7 px-2 text-[10px]"
            >
              {deployment.status === 'active' ? 'Suspend' : 'Reactivate'}
            </Button>
          )}
          {deployment.status !== 'revoked' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={deploymentMutation.isPending}
              onClick={() => {
                if (window.confirm('Revoke this deployment permanently? This cannot be undone.')) {
                  deploymentMutation.mutate('revoked');
                }
              }}
              className="h-7 px-2 text-[10px] text-destructive hover:text-destructive"
            >
              Revoke
            </Button>
          )}
        </div>
      </div>

      {deployment.identity_fingerprint && (
        <p className="break-all font-mono text-[10px] text-muted-foreground">
          Identity fingerprint: {deployment.identity_fingerprint}
        </p>
      )}
      {endpointQuery.isLoading ? (
        <p className="text-[11px] text-muted-foreground">Loading endpoints…</p>
      ) : endpointQuery.isError ? (
        <div role="alert" className="text-[11px] text-destructive">
          {extractErrorMessage(endpointQuery.error, 'Failed to load endpoints')}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void endpointQuery.refetch()}
            className="ml-2 h-6 px-2 text-[10px]"
          >
            Retry
          </Button>
        </div>
      ) : (
        <div className="space-y-1">
          {endpointQuery.data?.length ? (
            endpointQuery.data.map((endpoint) => (
              <EndpointRow key={endpoint.id} endpoint={endpoint} />
            ))
          ) : (
            <p className="text-[11px] text-muted-foreground">No endpoints registered.</p>
          )}
        </div>
      )}

      {deployment.status !== 'revoked' && (
        <form
          className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_9rem_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            endpointMutation.mutate();
          }}
        >
          <Input
            required
            type="url"
            value={endpointUrl}
            onChange={(event) => setEndpointUrl(event.target.value)}
            placeholder={networkScope === 'public' ? 'https://school.example/api' : 'https://school.local/api'}
            aria-label="Server endpoint URL"
            className="h-8 text-xs"
          />
          <Select value={networkScope} onValueChange={(value: 'public' | 'local_network') => setNetworkScope(value)}>
            <SelectTrigger className="h-8 text-xs" aria-label="Endpoint network scope">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="public">Public HTTPS</SelectItem>
              <SelectItem value="local_network">Local network</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="submit"
            size="sm"
            disabled={!endpointUrl.trim() || endpointMutation.isPending}
            className="h-8 text-xs"
          >
            {endpointMutation.isPending ? 'Adding…' : 'Add endpoint'}
          </Button>
        </form>
      )}
      <p className="text-[10px] text-amber-600 dark:text-amber-400">
        Endpoints are unverified connection details, not trusted mobile targets.
      </p>
    </section>
  );
};

const EndpointRow: React.FC<{ endpoint: DeploymentEndpoint }> = ({ endpoint }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [url, setUrl] = useState(endpoint.url);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async (body: { status?: EndpointStatus; url?: string }) => {
      const response = await updateEndpoint({
        path: { id: endpoint.id },
        body,
      });
      if (response.error) {
        throw new Error(extractErrorMessage(response.error, 'Failed to update endpoint'));
      }
      return response.data;
    },
    onSuccess: (_data, body) => {
      void queryClient.invalidateQueries({ queryKey: endpointKey(endpoint.deployment_id) });
      void queryClient.invalidateQueries({ queryKey: ['product-deployments'] });
      if (body.url) {
        setIsEditing(false);
        toast.success('Endpoint URL updated; verification is pending');
      } else if (body.status === 'revoked') {
        toast.success('Endpoint revoked');
      } else if (body.status === 'disabled') {
        toast.success('Endpoint disabled');
      } else {
        toast.success('Endpoint enabled; verification is pending');
      }
    },
    onError: (error: unknown) =>
      toast.error('Failed to update endpoint', { description: extractErrorMessage(error) }),
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-border/70 px-2 py-1.5">
      <div className="min-w-0 flex-1">
        <p className="break-all font-mono text-[10px] text-foreground">{endpoint.url}</p>
        <p className="text-[10px] text-muted-foreground">
          {endpoint.network_scope === 'public' ? 'Public' : 'Local network'} · {endpoint.status}
        </p>
      </div>
      {isEditing && endpoint.status !== 'revoked' && (
        <form
          className="flex w-full gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate({ url });
          }}
        >
          <Input
            required
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            aria-label="Edit endpoint URL"
            className="h-7 min-w-0 text-xs"
          />
          <Button type="submit" size="sm" disabled={!url.trim() || mutation.isPending} className="h-7 px-2 text-[10px]">
            Save
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={mutation.isPending}
            onClick={() => {
              setUrl(endpoint.url);
              setIsEditing(false);
            }}
            className="h-7 px-2 text-[10px]"
          >
            Cancel
          </Button>
        </form>
      )}
      {endpoint.status !== 'revoked' && !isEditing && (
        <div className="flex gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={mutation.isPending}
            onClick={() => setIsEditing(true)}
            className="h-6 px-2 text-[10px]"
          >
            Edit
          </Button>
          {endpoint.status === 'disabled' ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate({ status: 'pending' })}
              className="h-6 px-2 text-[10px]"
            >
              Enable
            </Button>
          ) : (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ status: 'disabled' })}
            className="h-6 px-2 text-[10px]"
          >
            Disable
          </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={mutation.isPending}
            onClick={() => {
              if (window.confirm('Revoke this endpoint permanently? This cannot be undone.')) {
                mutation.mutate({ status: 'revoked' });
              }
            }}
            className="h-6 px-2 text-[10px] text-destructive hover:text-destructive"
          >
            Revoke
          </Button>
        </div>
      )}
    </div>
  );
};
