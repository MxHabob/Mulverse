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
import { usePlatform } from '../../context/platform-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@mulverse/ui/components/card';
import { Button } from '@mulverse/ui/components/button';
import { Badge } from '@mulverse/ui/components/badge';

export const OverviewPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    products,
    organizations,
    users,
    auditLogs,
    publicKeyInfo,
  } = usePlatform();

  const stats = [
    {
      title: 'Active Products',
      value: products.length,
      icon: Box,
      description: 'Desktop, SaaS & Services',
      gradient: 'from-blue-500/20 to-cyan-500/10 border-blue-500/30 text-blue-400',
      action: () => navigate('/products'),
    },
    {
      title: 'Organizations',
      value: organizations.length,
      icon: Users,
      description: 'Tenants & Enterprises',
      gradient: 'from-purple-500/20 to-indigo-500/10 border-purple-500/30 text-purple-400',
      action: () => navigate('/identity'),
    },
    {
      title: 'User Accounts',
      value: users.length,
      icon: Users,
      description: 'Identity accounts & employees',
      gradient: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400',
      action: () => navigate('/identity'),
    },
    {
      title: 'Audit Events',
      value: auditLogs.length,
      icon: History,
      description: 'Immutable compliance events',
      gradient: 'from-amber-500/20 to-orange-500/10 border-amber-500/30 text-amber-400',
      action: () => navigate('/audit'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900/60 p-6 backdrop-blur-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              <h1 className="text-xl font-bold tracking-tight text-white">
                Mulverse Central License & Product Platform
              </h1>
            </div>
            <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
              Unified enterprise engine for product catalog configuration, cryptographic license issuance, offline Ed25519 seat activations, release channel distribution, and organizational RBAC.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => navigate('/products')}
              className="h-9 gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs shadow-lg shadow-indigo-500/25"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Product</span>
            </Button>
            <Button
              onClick={() => navigate('/licenses')}
              variant="outline"
              className="h-9 gap-1.5 border-slate-700 bg-slate-900/60 text-xs hover:bg-slate-800"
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
              className="bg-slate-900/40 border-slate-800/80 hover:border-slate-700 transition-all duration-200 cursor-pointer group hover:bg-slate-900/60"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-xs font-medium text-slate-400">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-lg border ${stat.gradient}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white tracking-tight flex items-center justify-between">
                  <span>{stat.value}</span>
                  <ArrowUpRight className="h-4 w-4 text-slate-600 group-hover:text-slate-300 transition-colors" />
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{stat.description}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Cryptographic Architecture Card & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Cryptographic & Architecture Security Summary */}
        <Card className="lg:col-span-1 bg-slate-900/40 border-slate-800/80">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-cyan-400" />
              <CardTitle className="text-sm font-semibold text-white">Cryptographic Authority</CardTitle>
            </div>
            <CardDescription className="text-xs text-slate-400">
              Offline seat verification & signed tokens
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Algorithm</span>
                <span className="font-mono text-cyan-300 font-medium">Ed25519 (Asymmetric)</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Key ID (KID)</span>
                <span className="font-mono text-slate-300 text-[11px]">
                  {publicKeyInfo ? publicKeyInfo.kid.slice(0, 16) + '...' : 'Auto-Rotating'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Signature Standard</span>
                <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-400 bg-emerald-500/10">
                  Native WebCrypto / dalek
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-xs text-slate-400 leading-relaxed">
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

        {/* Right: Live Audit & System Stream */}
        <Card className="lg:col-span-2 bg-slate-900/40 border-slate-800/80">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-indigo-400" />
                <CardTitle className="text-sm font-semibold text-white">Live Platform Activity</CardTitle>
              </div>
              <CardDescription className="text-xs text-slate-400">
                Immutable chronological event trail
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/audit')}
              className="text-xs text-indigo-400 hover:text-indigo-300 h-8"
            >
              View Full Audit →
            </Button>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                No recent activity recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {auditLogs.slice(0, 5).map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-lg bg-slate-950/40 border border-slate-800/60 flex items-center justify-between gap-4 text-xs hover:border-slate-700 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-7 w-7 rounded-md bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                        <History className="h-3.5 w-3.5 text-indigo-400" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-200">{log.action}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">
                            {log.resource_type}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate max-w-md">
                          {log.details || `Modified ${log.resource_type} ${log.resource_id}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono shrink-0 flex items-center gap-1">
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
