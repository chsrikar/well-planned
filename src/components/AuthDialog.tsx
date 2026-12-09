import { useEffect, useState, type FormEvent } from 'react';
import { Cloud, Mail, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const [mode, setMode] = useState<'signin' | 'signup' | 'magic'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setMessage(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const configured = isSupabaseConfigured() && supabase !== null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Enter your email address.');
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === 'magic') {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: { emailRedirectTo: window.location.origin },
        });
        if (otpError) throw otpError;
        setMessage('Magic sign-in link sent — check your inbox.');
      } else if (mode === 'signup') {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setLoading(false);
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          onClose();
        } else {
          setMessage('Account created — check your email to confirm.');
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInError) throw signInError;
        onClose();
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Could not complete sign in.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-[2px] md:items-center md:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        className="w-full max-w-md rounded-t-[20px] border border-border bg-surface-solid p-5 shadow-2xl md:rounded-[20px] md:p-6"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                color: 'var(--accent-primary)',
              }}
            >
              <Cloud className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2
              id="auth-dialog-title"
              className="font-serif text-xl font-medium text-text-primary"
            >
              Cloud sync
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-muted hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!configured ? (
          <div className="space-y-3 rounded-inner border border-border bg-bg/70 p-4 text-xs leading-relaxed text-text-secondary">
            <p className="font-medium text-text-primary">
              Supabase environment variables are not set yet.
            </p>
            <p>
              Burrow is running safely in local-only mode. To enable Postgres
              persistence &amp; multi-device sync:
            </p>
            <ol className="list-decimal space-y-1 pl-4">
              <li>
                Run <code className="font-medium">supabase/migrations/001_burrow_schema.sql</code> in your Supabase SQL Editor.
              </li>
              <li>
                Copy <code className="font-medium">.env.example</code> to{' '}
                <code className="font-medium">.env</code> and fill in{' '}
                <code className="font-medium">VITE_SUPABASE_URL</code> and{' '}
                <code className="font-medium">VITE_SUPABASE_ANON_KEY</code>.
              </li>
              <li>Restart the dev server.</li>
            </ol>
          </div>
        ) : (
          <>
            <p className="mb-4 text-xs leading-relaxed text-text-secondary">
              Sign in with Supabase to back up your days, tasks, rituals, and
              notes and sync across devices.
            </p>

            <div
              role="tablist"
              className="mb-4 grid grid-cols-3 rounded-inner border border-border bg-bg p-1 text-xs"
            >
              {(
                [
                  { id: 'signin', label: 'Sign in' },
                  { id: 'signup', label: 'Create' },
                  { id: 'magic', label: 'Magic link' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.id}
                  onClick={() => {
                    setMode(tab.id);
                    setError(null);
                    setMessage(null);
                  }}
                  className={`rounded-lg py-1.5 font-medium transition-colors ${
                    mode === tab.id
                      ? 'bg-surface-solid text-text-primary shadow-sm'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1 block text-xs font-medium text-text-secondary"
                >
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-inner border border-border bg-bg px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary/60"
                />
              </div>

              {mode !== 'magic' && (
                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1 block text-xs font-medium text-text-secondary"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-inner border border-border bg-bg px-3.5 py-2 text-sm text-text-primary placeholder:text-text-secondary/60"
                  />
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="rounded-inner px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--danger-soft)',
                    color: 'var(--danger)',
                  }}
                >
                  {error}
                </p>
              )}

              {message && (
                <p
                  role="status"
                  className="rounded-inner px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent-primary-soft)',
                    color: 'var(--cat-focus-text)',
                  }}
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="burrow-btn-primary inline-flex w-full items-center justify-center gap-2 py-2.5 text-sm font-medium disabled:opacity-50"
              >
                {mode === 'magic' && (
                  <Mail className="h-4 w-4" aria-hidden="true" />
                )}
                {loading
                  ? 'Working...'
                  : mode === 'magic'
                    ? 'Send magic link'
                    : mode === 'signup'
                      ? 'Create account'
                      : 'Sign in'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
