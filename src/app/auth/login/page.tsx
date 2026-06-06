'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Redirects /auth/login → /auth/signin (canonical path) */
export default function LoginRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/auth/signin');
  }, [router]);
  return null;
}
