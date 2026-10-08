import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Building2,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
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
        const msg = errData.message || errData.error || 'Failed to accept invitation. Invalid or expired token.';
        setFormError(msg);
        toast.error('Invitation activation failed', { description: msg });
      } else {
        setIsSuccess(true);
        toast.success('Invitation accepted successfully!', {
          description: 'Your membership is now active. Redirecting to login...',
        });
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to connect to server. Please try again.';
      setFormError(message);
      toast.error('Connection error', { description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-background text-foreground flex flex-col justify-between selection:bg-foreground selection:text-background">
      {/* Header */}
      <header className="h-16 px-6 md:px-12 flex items-center justify-between border-b border-border bg-card/30 backdrop-blur-xs">
        <Link to="/login" className="text-xs text-muted-foreground hover:text-foreground font-medium">
          Sign In →
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-sm w-full">
          <Card className="bg-card border-border rounded-2xl shadow-xl">
            <CardContent className="p-6 md:p-8 space-y-6">
              
              {isSuccess ? (
                <div className="text-center py-3 space-y-2">
                  <div className="h-10 w-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto text-emerald-500">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="text-xs font-semibold text-foreground">Invitation Accepted</div>
                  <Button
                    onClick={() => navigate('/login')}
                    className="w-full text-xs h-8 rounded-lg"
                  >
                    Proceed to Login
                  </Button>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between pb-1">
                    <span className="text-sm font-semibold text-foreground">Accept Invitation</span>
                    <span className="text-[10px] font-mono text-muted-foreground">INVITE</span>
                  </div>

                  {formError && (
                    <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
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
                        className="h-9 bg-card/60 border-border text-foreground text-xs font-mono rounded-lg"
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
                        className="h-9 bg-card/60 border-border text-foreground text-xs font-mono rounded-lg"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-9 gap-1.5 text-xs font-medium rounded-lg"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Validating Token...</span>
                        </>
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
    </div>
  );
};
