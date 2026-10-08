import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';
import {
  Sparkles,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Server,
  Layers,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Badge } from '@mulverse/ui/components/badge';
import { Card, CardContent } from '@mulverse/ui/components/card';

export const LoginPage: React.FC = () => {
  const { login, isLoading, error } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/overview';

  const [email, setEmail] = useState('admin@mulverse.io');
  const [password, setPassword] = useState('mulverse-secure-2026');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!email) {
      setAuthError('Please enter your email address');
      return;
    }

    const success = await login(email, password);
    if (success) {
      navigate(from, { replace: true });
    }
  };

  const handleQuickFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('mulverse-secure-2026');
  };

  return (
    <div className="min-h-screen w-screen bg-[#090d16] text-slate-100 flex flex-col justify-between antialiased selection:bg-indigo-500 selection:text-white overflow-x-hidden">
      {/* Top Header */}
      <header className="h-16 px-6 md:px-12 flex items-center justify-between border-b border-slate-800/60 bg-slate-950/40 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white">MULVERSE</span>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-indigo-500/40 text-indigo-300 bg-indigo-500/10">
                ENTERPRISE
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="outline" className="text-xs font-mono border-emerald-500/40 text-emerald-400 bg-emerald-500/10 hidden sm:flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Cryptographic Node 8080</span>
          </Badge>
        </div>
      </header>

      {/* Main Split Section */}
      <main className="flex-1 flex items-center justify-center p-6 md:p-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Hero Card */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-medium">
                <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
                <span>Zero-Trust Asymmetric License Engine</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Centralized Control for <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Multi-Tenant</span> Operations
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed max-w-xl">
                Cryptographically sign and distribute product licenses, monitor device seats offline via Ed25519, automate multi-channel binary releases, and manage organizational RBAC policies.
              </p>
            </div>

            {/* Feature Highlights Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <KeyRound className="h-4 w-4 text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-slate-200">Offline Seat Binding</h2>
                  <p className="text-[11px] text-slate-400">Cryptographic machine-level identity validation</p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80 flex items-start gap-3">
                <div className="h-8 w-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center shrink-0">
                  <Layers className="h-4 w-4 text-purple-400" />
                </div>
                <div>
                  <h2 className="text-xs font-semibold text-slate-200">Catalog & Editions</h2>
                  <p className="text-[11px] text-slate-400">Granular tiers, feature flags, and limit quotas</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Login Form Card */}
          <div className="lg:col-span-5">
            <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-2xl shadow-2xl shadow-indigo-950/40">
              <CardContent className="p-6 md:p-8 space-y-6">
                <div className="space-y-1 text-center">
                  <h2 className="text-xl font-bold text-white tracking-tight">Platform Sign In</h2>
                  <p className="text-xs text-slate-400">Enter your credentials to access the central console</p>
                </div>

                {(authError || error) && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>{authError || error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-500" />
                      <span>Work Email</span>
                    </label>
                    <Input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@mulverse.io"
                      className="bg-slate-950/60 border-slate-800 text-slate-200 placeholder:text-slate-600 focus-visible:ring-indigo-500 text-sm"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        <span>Security Password</span>
                      </label>
                      <span className="text-[11px] text-indigo-400 hover:underline cursor-pointer">
                        Forgot?
                      </span>
                    </div>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="bg-slate-950/60 border-slate-800 text-slate-200 placeholder:text-slate-600 focus-visible:ring-indigo-500 text-sm font-mono"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-10 gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium shadow-lg shadow-indigo-500/25 transition-all"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 animate-spin" />
                        <span>Authenticating...</span>
                      </span>
                    ) : (
                      <>
                        <span>Enter Platform Console</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>

                {/* Quick Presets */}
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <span className="text-[10px] text-slate-400 uppercase font-semibold tracking-wider block text-center">
                    Quick Demo Presets
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickFill('admin@mulverse.io')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950/40 border border-slate-800 hover:border-slate-700 text-left text-xs transition-colors"
                    >
                      <div className="font-semibold text-slate-300">Root Admin</div>
                      <div className="text-[10px] text-slate-400">admin@mulverse.io</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickFill('lead@orbis-edu.com')}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-950/40 border border-slate-800 hover:border-slate-700 text-left text-xs transition-colors"
                    >
                      <div className="font-semibold text-slate-300">Tenant Lead</div>
                      <div className="text-[10px] text-slate-400">lead@orbis-edu.com</div>
                    </button>
                  </div>
                </div>

                <div className="text-center text-[11px] text-slate-400">
                  Received an organization invite?{' '}
                  <Link to="/accept-invitation" className="text-indigo-400 hover:underline">
                    Accept Invitation
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-14 px-6 md:px-12 flex items-center justify-between border-t border-slate-800/60 text-xs text-slate-400 bg-slate-950/40">
        <div>Mulverse Enterprise License Engine &copy; 2026</div>
        <div className="flex items-center gap-4 font-mono text-[11px]">
          <span>v0.1.0-dalek</span>
          <span>Ed25519 Asymmetric</span>
        </div>
      </footer>
    </div>
  );
};
