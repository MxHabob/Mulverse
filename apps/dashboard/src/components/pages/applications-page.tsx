import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Box, Plus } from 'lucide-react';
import { Badge } from '@mulverse/ui/components/badge';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { ListSkeleton } from '@/components/loading/data-skeletons';
import { useProductsQuery } from '@/lib/queries';
import { openSheet } from '@/lib/sheets';
import { extractErrorMessage } from '@/lib/api';

const formatProductType = (type: string) =>
  type.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const ApplicationsPage: React.FC = () => {
  const {
    data: products = [],
    isLoading,
    isError,
    error,
  } = useProductsQuery();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Applications</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Choose an application to manage its customers, plans, licenses, keys, and releases.
          </p>
        </div>
        <Button onClick={() => openSheet('create-product')} className="gap-2">
          <Plus className="h-4 w-4" />
          New application
        </Button>
      </div>

      {isLoading ? (
        <ListSkeleton rows={4} />
      ) : isError ? (
        <Card role="alert" className="border-destructive/30">
          <CardContent className="p-6 text-sm text-destructive">
            {extractErrorMessage(error, 'Failed to load applications.')}
          </CardContent>
        </Card>
      ) : products.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
              <Box className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">No applications yet</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Create an application to start managing its commercial and operational data.
              </p>
            </div>
            <Button onClick={() => openSheet('create-product')} variant="outline" className="gap-2">
              <Plus className="h-4 w-4" />
              Create application
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <Link
              key={product.id}
              to={`/applications/${encodeURIComponent(product.id)}`}
              className="group rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Card className="h-full transition-colors group-hover:border-primary/40">
                <CardContent className="flex h-full flex-col gap-5 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <Box className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="truncate font-semibold text-foreground">{product.name}</h2>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          {product.stable_key}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                  </div>

                  <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
                    {product.description || 'Manage customers, plans, licensing, and releases for this application.'}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{formatProductType(product.product_type)}</Badge>
                    <Badge variant={product.status === 'active' ? 'default' : 'secondary'}>
                      {product.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
