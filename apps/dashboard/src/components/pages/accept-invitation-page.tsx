import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/auth-context';
import {
  Sparkles,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  UserCheck,
  Building2,
  Mail,
} from 'lucide-react';
import { Button } from '@mulverse/ui/components/button';
import { Input } from '@mulverse/ui/components/input';
import { Badge } from '@mulverse/ui/components/badge';
import { Card, CardContent } from '@mulverse/ui/components/card';

export const AcceptInvitationPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { acceptInvitation, isLoading, error } = useAuth();

  const [token, setToken] = useState('');
  const [userId, setUserId] = useState('');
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

    const success = await acceptInvitation(token, userId);
    if (success) {
      setIsSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 2500);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-[#090d16] text-slate-100 flex flex-col justify-between antialiased selection:bg-indigo-500 selection:text-white">
      {/* Header */}
      <header className="h-16 px-6 md:px-12 flex items-center justify-between border-b border-slate-800/60 bg-slate-950/40 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/20 ring-1 ring-white/20">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white">MULVERSE</span>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 border-indigo-500/40 text-indigo-300 bg-indigo-500/10">
                ONBOARDING
              </Badge>
            </div>
          </div>
        </div>

        <Link to="/login" className="text-xs text-indigo-400 hover:text-indigo-300">
          Back to Login
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <Card className="bg-slate-900/60 border-slate-800 backdrop-blur-2xl shadow-2xl shadow-indigo-950/40">
            <CardContent className="p-6 md:p-8 space-y-6">
              
              {isSuccess ? (
                <div className="text-center py-6 space-y-4">
                  <div className="h-14 w-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold text-white">Invitation Accepted!</h2>
                    <p className="text-xs text-slate-400">
                      Your membership has been activated successfully. Redirecting you to sign in...
                    </p>
                  </div>
                  <Button
                    onClick={() => navigate('/login')}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-xs h-9"
                  >
                    Proceed to Login Now
                  </Button>
                </div>
              ) : (
                <>
                  <div className="space-y-1 text-center">
                    <div className="h-12 w-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto text-indigo-400 mb-3">
                      <UserCheck className="h-6 w-6" />
                    </div>
                    <h2 className="text-xl font-bold text-white tracking-tight">Join Organization</h2>
                    <p className="text-xs text-slate-400">
                      Accept your invitation token to activate enterprise workspace access
                    </p>
                  </div>

                  {(formError || error) && (
                    <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                      <span>{formError || error}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                        <span>Invitation Token</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={token}
                        onChange={(e) => setToken(e.target.value)}
                        placeholder="inv_tok_xxxxxxxxxxxx"
                        className="bg-slate-950/60 border-slate-800 text-slate-200 placeholder:text-slate-600 focus-visible:ring-indigo-500 text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-500" />
                        <span>Assigned User ID</span>
                      </label>
                      <Input
                        type="text"
                        required
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="usr_01jk98..."
                        className="bg-slate-950/60 border-slate-800 text-slate-200 placeholder:text-slate-600 focus-visible:ring-indigo-500 text-xs font-mono"
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-10 gap-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium shadow-lg shadow-indigo-500/25"
                    >
                      {isLoading ? (
                        <span className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 animate-spin" />
                          <span>Verifying Token...</span>
                        </span>
                      ) : (
                        <>
                          <span>Accept & Activate Account</span>
                          <ArrowRight className="h-4 w-4" />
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
      <footer className="h-14 px-6 md:px-12 flex items-center justify-between border-t border-slate-800/60 text-xs text-slate-400 bg-slate-950/40">
        <div>Mulverse Identity Verification &copy; 2026</div>
        <div className="font-mono text-[11px]">Zero-Trust Membership Onboarding</div>
      </footer>
    </div>
  );
};
