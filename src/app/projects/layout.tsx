import { requireAuthSession } from '@/lib/auth/require-auth-server';

export const dynamic = 'force-dynamic';

export default async function ProjectsLayout({ children }: { children: React.ReactNode }) {
  await requireAuthSession('/projects');
  return <>{children}</>;
}
