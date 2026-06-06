import type { Metadata } from 'next';
import { requireAuthSession } from '@/lib/auth/require-auth-server';

export const metadata: Metadata = {
  title: 'Dashboard — AgencyOS',
};

/** Do not statically cache authenticated shell — always verify session server-side */
export const dynamic = 'force-dynamic';

/**
 * Dashboard route group layout.
 *
 * Server session check (with root middleware) ensures only signed-in users
 * reach AgencyOS dashboard routes.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuthSession('/dashboard');
  return <>{children}</>;
}
