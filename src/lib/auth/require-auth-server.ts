import { getToken } from 'next-auth/jwt';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

function redirectToSignIn(callbackUrl: string, reason: 'missing' | 'invalid_jwt') {
  const qs = new URLSearchParams({ callbackUrl });
  if (reason === 'invalid_jwt') {
    qs.set('error', 'SessionInvalid');
  }
  redirect(`/auth/signin?${qs.toString()}`);
}

/** Cookie names used by next-auth for the encrypted JWT session */
function hasNextAuthSessionCookie(
  all: { name: string; value: string }[],
): boolean {
  return all.some(
    (c) =>
      c.name === 'next-auth.session-token' ||
      c.name.startsWith('next-auth.session-token.') ||
      c.name === '__Secure-next-auth.session-token' ||
      c.name.startsWith('__Secure-next-auth.session-token.'),
  );
}

/**
 * Server-only guard for App Router layouts/pages.
 *
 * Uses `getToken` (JWT layer) instead of `getServerSession`. If the session
 * cookie cannot be decrypted (wrong `NEXTAUTH_SECRET`, rotated secret, stale
 * cookie), `getToken` returns `null` **without** throwing and **without**
 * emitting NextAuth’s noisy `[JWT_SESSION_ERROR] decryption operation failed`
 * log — unlike `getServerSession`, which logs that error to the console.
 */
export async function requireAuthSession(callbackUrl: string): Promise<void> {
  const secret = process.env.NEXTAUTH_SECRET;
  const cookieStore = await cookies();

  const token = await getToken({
    req: {
      cookies: cookieStore,
      headers: new Headers(),
    } as unknown as Parameters<typeof getToken>[0]['req'],
    secret,
  });

  const sub = typeof token?.sub === 'string' ? token.sub : '';
  if (!sub) {
    const staleCookie = hasNextAuthSessionCookie(cookieStore.getAll());
    redirectToSignIn(callbackUrl, staleCookie ? 'invalid_jwt' : 'missing');
  }
}
