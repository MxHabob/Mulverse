import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuthStore } from '@/lib/store';
import {
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { loginUser } from '@mulverse/sdk';
import { extractErrorMessage } from '@/lib/api';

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
        toast.success('Signed in successfully', {
          description: `Welcome back, ${resp.data.user.first_name || resp.data.user.email}!`,
        });
        navigate(from, { replace: true });
      } else if (resp.error) {
        const msg = extractErrorMessage(
          resp.error,
          'Invalid credentials. Please verify your email and password.'
        );
        setAuthError(msg);
        toast.error('Authentication failed', { description: msg });
      } else {
        const msg = 'Authentication failed. Server returned an invalid response.';
        setAuthError(msg);
        toast.error('Authentication failed', { description: msg });
      }
    } catch (err: unknown) {
      const message = extractErrorMessage(err, 'Unable to connect to authentication server.');
      setAuthError(message);
      toast.error('Connection error', { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-background text-foreground flex flex-col justify-between selection:bg-foreground selection:text-background">
      {/* Main Form */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-sm w-full">
          <Card className="bg-card border-border rounded-2xl shadow-xl">
            <CardContent className="p-6 md:p-8 space-y-5">
              <div className="flex items-center justify-between pb-1">
                <span className="text-sm font-semibold text-foreground">Sign In</span>
                <span className="text-[10px] font-mono text-muted-foreground">AUTH</span>
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{authError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>Email Address</span>
                  </label>
                  <Input
                    type="email"
                    required
                    autoComplete="email"
                    autoFocus
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-9 bg-card/60 border-border text-foreground text-xs rounded-lg"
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
                    className="h-9 bg-card/60 border-border text-foreground text-xs font-mono rounded-lg"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-9 gap-1.5 text-xs font-medium rounded-lg cursor-pointer shadow-xs"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Authenticating...</span>
                    </>
                  ) : (
                    <>
                      <span>Continue</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </Button>
              </form>

              <div className="text-center text-[11px] text-muted-foreground pt-3 border-t border-border">
                Have an invitation token?{' '}
                <Link to="/accept-invitation" className="text-foreground underline font-medium hover:text-foreground/80">
                  Accept Invitation
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};
