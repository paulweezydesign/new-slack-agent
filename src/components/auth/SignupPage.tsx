'use client';

/**
 * SignupPage — Branded registration form
 *
 * Role selection, password strength indicator, terms acceptance.
 * Posts to /api/auth/register, then redirects to sign-in.
 */

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import AuthLayout from './AuthLayout';
import { Eye, EyeOff, Loader2, Check, X } from 'lucide-react';
import { getSignupRoles } from '@/lib/auth/roles';

const signupRoles = getSignupRoles();

// Password strength rules
const passwordRules = [
  { label: 'At least 8 characters', test: (pw: string) => pw.length >= 8 },
  { label: 'One uppercase letter', test: (pw: string) => /[A-Z]/.test(pw) },
  { label: 'One lowercase letter', test: (pw: string) => /[a-z]/.test(pw) },
  { label: 'One number', test: (pw: string) => /\d/.test(pw) },
  { label: 'One special character', test: (pw: string) => /[!@#$%^&*(),.?":{}|<>]/.test(pw) },
];

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'client' as string,
    tenantId: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const update = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const passwordStrength = passwordRules.filter((r) => r.test(form.password)).length;
  const strengthPercent = (passwordStrength / passwordRules.length) * 100;
  const strengthColor =
    strengthPercent <= 40
      ? 'bg-red-500'
      : strengthPercent <= 60
        ? 'bg-yellow-500'
        : strengthPercent <= 80
          ? 'bg-blue-500'
          : 'bg-emerald-500';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (passwordStrength < 3) {
      setError('Password is too weak — satisfy at least 3 rules');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
          name: form.name,
          role: form.role,
          tenantId: form.tenantId || undefined,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess('Account created! Redirecting to sign in…');
        setTimeout(() => router.push('/auth/signin'), 1500);
      } else {
        const detail =
          Array.isArray(data.details) ? ` (${data.details.join(', ')})` : '';
        setError((data.error || 'Registration failed') + detail);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Get started with AgencyOS in seconds"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Error / success banners */}
        {error && (
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}
        {success && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
            {success}
          </div>
        )}

        {/* Name */}
        <div className="space-y-1.5">
          <label htmlFor="name" className="block text-sm font-medium text-zinc-300">
            Full name
          </label>
          <input
            id="name"
            type="text"
            required
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Paul Montag"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
          />
        </div>

        {/* Email */}
        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="block text-sm font-medium text-zinc-300">
            Email
          </label>
          <input
            id="signup-email"
            type="email"
            required
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="you@company.com"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
          />
        </div>

        {/* Role selector */}
        <div className="space-y-1.5">
          <label htmlFor="role" className="block text-sm font-medium text-zinc-300">
            Role
          </label>
          <select
            id="role"
            value={form.role}
            onChange={(e) => update('role', e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
          >
            {signupRoles.map((r) => (
              <option key={r.name} value={r.name}>
                {r.label} — {r.description}
              </option>
            ))}
          </select>
        </div>

        {/* Password */}
        <div className="space-y-1.5">
          <label htmlFor="signup-password" className="block text-sm font-medium text-zinc-300">
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              required
              value={form.password}
              onChange={(e) => update('password', e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 pr-10 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {/* Strength bar */}
          {form.password && (
            <div className="space-y-2 pt-1">
              <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${strengthColor}`}
                  style={{ width: `${strengthPercent}%` }}
                />
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                {passwordRules.map((rule) => {
                  const passes = rule.test(form.password);
                  return (
                    <span
                      key={rule.label}
                      className={`flex items-center gap-1.5 text-[11px] ${passes ? 'text-emerald-400' : 'text-zinc-600'}`}
                    >
                      {passes ? <Check size={12} /> : <X size={12} />}
                      {rule.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Confirm password */}
        <div className="space-y-1.5">
          <label htmlFor="confirm-password" className="block text-sm font-medium text-zinc-300">
            Confirm password
          </label>
          <input
            id="confirm-password"
            type="password"
            required
            value={form.confirmPassword}
            onChange={(e) => update('confirmPassword', e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/80 px-4 py-2.5 text-sm text-white placeholder-zinc-600 outline-none transition-colors focus:border-[#FF1493]/60 focus:ring-1 focus:ring-[#FF1493]/30"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FF1493] px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#FF1493]/90 hover:shadow-lg hover:shadow-[#FF1493]/20 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>

        {/* Sign in link */}
        <p className="text-center text-sm text-zinc-500">
          Already have an account?{' '}
          <Link
            href="/auth/signin"
            className="font-medium text-[#FF1493]/80 hover:text-[#FF1493] transition-colors"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
