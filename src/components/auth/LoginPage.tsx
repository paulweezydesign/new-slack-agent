'use client';

/**
 * LoginPage — Branded sign-in form
 *
 * Credentials + optional OAuth. Uses the deeppink brand accent.
 * Integrates with next-auth signIn() under the hood.
 */

import { useState, useEffect, type FormEvent } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthLayout from './AuthLayout';
import { Eye, EyeOff, Loader2, Github, Mail } from 'lucide-react';

// Map next-auth error codes to friendly messages
const AUTH_ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: 'Invalid email or password',
  SessionInvalid: 'Your session expired. Please sign in again.',
  AccessDenied: 'You do not have permission to access that page.',
  Configuration: 'Authentication is not configured correctly. Contact support.',
  NetworkError: 'We could not reach the sign-in server. Check your connection and try again.',
  AccountLocked: 'Account temporarily locked due to too many failed attempts.',
  Default: 'Something went wrong. Please try again.',
};

/**
 * Distinguish a network-level failure (fetch threw, browser is offline)
 * from a credentials failure (server returned an error code).
 */
function classifyError(err: unknown): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'NetworkError';
  }
  if (err instanceof TypeError && /fetch|network/i.test(err.message)) {
    return 'NetworkError';
  }
  return 'Default';
}

export default function LoginPage() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams?.get('callbackUrl') ?? '/dashboard';
  const errorParam = searchParams?.get('error');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Surface errors coming back from middleware / NextAuth via querystring
  useEffect(() => {
    if (errorParam) {
      setError(AUTH_ERROR_MESSAGES[errorParam] ?? AUTH_ERROR_MESSAGES.Default!);
    }
  }, [errorParam]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (!result) {
        setError(AUTH_ERROR_MESSAGES.Default!);
        return;
      }

      if (result.error) {
        setError(AUTH_ERROR_MESSAGES[result.error] ?? result.error);
        return;
      }

      if (result.ok) {
        // Pick destination: role-based first, fall back to callbackUrl, then /dashboard.
        const session = await getSession();
        const role = (session?.user as Record<string, unknown> | undefined)?.role as
          | string
          | undefined;

        const destination = role === 'client' ? '/client' : callbackUrl;

        // CRITICAL: use a full navigation (not router.push) so the freshly-set
        // session cookie is sent on the next request. router.push reuses the
        // existing RSC cache which can miss the new cookie on the first hop,
        // causing middleware to bounce the user back to /auth/signin.
        window.location.assign(destination);
      }
    } catch (err) {
      console.error('[LoginPage] signIn failed:', err);
      const code = classifyError(err);
      setError(AUTH_ERROR_MESSAGES[code] ?? AUTH_ERROR_MESSAGES.Default!);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = (provider: string) => {
    signIn(provider, { callbackUrl });
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your AgencyOS account"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Error banner — role=alert so SR announces immediately */}
        {error && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="email" className="block text-sm font-medium text-zinc-300">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            aria-invalid={error ? 'true' : undefined}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
          />
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium text-zinc-300">
              Password
            </label>
            <Link
              href="/auth/forgot-password"
              className="text-xs text-[#FF1493]/80 hover:text-[#FF1493] transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 pr-10 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors focus-visible:outline-none focus-visible:text-white"
            >
              {showPassword ? (
                <EyeOff size={16} aria-hidden="true" />
              ) : (
                <Eye size={16} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          aria-busy={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF1493] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#FF1493]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>

        {/* Divider */}
        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-800" />
          </div>
          <div className="relative flex justify-center">
            <span className="bg-[#0D0D0D] px-3 text-xs text-zinc-600">
              or continue with
            </span>
          </div>
        </div>

        {/* OAuth buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => handleOAuth('github')}
            className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            <Github size={16} />
            GitHub
          </button>
          <button
            type="button"
            onClick={() => handleOAuth('google')}
            className="flex items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:bg-zinc-800 hover:text-white"
          >
            <Mail size={16} />
            Google
          </button>
        </div>

        {/* Sign up link */}
        <p className="text-center text-sm text-zinc-500">
          Don&apos;t have an account?{' '}
          <Link
            href="/auth/signup"
            className="font-medium text-[#FF1493]/80 hover:text-[#FF1493] transition-colors"
          >
            Create one
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
