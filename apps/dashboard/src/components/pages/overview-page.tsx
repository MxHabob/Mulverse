import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  ShieldCheck,
  Users,
  Lock,
  Plus,
  Activity,
  Layers,
  ArrowUpRight,
  Building2,
} from 'lucide-react';
import {
  useApplicationsQuery,
  useCustomersQuery,
  useUsersQuery,
  useAuditQuery,
  usePublicKeyQuery,
  useCustomerApplicationsQuery,
  useLicensesByCustomerQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { canAccess, useAccessContextQuery } from '@/lib/access';
import { openSheet } from '@/lib/sheets';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { MetricCard, ModernAreaChart, DonutChart, type DataPoint, type DonutSegment } from '@/components/charts';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: access } = useAccessContextQuery();
  const canReadApplications = canAccess(access, 'applications:read');
  const canReadCustomers = canAccess(access, 'customers:read');
  const canReadUsers = canAccess(access, 'users:read');
  const canReadAudit = canAccess(access, 'audit:read');
  const canReadLicenses = canAccess(access, 'licenses:read');
  const canReadDeployments = canAccess(access, 'deployments:read');
  const applicationsQuery = useApplicationsQuery(canReadApplications);
  const customersQuery = useCustomersQuery(canReadCustomers);
  const usersQuery = useUsersQuery(canReadUsers);
  const auditQuery = useAuditQuery(canReadAudit);
  const publicKeyQuery = usePublicKeyQuery();
  const { data: applications = [] } = applicationsQuery;
  const { data: customers = [] } = customersQuery;
  const { data: users = [] } = usersQuery;
  const { data: auditLogs = [] } = auditQuery;
  const { data: publicKeyInfo = null } = publicKeyQuery;
  const isBackendConnected = publicKeyQuery.isSuccess && !publicKeyQuery.isError;
  const { selectedCustomerId } = usePlatformStore();
  const currentCustomer = customers.find((customer) => customer.id === selectedCustomerId) ?? null;
  const currentCustomerId = currentCustomer?.id ?? null;
  const customerApplicationsQuery = useCustomerApplicationsQuery(currentCustomerId, canReadDeployments);
  const customerLicensesQuery = useLicensesByCustomerQuery(currentCustomerId, canReadLicenses);
  const { data: customerApplications = [] } = customerApplicationsQuery;
  const { data: customerLicenses = [] } = customerLicensesQuery;
  const customerAuditLogs = useMemo(
    () => currentCustomerId
      ? auditLogs.filter((log) => log.customer_id === currentCustomerId)
      : auditLogs,
    [auditLogs, currentCustomerId],
  );

  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d');

  const chartData: DataPoint[] = useMemo(() => {
    if (customerAuditLogs.length === 0) return [];

    const now = new Date();
    const cutoff = new Date();
    if (timeRange === '24h') cutoff.setHours(now.getHours() - 24);
    else cutoff.setDate(now.getDate() - (timeRange === '7d' ? 6 : 29));
    if (timeRange !== '24h') cutoff.setHours(0, 0, 0, 0);

    const bucketMap: Record<string, { label: string; count: number }> = {};
    if (timeRange === '24h') {
      for (let i = 23; i >= 0; i--) {
        const d = new Date(now);
        d.setMinutes(0, 0, 0);
        d.setHours(d.getHours() - i);
        const key = d.toISOString();
        bucketMap[key] = {
          label: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          count: 0,
        };
      }
    } else {
      const days = timeRange === '7d' ? 7 : 30;
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        d.setDate(now.getDate() - i);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        bucketMap[key] = {
          label: d.toLocaleDateString([], { month: 'short', day: 'numeric' }),
          count: 0,
        };
      }
    }

    customerAuditLogs.forEach((log) => {
      const timestamp = new Date(log.timestamp);
      if (!Number.isFinite(timestamp.getTime()) || timestamp < cutoff || timestamp > now) return;
      const key = timeRange === '24h'
        ? new Date(timestamp.setMinutes(0, 0, 0)).toISOString()
        : `${timestamp.getFullYear()}-${timestamp.getMonth()}-${timestamp.getDate()}`;
      if (bucketMap[key]) bucketMap[key].count++;
    });

    return Object.entries(bucketMap).map(([date, bucket]) => ({
      date,
      label: bucket.label,
      value: bucket.count,
    }));
  }, [customerAuditLogs, timeRange]);

  const applicationTypeSegments: DonutSegment[] = useMemo(() => {
    if (applications.length === 0) return [];
    const counts: Record<string, number> = {};
    applications.forEach((application) => {
      const type = application.application_type || 'unspecified';
      counts[type] = (counts[type] || 0) + 1;
    });

    const colors = [
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
      'var(--chart-5)',
      'var(--primary)',
    ];

    return Object.entries(counts).map(([type, count], idx) => ({
      label: type.replace(/_/g, ' '),
      value: count,
      colorVar: colors[idx % colors.length],
    }));
  }, [applications]);

  const auditResourceSegments: DonutSegment[] = useMemo(() => {
    if (customerAuditLogs.length === 0) return [];
    const counts: Record<string, number> = {};
    customerAuditLogs.forEach((log) => {
      const r = log.resource_type || 'other';
      counts[r] = (counts[r] || 0) + 1;
    });

    const colors = [
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
      'var(--chart-5)',
    ];

    return Object.entries(counts).map(([res, count], idx) => ({
      label: res,
      value: count,
      colorVar: colors[idx % colors.length],
    }));
  }, [customerAuditLogs]);

  const dashboardQueries = [
    applicationsQuery,
    customersQuery,
    usersQuery,
    auditQuery,
    publicKeyQuery,
    customerApplicationsQuery,
    customerLicensesQuery,
  ];
  const failedQueries = dashboardQueries.filter((query) => query.isError);
  const recentEvents = [...customerAuditLogs]
    .sort((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">Overview</h1>
            <Badge variant="outline" className="gap-1.5 rounded-full border-border bg-card/60 px-2.5 py-1 text-[10px] font-medium">
              <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500' : publicKeyQuery.isError ? 'bg-destructive' : 'bg-amber-500'}`} />
              {isBackendConnected ? 'Authority online' : publicKeyQuery.isError ? 'Authority offline' : 'Connecting'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Manage application licensing, customer access, and signing operations from one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canAccess(access, 'applications:write') && (
            <Button
              onClick={() => openSheet('create-application')}
              size="sm"
              className="h-9 gap-1.5 rounded-lg text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New application</span>
            </Button>
          )}
          {canAccess(access, 'licenses:write') && (
            <Button
              onClick={() => openSheet('issue-license', {
                applicationId: usePlatformStore.getState().selectedApplicationId ?? undefined,
                customerId: currentCustomerId ?? undefined,
              })}
              variant="outline"
              size="sm"
              className="h-9 gap-1.5 rounded-lg border-border bg-card/60 text-xs hover:bg-muted"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
              <span>Issue license</span>
            </Button>
          )}
        </div>
      </header>

      {failedQueries.length > 0 && (
        <Card role="alert" className="border-destructive/30 bg-destructive/[0.04]">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">Some dashboard data could not be loaded.</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {failedQueries[0].error instanceof Error
                  ? failedQueries[0].error.message
                  : 'Check your connection and try again.'}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => {
                void Promise.all(failedQueries.map((query) => query.refetch()));
              }}
            >
              Retry failed requests
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {canReadApplications && <MetricCard
          title="Applications"
          value={applicationsQuery.isLoading ? '…' : applicationsQuery.isError ? '—' : applications.length}
          subtitle="Applications in catalog"
          colorVar="var(--chart-1)"
          icon={Box}
          onClick={() => navigate('/applications')}
        />}
        {canReadCustomers && <MetricCard
          title="Customers"
          value={customersQuery.isLoading ? '…' : customersQuery.isError ? '—' : customers.length}
          subtitle="Customers using Mulverse applications"
          colorVar="var(--chart-2)"
          icon={Building2}
          onClick={() => navigate('/customers')}
        />}
        {canReadDeployments && <MetricCard
          title="Applications enabled for customer"
          value={!currentCustomer || customerApplicationsQuery.isError
            ? '—'
            : customerApplicationsQuery.isLoading
              ? '…'
              : customerApplications.length}
          subtitle={currentCustomer?.name ?? 'Select a customer to inspect attached applications'}
          colorVar="var(--chart-3)"
          icon={Box}
          onClick={() => navigate('/customers/applications')}
        />}
        {canReadLicenses && <MetricCard
          title="Active Licenses"
          value={!currentCustomer
            ? '—'
            : customerLicensesQuery.isError
              ? '—'
            : customerLicensesQuery.isLoading
              ? '…'
              : customerLicenses.filter((license) => license.status === 'active').length}
          subtitle={currentCustomer?.name ?? 'Select a customer to inspect licenses'}
          colorVar="var(--chart-4)"
          icon={ShieldCheck}
          onClick={() => navigate('/licenses')}
        />}
        {canReadUsers && <MetricCard
          title="Platform users"
          value={usersQuery.isLoading ? '…' : usersQuery.isError ? '—' : users.length}
          subtitle="Most recent 50 accounts"
          colorVar="var(--chart-5)"
          icon={Users}
          onClick={() => navigate('/access/users')}
        />}
        {canReadAudit && <MetricCard
          title="Recent audit events"
          value={auditQuery.isLoading ? '…' : auditQuery.isError ? '—' : customerAuditLogs.length}
          subtitle={currentCustomer ? `${currentCustomer.name} · latest 50 events` : 'Latest 50 platform events'}
          colorVar="var(--chart-1)"
          icon={Activity}
          onClick={() => navigate('/audit')}
        />}
      </div>

      {canReadAudit && <Card className="bg-card border-border rounded-xl">
        <CardHeader className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Audit activity</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {currentCustomer ? `Events for ${currentCustomer.name}` : 'Platform-wide events'} · based on the latest 50 records
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            {(['24h', '7d', '30d'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                aria-pressed={timeRange === r}
                className={`rounded-md px-2.5 py-1 text-[11px] font-mono transition-colors ${
                  timeRange === r
                    ? 'bg-primary/10 text-primary font-semibold border border-primary/20'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/30'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-4 pt-6">
          {auditQuery.isLoading ? (
            <div role="status" className="flex h-48 items-center justify-center text-xs text-muted-foreground">
              Loading recent audit events…
            </div>
          ) : (
            <ModernAreaChart data={chartData} metricLabel="Audit events" colorVar="var(--chart-1)" height={220} />
          )}
        </CardContent>
      </Card>}

      {canReadAudit && <Card className="overflow-hidden rounded-xl border-border bg-card">
        <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Recent activity</h2>
            <p className="mt-1 text-xs text-muted-foreground">Latest changes recorded by the platform</p>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => navigate('/audit')} className="gap-1.5 text-xs">
            View audit trail <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {auditQuery.isLoading ? (
            <p role="status" className="p-5 text-xs text-muted-foreground">Loading recent activity…</p>
          ) : recentEvents.length === 0 ? (
            <p className="p-5 text-xs text-muted-foreground">
              {auditQuery.isError ? 'Recent activity is unavailable until the audit service reconnects.' : 'No activity has been recorded yet.'}
            </p>
          ) : recentEvents.map((event) => (
            <div key={event.id} className="flex min-w-0 items-center gap-3 px-4 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/30 text-muted-foreground">
                <Activity className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">{event.action}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {event.resource_type} · {event.actor_type || 'system'}
                </p>
              </div>
              <time className="shrink-0 text-[10px] text-muted-foreground">
                {new Date(event.timestamp).toLocaleString()}
              </time>
            </div>
          ))}
        </CardContent>
      </Card>}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Application Type Breakdown Donut */}
        {canReadApplications && <Card className="bg-card border-border rounded-xl">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">Application Types</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">Catalog</span>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <DonutChart
              segments={applicationTypeSegments}
              centerLabel="Applications"
              size={120}
              thickness={12}
            />
          </CardContent>
        </Card>}

        {/* Audit Resource Types Breakdown Donut */}
        {canReadAudit && <Card className="bg-card border-border rounded-xl">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">Audit Resource Breakdown</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                {currentCustomer?.name ?? 'Platform'}
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <DonutChart
              segments={auditResourceSegments}
              centerLabel="Events"
              size={120}
              thickness={12}
            />
          </CardContent>
        </Card>}

        {/* Authority Node Cryptographic Status & Telemetry */}
        {canAccess(access, 'signing:read') && <Card className="bg-card border-border rounded-xl md:col-span-2 lg:col-span-1">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Lock className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">Authority Node</span>
              </div>
              <span className={`text-[10px] font-mono ${isBackendConnected ? 'text-emerald-500' : 'text-amber-500'}`}>
                {isBackendConnected ? 'SECURE' : 'STANDBY'}
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-2.5 text-xs font-mono">
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border">
              <span className="text-muted-foreground font-sans">Algorithm</span>
              <span className="text-foreground font-bold">Ed25519</span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border">
              <span className="text-muted-foreground font-sans">Key ID</span>
              <span className="text-foreground text-[11px] truncate max-w-[130px]">
                {publicKeyInfo ? publicKeyInfo.kid : 'Standby'}
              </span>
            </div>
            <div className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border">
              <span className="text-muted-foreground font-sans">Recent Events</span>
              <button
                onClick={() => navigate('/audit')}
                className="text-primary hover:underline text-[11px]"
              >
                {auditLogs.length} logged →
              </button>
            </div>
          </CardContent>
        </Card>}
      </div>
    </div>
  );
};
