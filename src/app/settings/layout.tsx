import { requireAuthSession } from '@/lib/auth/require-auth-server';

export const dynamic = 'force-dynamic';

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  await requireAuthSession('/settings');
  return <>{children}</>;
}
