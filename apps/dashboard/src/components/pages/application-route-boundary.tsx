import React, { useEffect } from 'react';
import { Link, Outlet, useParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { useProductsQuery } from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { extractErrorMessage } from '@/lib/api';

export const ApplicationRouteBoundary: React.FC = () => {
  const { productId } = useParams<{ productId: string }>();
  const { data: products = [], isLoading, isError, error } = useProductsQuery();
  const setSelectedProductId = usePlatformStore((state) => state.setSelectedProductId);
  const product = products.find((candidate) => candidate.id === productId);

  useEffect(() => {
    if (productId && product) setSelectedProductId(product.id);
  }, [product, productId, setSelectedProductId]);

  if (isLoading) {
    return <div role="status" className="py-16 text-center text-sm text-muted-foreground">Loading application…</div>;
  }

  if (isError) {
    return (
      <Card role="alert" className="mx-auto max-w-xl border-destructive/30">
        <CardContent className="p-6 text-sm text-destructive">
          {extractErrorMessage(error, 'Failed to load applications.')}
        </CardContent>
      </Card>
    );
  }

  if (!product) {
    return (
      <Card role="alert" className="mx-auto max-w-xl">
        <CardContent className="space-y-3 p-6 text-center">
          <AlertCircle className="mx-auto h-5 w-5 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">This application could not be found.</p>
          <Button asChild variant="outline" size="sm">
            <Link to="/applications">Back to applications</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <Outlet />;
};
