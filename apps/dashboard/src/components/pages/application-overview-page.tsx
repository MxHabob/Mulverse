import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { Building2, GitBranch, KeyRound, Layers3, ShieldCheck } from 'lucide-react';
import { Badge } from '@mulverse/ui/components/badge';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { useApplicationsQuery, useApplicationCustomersQuery, useKeysByApplicationQuery, useLicensesByApplicationQuery, usePlansQuery, useReleasesQuery } from '@/lib/queries';
import { extractErrorMessage } from '@/lib/api';

export const ApplicationOverviewPage: React.FC = () => {
  const { applicationId = '' } = useParams<{ applicationId: string }>();
  const { data: applications = [] } = useApplicationsQuery();
  const application = applications.find((candidate) => candidate.id === applicationId);
  const customers = useApplicationCustomersQuery(applicationId);
  const plans = usePlansQuery(applicationId);
  const licenses = useLicensesByApplicationQuery(applicationId);
  const keys = useKeysByApplicationQuery(applicationId);
  const releases = useReleasesQuery(applicationId);

  const metrics = [
    { label: 'Customers', value: customers.data?.length, icon: Building2, href: 'customers' },
    { label: 'Plans', value: plans.data?.length, icon: Layers3, href: 'plans' },
    { label: 'Licenses', value: licenses.data?.length, icon: ShieldCheck, href: 'licenses' },
    { label: 'Application keys', value: keys.data?.length, icon: KeyRound, href: 'keys' },
    { label: 'Releases', value: releases.data?.length, icon: GitBranch, href: 'releases' },
  ];

  const queryError = [customers, plans, licenses, keys, releases].find((query) => query.isError);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{application?.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{application?.application_type.replace(/_/g, ' ')}</Badge>
            <Badge variant={application?.status === 'active' ? 'default' : 'secondary'}>
              {application?.status}
            </Badge>
          </div>
        </div>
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
          <Link key={label} to={`/applications/${encodeURIComponent(applicationId)}/${href}`}>
            <Card className="transition-colors hover:border-primary/40">
              <CardContent className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm text-muted-foreground">{label}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
                    {value === undefined ? '—' : value}
                  </p>
                </div>
                <Icon className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
};
