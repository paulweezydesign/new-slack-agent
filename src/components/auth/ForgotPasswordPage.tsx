'use client';

/**
 * ForgotPasswordPage — Branded password-reset request form
 */

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import AuthLayout from './AuthLayout';
import { Loader2, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (res.ok) {
        setSent(true);
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to send reset email');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title={sent ? 'Check your email' : 'Reset your password'}
      subtitle={
        sent
          ? `We sent a reset link to ${email}`
          : 'Enter your email and we\'ll send a reset link'
      }
    >
      {sent ? (
        <div className="space-y-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FF1493]/10">
            <CheckCircle size={32} className="text-[#FF1493]" />
          </div>
          <p className="text-sm text-zinc-400">
            Didn&apos;t receive the email? Check your spam folder or{' '}
            <button
              onClick={() => { setSent(false); setEmail(''); }}
              className="text-[#FF1493]/80 hover:text-[#FF1493] transition-colors underline"
            >
              try again
            </button>
            .
          </p>
          <Link
            href="/auth/signin"
            className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="reset-email" className="block text-sm font-medium text-zinc-300">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF1493] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#FF1493]/90 hover:shadow-lg hover:shadow-[#FF1493]/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Sending…
              </>
            ) : (
              'Send reset link'
            )}
          </button>

          <p className="text-center">
            <Link
              href="/auth/signin"
              className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
            >
              <ArrowLeft size={14} />
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
