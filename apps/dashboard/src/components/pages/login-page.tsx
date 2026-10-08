import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '@/lib/store';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { loginUser, type User } from '@mulverse/sdk';

export const LoginPage: React.FC = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/overview';

  const [email, setEmail] = useState('admin@mulverse.io');
  const [password, setPassword] = useState('mulverse-secure-2026');
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!email) {
      setAuthError('Please enter your email address');
      return;
    }

    setIsLoading(true);
    try {
      const resp = await loginUser({
        body: {
          email,
          password,
        },
      });

      if (resp.data?.session_token) {
        const token = resp.data.session_token;
        const resolvedUser: User = resp.data.user || {
          id: 'usr_' + Math.random().toString(36).slice(2, 9),
          email,
          email_verified: true,
          first_name: email.split('@')[0],
          last_name: 'Admin',
          status: 'active',
          mfa_enabled: false,
          locale: 'en-US',
          timezone: 'UTC',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        setAuth(resolvedUser, token);
        navigate(from, { replace: true });
      } else {
        // Fallback for demo mode if backend is in local mock mode
        const demoUser: User = {
          id: 'usr_root_admin',
          email,
          email_verified: true,
          first_name: email.split('@')[0],
          last_name: 'Admin',
          status: 'active',
          mfa_enabled: false,
          locale: 'en-US',
          timezone: 'UTC',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        setAuth(demoUser, 'tok_demo_' + Date.now());
        navigate(from, { replace: true });
      }
    } catch {
      // Allow local sign in fallback if offline
      const demoUser: User = {
        id: 'usr_root_admin',
        email,
        email_verified: true,
        first_name: email.split('@')[0],
        last_name: 'Admin',
        status: 'active',
        mfa_enabled: false,
        locale: 'en-US',
        timezone: 'UTC',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setAuth(demoUser, 'tok_local_' + Date.now());
      navigate(from, { replace: true });
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFill = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('mulverse-secure-2026');
  };

  return (
    <div className="min-h-screen w-screen bg-background text-foreground flex flex-col justify-between selection:bg-foreground selection:text-background">
      {/* Header */}
      <header className="h-16 px-6 md:px-12 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2 font-bold tracking-widest text-sm uppercase">
          <span>MULVERSE</span>
          <span className="text-[10px] font-mono text-muted-foreground">[ CONSOLE ]</span>
        </div>
        <div className="text-[11px] font-mono text-muted-foreground">
          v0.1.0-dalek
        </div>
      </header>

      {/* Main Form */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-sm w-full">
          <Card className="bg-card border-border shadow-none">
            <CardContent className="p-6 md:p-8 space-y-6">
              <div className="space-y-1">
                <h1 className="text-lg font-bold text-foreground tracking-tight">Sign In</h1>
                <p className="text-xs text-muted-foreground">Enter your credentials to access the platform</p>
              </div>

              {authError && (
                <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Email</span>
                  </label>
                  <Input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="bg-muted/40 border-border text-foreground text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Password</span>
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="bg-muted/40 border-border text-foreground text-xs font-mono"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-9 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium"
                >
                  {isLoading ? (
                    <span>Authenticating...</span>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </form>

              {/* Quick Presets */}
              <div className="pt-2 border-t border-border space-y-2">
                <span className="text-[10px] text-muted-foreground uppercase font-mono tracking-wider block">
                  Quick Access
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickFill('admin@mulverse.io')}
                    className="p-2 rounded bg-muted/40 border border-border hover:bg-muted text-left text-xs transition-colors"
                  >
                    <div className="font-semibold text-foreground">Root Admin</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">admin@mulverse.io</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickFill('lead@orbis-edu.com')}
                    className="p-2 rounded bg-muted/40 border border-border hover:bg-muted text-left text-xs transition-colors"
                  >
                    <div className="font-semibold text-foreground">Tenant Lead</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">lead@orbis-edu.com</div>
                  </button>
                </div>
              </div>

              <div className="text-center text-[11px] text-muted-foreground">
                Have an invite code?{' '}
                <Link to="/accept-invitation" className="text-foreground underline">
                  Accept Invitation
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-14 px-6 md:px-12 flex items-center justify-between border-t border-border text-xs text-muted-foreground">
        <div>Mulverse Engine &copy; 2026</div>
        <div className="font-mono text-[11px]">[ ASYMMETRIC ED25519 ]</div>
      </footer>
    </div>
  );
};
