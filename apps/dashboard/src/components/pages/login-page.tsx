import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '@/lib/store';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { loginUser } from '@mulverse/sdk';

export const LoginPage: React.FC = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } })?.from?.pathname || '/overview';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setAuthError('Please enter your email address');
      return;
    }

    setIsLoading(true);
    try {
      const resp = await loginUser({
        body: {
          email: trimmedEmail,
          password: password || undefined,
        },
      });

      if (resp.data?.session_token && resp.data?.user) {
        setAuth(resp.data.user, resp.data.session_token);
        navigate(from, { replace: true });
      } else if (resp.error) {
        const errorData = resp.error as { message?: string; error?: string };
        setAuthError(errorData.message || errorData.error || 'Invalid credentials. Please verify your email and password.');
      } else {
        setAuthError('Authentication failed. Server returned an invalid response.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to connect to authentication server. Please verify the platform service is running.';
      setAuthError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-background text-foreground flex flex-col justify-between selection:bg-foreground selection:text-background">
      {/* Top Header */}
      <header className="h-16 px-6 md:px-12 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2 font-bold tracking-widest text-sm uppercase">
          <span>MULVERSE</span>
          <span className="text-[10px] font-mono text-muted-foreground">[ CONSOLE ]</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
          <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />
          <span>v0.1.0-dalek</span>
        </div>
      </header>

      {/* Main Form */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-sm w-full">
          <Card className="bg-card border-border shadow-none">
            <CardContent className="p-6 md:p-8 space-y-6">
              <div className="space-y-1">
                <h1 className="text-lg font-bold text-foreground tracking-tight">Sign In</h1>
                <p className="text-xs text-muted-foreground">Enter your verified credentials to access the platform</p>
              </div>

              {authError && (
                <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{authError}</span>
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
                    autoComplete="email"
                    autoFocus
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
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="bg-muted/40 border-border text-foreground text-xs font-mono"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-9 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium cursor-pointer"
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

              <div className="text-center text-[11px] text-muted-foreground pt-2 border-t border-border">
                Have an invitation token?{' '}
                <Link to="/accept-invitation" className="text-foreground underline hover:text-foreground/80">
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
