import { DefaultSession } from 'next-auth';
import { UserRole } from '@/lib/models/User';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: UserRole;
      tenantId?: string;
      isEmailVerified: boolean;
    } & DefaultSession['user'];
  }

  interface User {
    id: string;
    role: UserRole;
    tenantId?: string;
    isEmailVerified: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role: UserRole;
    tenantId?: string;
    isEmailVerified: boolean;
  }
}