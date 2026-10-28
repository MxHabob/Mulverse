import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Building2, GitBranch, KeyRound, Layers3, ShieldCheck } from 'lucide-react';
import { Badge } from '@mulverse/ui/components/badge';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { useKeysByProductQuery, useLicensesByProductQuery, usePlansQuery, useProductOrganizationsQuery, useProductsQuery, useReleasesQuery } from '@/lib/queries';
import { extractErrorMessage } from '@/lib/api';

export const ApplicationOverviewPage: React.FC = () => {
  const { productId = '' } = useParams<{ productId: string }>();
  const { data: products = [] } = useProductsQuery();
  const product = products.find((candidate) => candidate.id === productId);
  const customers = useProductOrganizationsQuery(productId);
  const plans = usePlansQuery(productId);
  const licenses = useLicensesByProductQuery(productId);
  const keys = useKeysByProductQuery(productId);
  const releases = useReleasesQuery(productId);

  const metrics = [
    { label: 'Customers', value: customers.data?.length, icon: Building2, href: 'customers' },
    { label: 'Plans', value: plans.data?.length, icon: Layers3, href: 'plans' },
    { label: 'Licenses', value: licenses.data?.length, icon: ShieldCheck, href: 'licenses' },
    { label: 'Product keys', value: keys.data?.length, icon: KeyRound, href: 'keys' },
    { label: 'Releases', value: releases.data?.length, icon: GitBranch, href: 'releases' },
  ];

  const queryError = [customers, plans, licenses, keys, releases].find((query) => query.isError);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{product?.product_type.replace(/_/g, ' ')}</Badge>
            <Badge variant={product?.status === 'active' ? 'default' : 'secondary'}>
              {product?.status}
            </Badge>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{product?.name}</h1>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{product?.stable_key}</p>
          {product?.description && (
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{product.description}</p>
          )}
        </div>
        <Button asChild variant="outline">
          <Link to="/applications">All applications</Link>
        </Button>
      </div>

      {queryError && (
        <Card role="alert" className="border-destructive/30">
          <CardContent className="p-4 text-sm text-destructive">
            {extractErrorMessage(queryError.error, 'Some application data could not be loaded.')}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map(({ label, value, icon: Icon, href }) => (
          <Link key={label} to={`/applications/${encodeURIComponent(productId)}/${href}`}>
            <Card className="transition-colors hover:border-primary/40">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-2xl font-semibold text-foreground">
                    {value === undefined ? '—' : value}
                  </p>
                </div>
                <Icon className="h-5 w-5 text-primary" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border p-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Application workspace</h2>
            <p className="mt-1 text-xs text-muted-foreground">Manage all data in this application context.</p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-2 p-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            ['Customers', 'Customers and deployments attached to this application.', 'customers'],
            ['Plans & catalog', 'Editions, plans, entitlements, and limits.', 'plans'],
            ['Licenses', 'Review and issue customer licenses.', 'licenses'],
            ['Product keys', 'Generate, issue, and revoke activation keys.', 'keys'],
            ['Releases', 'Manage channels, releases, and artifacts.', 'releases'],
          ].map(([label, description, href]) => (
            <Link
              key={href}
              to={`/applications/${encodeURIComponent(productId)}/${href}`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/40"
            >
              <span>
                <span className="block text-sm font-medium text-foreground">{label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{description}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
