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
  Sparkles,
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
      title: 'Active Products',
      value: products.length,
      icon: Box,
      description: 'Desktop, SaaS & Services',
      action: () => navigate('/products'),
    },
    {
      title: 'Organizations',
      value: organizations.length,
      icon: Users,
      description: 'Tenants & Enterprises',
      action: () => navigate('/identity'),
    },
    {
      title: 'User Accounts',
      value: users.length,
      icon: Users,
      description: 'Identity accounts & employees',
      action: () => navigate('/identity'),
    },
    {
      title: 'Audit Events',
      value: auditLogs.length,
      icon: History,
      description: 'Immutable compliance events',
      action: () => navigate('/audit'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6 backdrop-blur-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                Mulverse Central License & Product Platform
              </h1>
            </div>
            <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
              Unified enterprise engine for product catalog configuration, cryptographic license issuance, offline Ed25519 seat activations, release channel distribution, and organizational RBAC.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => navigate('/products')}
              className="h-9 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs shadow-lg shadow-primary/20"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Product</span>
            </Button>
            <Button
              onClick={() => navigate('/licenses')}
              variant="outline"
              className="h-9 gap-1.5 border-border bg-muted/60 text-xs hover:bg-muted"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Issue License</span>
            </Button>
          </div>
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
              className="bg-card border-border hover:border-primary/40 transition-all duration-200 cursor-pointer group hover:bg-card/80"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className="p-2 rounded-lg bg-primary/10 border border-primary/20 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground tracking-tight flex items-center justify-between">
                  <span>{stat.value}</span>
                  <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Cryptographic Authority & Live Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Cryptographic Node Summary */}
        <Card className="lg:col-span-1 bg-card border-border">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-primary" />
              <CardTitle className="text-sm font-semibold text-foreground">Cryptographic Authority</CardTitle>
            </div>
            <CardDescription className="text-xs text-muted-foreground">
              Offline seat verification & signed tokens
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3.5 rounded-xl bg-muted/50 border border-border space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Algorithm</span>
                <span className="font-mono text-primary font-medium">Ed25519 (Asymmetric)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Key ID (KID)</span>
                <span className="font-mono text-foreground text-[11px]">
                  {publicKeyInfo ? publicKeyInfo.kid.slice(0, 16) + '...' : 'Auto-Rotating'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Signature Standard</span>
                <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-400 bg-emerald-500/10">
                  Native WebCrypto / dalek
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Zero-network offline validation enabled across desktop and embedded runtimes.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Hardware machine-fingerprint seat binding with configurable offline grace windows.</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: Live Activity Stream */}
        <Card className="lg:col-span-2 bg-card border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-primary" />
                <CardTitle className="text-sm font-semibold text-foreground">Live Platform Activity</CardTitle>
              </div>
              <CardDescription className="text-xs text-muted-foreground">
                Immutable chronological event trail
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/audit')}
              className="text-xs text-primary hover:text-primary/80 h-8"
            >
              View Full Audit →
            </Button>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground text-xs">
                No recent activity recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {auditLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-lg bg-muted/40 border border-border flex items-center justify-between gap-4 text-xs hover:border-primary/30 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary">
                        <History className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{log.action}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-mono">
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
