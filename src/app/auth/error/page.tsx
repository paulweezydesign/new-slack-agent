'use client';

/**
 * /auth/error — NextAuth error page
 *
 * NextAuth redirects here (via `pages.error` in authOptions) when an
 * authentication-level failure occurs (e.g. Configuration, AccessDenied,
 * Verification). Without this route, those failures 404 silently.
 *
 * NextAuth error codes:
 *   https://next-auth.js.org/configuration/pages#error-page
 */

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import AuthLayout from '@/components/auth/AuthLayout';
import { AlertTriangle, ArrowLeft } from 'lucide-react';

const ERROR_DETAILS: Record<string, { title: string; message: string }> = {
  Configuration: {
    title: 'Server configuration error',
    message:
      'NextAuth is missing required configuration (usually NEXTAUTH_SECRET or NEXTAUTH_URL). Check your environment variables.',
  },
  AccessDenied: {
    title: 'Access denied',
    message: 'You do not have permission to sign in to this account.',
  },
  Verification: {
    title: 'Verification link expired',
    message:
      'The sign-in link is no longer valid. It may have expired or been used already. Request a new one to continue.',
  },
  CredentialsSignin: {
    title: 'Invalid credentials',
    message: 'The email or password you entered is incorrect. Try again.',
  },
  SessionRequired: {
    title: 'Sign-in required',
    message: 'You need to be signed in to access that page.',
  },
  Default: {
    title: 'Something went wrong',
    message: 'An unexpected authentication error occurred. Please try again.',
  },
};

function ErrorContent() {
  const params = useSearchParams();
  const code = params?.get('error') ?? 'Default';
  const detail = ERROR_DETAILS[code] ?? ERROR_DETAILS.Default!;

  return (
    <AuthLayout title={detail.title} subtitle={`Error code: ${code}`}>
      <div className="space-y-6">
        <div className="flex items-start gap-3 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <p>{detail.message}</p>
        </div>

        <Link
          href="/auth/signin"
          className="inline-flex items-center gap-2 rounded-lg bg-[#FF1493] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#FF1493]/90 hover:shadow-lg hover:shadow-[#FF1493]/20"
        >
          <ArrowLeft size={16} />
          Back to sign in
        </Link>
      </div>
    </AuthLayout>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={null}>
      <ErrorContent />
    </Suspense>
  );
}
