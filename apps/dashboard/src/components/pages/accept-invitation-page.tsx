import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Building2,
} from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Card, CardContent } from '@mulverse/ui/components/card';
import { acceptInvitation } from '@mulverse/sdk';

export const AcceptInvitationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState('');
  const [userId, setUserId] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const tokenParam = searchParams.get('token');
    const userParam = searchParams.get('user_id');
    if (tokenParam) setToken(tokenParam);
    if (userParam) setUserId(userParam);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!token || !userId) {
      setFormError('Both invitation token and User ID are required');
      return;
    }

    setIsLoading(true);
    try {
      const resp = await acceptInvitation({
        body: {
          token,
          user_id: userId,
        },
      });

      if (resp.error) {
        const errData = resp.error as { message?: string; error?: string };
        setFormError(errData.message || errData.error || 'Failed to accept invitation. Invalid or expired token.');
      } else {
        setIsSuccess(true);
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to connect to server. Please try again.';
      setFormError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-background text-foreground flex flex-col justify-between selection:bg-foreground selection:text-background">
      {/* Header */}
      <header className="h-16 px-6 md:px-12 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2 font-bold tracking-widest text-sm uppercase">
          <span>MULVERSE</span>
          <span className="text-[10px] font-mono text-muted-foreground">[ ONBOARDING ]</span>
        </div>

        <Link to="/login" className="text-xs text-muted-foreground hover:text-foreground">
          Sign In →
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-sm w-full">
          <Card className="bg-card border-border shadow-none">
            <CardContent className="p-6 md:p-8 space-y-6">
              
              {isSuccess ? (
                <div className="text-center py-4 space-y-3">
                  <div className="h-10 w-10 rounded-full bg-muted border border-border flex items-center justify-center mx-auto text-foreground">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-base font-bold text-foreground">Invitation Accepted</h2>
                    <p className="text-xs text-muted-foreground">
                      Your membership has been activated. Redirecting to login...
                    </p>
                  </div>
                  <Button
                    onClick={() => navigate('/login')}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-8"
                  >
                    Proceed to Login
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    <h1 className="text-lg font-bold text-foreground tracking-tight">Accept Invitation</h1>
                    <p className="text-xs text-muted-foreground">
                      Enter your invite token to activate organization access
                    </p>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Invitation Token</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="inv_tok_..."
                        className="bg-muted/40 border-border text-foreground text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>Assigned User ID</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="usr_..."
                        className="bg-muted/40 border-border text-foreground text-xs font-mono"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-9 gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-medium"
                    >
                      {isLoading ? (
                        <span>Validating Token...</span>
                      ) : (
                        <>
                          <span>Activate Account</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </>
                      )}
                    </Button>
                  </form>
                </>
              )}

            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="h-14 px-6 md:px-12 flex items-center justify-between border-t border-border text-xs text-muted-foreground">
        <div>Mulverse Engine &copy; 2026</div>
        <div className="font-mono text-[11px]">[ ONBOARDING ]</div>
      </footer>
    </div>
  );
};
