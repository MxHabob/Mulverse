import React from 'react';
import { AlertCircle, ShieldX } from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { useAccessContextQuery, type AccessPermission, canAccess } from '@/lib/access';

interface PermissionGateProps {
  permission: AccessPermission;
  children: React.ReactNode;
}

export const PermissionGate: React.FC<PermissionGateProps> = ({ permission, children }) => {
  const accessQuery = useAccessContextQuery();

  if (accessQuery.isLoading) {
    return (
      <div role="status" className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-muted-foreground">Checking your access…</p>
      </div>
    );
  }

  if (accessQuery.isError || !accessQuery.data) {
    return (
      <Card role="alert" className="mx-auto max-w-xl border-destructive/30">
        <CardContent className="space-y-3 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <AlertCircle className="h-4 w-4 text-destructive" />
            Access information is unavailable
          </div>
          <p className="text-sm text-muted-foreground">
            The platform could not verify your permissions. This page stays locked until verification succeeds.
          </p>
          {accessQuery.error instanceof Error && (
            <p className="text-xs text-destructive">{accessQuery.error.message}</p>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => void accessQuery.refetch()}>
            Retry verification
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!canAccess(accessQuery.data, permission)) {
    return (
      <Card role="alert" className="mx-auto max-w-xl border-border">
        <CardContent className="space-y-3 p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldX className="h-4 w-4 text-muted-foreground" />
            You do not have access to this page
          </div>
          <p className="text-sm text-muted-foreground">
            Required permission: <code className="rounded bg-muted px-1.5 py-0.5">{permission}</code>
          </p>
        </CardContent>
      </Card>
    );
  }

  return <>{children}</>;
};
