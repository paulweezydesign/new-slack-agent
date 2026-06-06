import { requireAuthSession } from '@/lib/auth/require-auth-server';

export const dynamic = 'force-dynamic';

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  await requireAuthSession('/client');
  return <>{children}</>;
}
