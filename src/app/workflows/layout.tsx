import { requireAuthSession } from '@/lib/auth/require-auth-server';

export const dynamic = 'force-dynamic';

export default async function WorkflowsLayout({ children }: { children: React.ReactNode }) {
  await requireAuthSession('/workflows');
  return <>{children}</>;
}
