import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  ShieldCheck,
  Users,
  Lock,
  Plus,
  KeyRound,
  Activity,
  Layers,
} from 'lucide-react';
import {
  useProductsQuery,
  useOrganizationsQuery,
  useUsersQuery,
  useAuditQuery,
  usePublicKeyQuery,
  useOrganizationProductsQuery,
  useLicensesByOrgQuery,
} from '@/lib/queries';
import { usePlatformStore } from '@/lib/store';
import { openSheet } from '@/lib/sheets';
import { Card, CardContent, CardHeader } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';
import { Tabs, TabsList, TabsTrigger } from '@mulverse/ui/components/tabs';
import { MetricCard, ModernAreaChart, DonutChart, type DataPoint, type DonutSegment } from '@/components/charts';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: auditLogs = [] } = useAuditQuery();
  const { data: publicKeyInfo = null, isSuccess: isBackendConnected } = usePublicKeyQuery();
  const { selectedOrgId } = usePlatformStore();
  const currentOrganization = organizations.find((organization) => organization.id === selectedOrgId) ?? null;
  const currentOrgId = currentOrganization?.id ?? null;
  const { data: organizationProducts = [] } = useOrganizationProductsQuery(currentOrgId);
  const { data: organizationLicenses = [] } = useLicensesByOrgQuery(currentOrgId);
  const organizationAuditLogs = useMemo(
    () => currentOrgId
      ? auditLogs.filter((log) => log.organization_id === currentOrgId)
      : auditLogs,
    [auditLogs, currentOrgId],
  );

  const [activeMetricTab, setActiveMetricTab] = useState<'audit_events' | 'resource_activity'>('audit_events');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d' | 'all'>('7d');

  // Compute real time-series chart data strictly from real auditLogs
  const chartData: DataPoint[] = useMemo(() => {
    if (organizationAuditLogs.length === 0) return [];

    const now = new Date();
    const cutoff = new Date();
    if (timeRange === '24h') cutoff.setHours(now.getHours() - 24);
    else if (timeRange === '7d') cutoff.setDate(now.getDate() - 7);
    else if (timeRange === '30d') cutoff.setDate(now.getDate() - 30);
    else cutoff.setTime(0);

    const filtered = organizationAuditLogs.filter((log) => new Date(log.timestamp) >= cutoff);

    // Group logs by time bucket
    const bucketMap: Record<string, number> = {};

    if (timeRange === '24h') {
      // 24 one-hour buckets
      for (let i = 23; i >= 0; i--) {
        const d = new Date(now);
        d.setHours(now.getHours() - i);
        const key = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        bucketMap[key] = 0;
      }
      filtered.forEach((log) => {
        const d = new Date(log.timestamp);
        const key = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (bucketMap[key] !== undefined) bucketMap[key]++;
      });
    } else {
      // Daily buckets
      const days = timeRange === '7d' ? 7 : timeRange === '30d' ? 30 : Math.min(60, Math.max(7, Math.ceil((now.getTime() - cutoff.getTime()) / (1000 * 3600 * 24))));
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
        bucketMap[key] = 0;
      }
      filtered.forEach((log) => {
        const d = new Date(log.timestamp);
        const key = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
        if (bucketMap[key] !== undefined) bucketMap[key]++;
      });
    }

    return Object.entries(bucketMap).map(([date, count]) => ({
      date,
      label: date,
      value: count,
    }));
  }, [organizationAuditLogs, timeRange]);

  // Compute real Product Types distribution segments
  const productTypeSegments: DonutSegment[] = useMemo(() => {
    if (products.length === 0) return [];
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      const type = p.product_type || 'unspecified';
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
  }, [products]);

  // Compute real Audit Resource Types distribution segments
  const auditResourceSegments: DonutSegment[] = useMemo(() => {
    if (organizationAuditLogs.length === 0) return [];
    const counts: Record<string, number> = {};
    organizationAuditLogs.forEach((log) => {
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
  }, [organizationAuditLogs]);

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Badge variant="outline" className="text-[10px] font-mono border-border gap-1.5 px-2 py-0.5">
            <span className={`h-1.5 w-1.5 rounded-full ${isBackendConnected ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            {isBackendConnected ? 'LIVE' : 'STANDBY'}
          </Badge>
          {publicKeyInfo && (
            <span className="text-[11px] font-mono text-muted-foreground hidden sm:inline">
              KID: {publicKeyInfo.kid.slice(0, 10)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => openSheet('create-product')}
            size="sm"
            className="h-8 gap-1.5 text-xs rounded-lg font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Product</span>
          </Button>
          <Button
            onClick={() => openSheet('issue-license')}
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
            <span>License</span>
          </Button>
          <Button
            onClick={() => openSheet('generate-key')}
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs border-border bg-card/60 hover:bg-muted rounded-lg"
          >
            <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Key</span>
          </Button>
        </div>
      </div>

      {/* Metric Cards (Strictly Real Data, No Fake Values) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3">
        <MetricCard
          title="Products"
          value={products.length}
          subtitle={`${products.length} active in catalog`}
          colorVar="var(--chart-1)"
          icon={Box}
          onClick={() => navigate('/products')}
        />
        <MetricCard
          title="Organizations"
          value={organizations.length}
          subtitle={`${organizations.length} registered tenants`}
          colorVar="var(--chart-2)"
          icon={Users}
          onClick={() => navigate('/organizations')}
        />
        <MetricCard
          title="Product Deployments"
          value={currentOrganization ? organizationProducts.length : '—'}
          subtitle={currentOrganization?.name ?? 'Choose an organization to inspect deployments'}
          colorVar="var(--chart-3)"
          icon={Box}
          onClick={() => navigate('/organizations/products')}
        />
        <MetricCard
          title="Active Licenses"
          value={currentOrganization
            ? organizationLicenses.filter((license) => license.status === 'active').length
            : '—'}
          subtitle={currentOrganization?.name ?? 'Choose an organization to inspect licenses'}
          colorVar="var(--chart-4)"
          icon={ShieldCheck}
          onClick={() => navigate('/licenses')}
        />
        <MetricCard
          title="Identities & Users"
          value={users.length}
          subtitle={`${users.length} user accounts`}
          colorVar="var(--chart-5)"
          icon={Users}
          onClick={() => navigate('/organizations/users')}
        />
        <MetricCard
          title="Audit Records"
          value={organizationAuditLogs.length}
          subtitle={currentOrganization ? `${currentOrganization.name} events` : `${auditLogs.length} platform events`}
          colorVar="var(--chart-1)"
          icon={Activity}
          onClick={() => navigate('/audit')}
        />
      </div>

      {/* Main Interactive Time-Series Analytics Hub */}
      <Card className="bg-card border-border rounded-xl">
        <CardHeader className="p-4 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Tabs
              value={activeMetricTab}
              onValueChange={(val) => setActiveMetricTab(val as any)}
              className="w-auto"
            >
              <TabsList className="bg-muted/40 border border-border p-0.5 rounded-lg h-8">
                <TabsTrigger value="audit_events" className="text-xs rounded-md px-3 h-7 data-[state=active]:bg-card">
                  Audit Telemetry
                </TabsTrigger>
                <TabsTrigger value="resource_activity" className="text-xs rounded-md px-3 h-7 data-[state=active]:bg-card">
                  Event Volume
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            {(['24h', '7d', '30d', 'all'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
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
          <ModernAreaChart
            data={chartData}
            metricLabel="Audit Events"
            colorVar="var(--chart-1)"
            height={220}
          />
        </CardContent>
      </Card>

      {/* Distribution & Breakdown Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Product Type Breakdown Donut */}
        <Card className="bg-card border-border rounded-xl">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">Product Types</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">Catalog</span>
            </div>
          </CardHeader>
          <CardContent className="p-4">
            <DonutChart
              segments={productTypeSegments}
              centerLabel="Products"
              size={120}
              thickness={12}
            />
          </CardContent>
        </Card>

        {/* Audit Resource Types Breakdown Donut */}
        <Card className="bg-card border-border rounded-xl">
          <CardHeader className="p-4 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-semibold text-foreground">Audit Resource Breakdown</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground">
                {currentOrganization?.name ?? 'Platform'}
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
        </Card>

        {/* Authority Node Cryptographic Status & Telemetry */}
        <Card className="bg-card border-border rounded-xl md:col-span-2 lg:col-span-1">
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
        </Card>
      </div>
    </div>
  );
};
