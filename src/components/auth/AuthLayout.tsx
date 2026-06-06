'use client';

/**
 * AuthLayout — Shared layout for all authentication pages
 *
 * Split-screen design: left panel with branding, right panel
 * with the auth form. Mobile-first — form-only on small screens.
 * Uses the PW Design brand: black / white / deeppink.
 */

import { type ReactNode } from 'react';
import Link from 'next/link';

interface AuthLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
}

export default function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen">
      {/* ── Left: Brand panel (hidden on mobile) ────────────── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-black items-center justify-center">
        {/* Gradient mesh background */}
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-br from-black via-zinc-950 to-black" />
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-[#FF1493]/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-0 w-72 h-72 bg-[#FF1493]/10 rounded-full blur-[100px]" />
        </div>

        <div className="relative z-10 max-w-md px-12 text-center">
          {/* Logo mark */}
          <div className="mx-auto mb-8 flex h-16 w-16 items-center justify-center bg-[#FF1493] text-white font-black text-2xl tracking-tighter">
            A
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white mb-4">
            AGENCYOS
          </h2>
          <p className="text-zinc-400 text-sm leading-relaxed mb-8">
            Your next project deserves 8&nbsp;agents, not 8&nbsp;meetings.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-2">
            {['RBAC', 'JWT Auth', 'OAuth 2.0', 'Session Mgmt', 'MFA Ready'].map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-zinc-400"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Form panel ───────────────────────────────── */}
      <div className="flex w-full lg:w-1/2 flex-col items-center justify-center bg-[#0D0D0D] px-6 py-12 sm:px-12">
        {/* Mobile logo */}
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center bg-[#FF1493] text-white font-black text-lg">
            A
          </div>
          <span className="font-bold text-lg tracking-wide text-white">AGENCYOS</span>
        </div>

        <div className="w-full max-w-md space-y-8">
          {/* Heading */}
          <div className="text-center lg:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm text-zinc-400">{subtitle}</p>
            )}
          </div>

          {/* Form content */}
          {children}

          {/* Footer */}
          <p className="text-center text-xs text-zinc-600">
            Powered by{' '}
            <Link
              href="https://github.com/paulweezydesign/add-auth"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#FF1493]/70 hover:text-[#FF1493] transition-colors"
            >
              @paulweezydesign/add-auth
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
