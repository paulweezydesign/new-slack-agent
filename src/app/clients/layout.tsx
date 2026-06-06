import { requireAuthSession } from '@/lib/auth/require-auth-server';

export const dynamic = 'force-dynamic';

export default async function ClientsLayout({ children }: { children: React.ReactNode }) {
  await requireAuthSession('/clients');
  return <>{children}</>;
}
