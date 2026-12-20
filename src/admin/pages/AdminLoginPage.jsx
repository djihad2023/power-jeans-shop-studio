import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from '@/lib/router-compat';
import { Lock, Eye, EyeOff, ArrowLeft, Loader2, AlertCircle, MailCheck } from 'lucide-react';
import { resolveAssetUrl } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminLoginPage() {
  const { login, requestAccess, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('signin');
  const [sentTo, setSentTo] = useState('');

  const from = location.state?.from || '/admin';

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, navigate, from]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Enter both your email address and password.');
      return;
    }

    if (mode === 'setup') {
      if (password.length < 8) {
        setError('Choose a password of at least 8 characters.');
        return;
      }
      try {
        setSubmitting(true);
        await requestAccess(email.trim(), password);
        setSentTo(email.trim());
        setPassword('');
        setMode('signin');
      } catch (err) {
        setError(err.message || 'We could not start the setup.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      setSubmitting(true);
      await login(email.trim(), password);
      showToast('Welcome back to Power Jeans Admin.');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-amber-500/50 bg-black shadow-lg">
            <img
              src={resolveAssetUrl('/images/power-logo.jpg')}
              alt="Power Jeans logo"
              className="h-full w-full object-cover"
            />
          </div>
          <h1 className="mt-4 text-xl font-bold tracking-wide text-white">
            Power Jeans Admin Console
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Authorized staff only · Jijel Store Management
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          {sentTo && (
            <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-100">
              <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                We sent a verification link to {sentTo}. Open it to confirm your email, then sign in
                here with the password you just chose.
              </span>
            </div>
          )}
          {error && (
            <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="admin-email" className="block text-xs font-medium text-slate-300">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@powerjeans.dz"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-medium text-slate-300">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={showPwd ? 'text' : 'password'}
                autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'setup' ? 'Choose a new password (8+ characters)' : 'Enter your password'}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-hidden"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                aria-label={showPwd ? 'Hide password' : 'Show password'}
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-60"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
            {submitting
              ? mode === 'setup'
                ? 'Sending Link…'
                : 'Signing In…'
              : mode === 'setup'
                ? 'Send Verification Link'
                : 'Sign In to Dashboard'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setError('');
            setMode((m) => (m === 'setup' ? 'signin' : 'setup'));
          }}
          className="mt-4 w-full text-center text-xs font-medium text-amber-400 transition hover:text-amber-300"
        >
          {mode === 'setup'
            ? 'Already set up? Sign in'
            : 'First time here? Verify your email and choose a password'}
        </button>

        <div className="mt-6 border-t border-slate-800 pt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-amber-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Return to Customer Storefront
          </Link>
        </div>
      </div>

      <p className="mt-6 max-w-md text-center text-[11px] text-slate-500">
        Access is limited to staff emails registered for this store. Passwords from the previous
        system no longer apply — verify your email once and choose a new one.
      </p>
    </div>
  );
}
