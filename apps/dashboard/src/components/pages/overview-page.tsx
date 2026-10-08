import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  ShieldCheck,
  Users,
  History,
  Lock,
  ArrowUpRight,
  Plus,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  useProductsQuery,
  useOrganizationsQuery,
  useUsersQuery,
  useAuditQuery,
  usePublicKeyQuery,
} from '@/lib/queries';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: products = [] } = useProductsQuery();
  const { data: organizations = [] } = useOrganizationsQuery();
  const { data: users = [] } = useUsersQuery();
  const { data: auditLogs = [] } = useAuditQuery();
  const { data: publicKeyInfo = null } = usePublicKeyQuery();

  const stats = [
    {
      title: 'Products & Services',
      value: products.length,
      icon: Box,
      description: 'Catalog models & editions',
      action: () => navigate('/products'),
    },
    {
      title: 'Organizations',
      value: organizations.length,
      icon: Users,
      description: 'Tenants & enterprise accounts',
      action: () => navigate('/identity'),
    },
    {
      title: 'Active Users',
      value: users.length,
      icon: Users,
      description: 'Central identity accounts',
      action: () => navigate('/identity'),
    },
    {
      title: 'Audit Logs',
      value: auditLogs.length,
      icon: History,
      description: 'Immutable security events',
      action: () => navigate('/audit'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border">
        <div>
          <h1 className="text-lg font-bold tracking-tight text-foreground">
            Platform Overview
          </h1>
          <p className="text-xs text-muted-foreground font-mono">
            [ SYSTEM ENGINE STATUS: READY ]
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => navigate('/products')}
            size="sm"
            className="h-8 gap-1.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Product</span>
          </Button>
          <Button
            onClick={() => navigate('/licenses')}
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs border-border bg-card hover:bg-muted"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Issue License</span>
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card
              key={i}
              onClick={stat.action}
              className="bg-card border-border hover:border-muted-foreground/30 transition-all cursor-pointer group"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className="p-1.5 rounded-md bg-muted text-muted-foreground">
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground font-mono tracking-tight flex items-center justify-between">
                  <span>{stat.value}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Cryptographic Authority & Live Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Cryptographic Authority Summary */}
        <Card className="lg:col-span-1 bg-card border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <CardTitle className="text-sm font-semibold text-foreground">Cryptographic Authority</CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Ed25519 signing engine & offline seat verification
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3.5 rounded-md bg-muted/40 border border-border space-y-2 font-mono">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-sans">Algorithm</span>
                <span className="text-foreground">Ed25519</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-sans">Active Key ID</span>
                <span className="text-foreground text-[11px]">
                  {publicKeyInfo ? publicKeyInfo.kid.slice(0, 14) + '...' : 'Standby'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-sans">Engine Standard</span>
                <Badge variant="outline" className="text-[10px] border-border text-foreground">
                  WebCrypto Native
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-foreground shrink-0 mt-0.5" />
                <span>Zero-network offline validation enabled for desktop and embedded clients.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-foreground shrink-0 mt-0.5" />
                <span>Hardware machine-fingerprint seat binding with configurable offline windows.</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Live Activity Stream */}
        <Card className="lg:col-span-2 bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-sm font-semibold text-foreground">Platform Activity Stream</CardTitle>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Recent immutable audit log events
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/audit')}
              className="text-xs text-muted-foreground hover:text-foreground h-8"
            >
              View Full Audit →
            </Button>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-xs font-mono">
                [ NO EVENTS RECORDED ]
              </div>
            ) : (
              <div className="space-y-2">
                {auditLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-md bg-muted/30 border border-border flex items-center justify-between gap-4 text-xs hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-md bg-muted border border-border flex items-center justify-center shrink-0 text-muted-foreground font-mono text-[10px]">
                        LOG
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{log.action}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted-foreground/10 text-muted-foreground font-mono">
                            {log.resource_type}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground truncate max-w-md">
                          {log.details || `Modified ${log.resource_type} ${log.resource_id}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-[11px] text-muted-foreground font-mono shrink-0 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
