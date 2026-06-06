// @ts-nocheck
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { MongoDBAdapter } from '@auth/mongodb-adapter';
import { MongoClient } from 'mongodb';
import { User, type IUser } from '@/lib/models/User';
import connectToDatabase from '@/lib/mongodb';
import { mfaService } from '@/lib/security/mfa';

const mongoUri = process.env.MONGODB_URI;
const nextAuthSecret = process.env.NEXTAUTH_SECRET;

// Fail loud in production so a missing secret can never silently break
// session signing (which manifests as "login redirects to nowhere").
if (!nextAuthSecret && process.env.NODE_ENV === 'production') {
  throw new Error(
    '[authOptions] NEXTAUTH_SECRET is required in production. Generate one with `openssl rand -base64 32`.',
  );
}
if (!nextAuthSecret && process.env.NODE_ENV !== 'production') {
  console.warn(
    '[authOptions] NEXTAUTH_SECRET is not set. NextAuth will use an ephemeral dev secret — sessions WILL break on server restart. Add it to .env.local.',
  );
}

/**
 * Build the MongoDB client promise once at module load. Attaching a
 * dangling `.catch()` to the promise is REQUIRED — without it, an initial
 * connect failure (IP not whitelisted, bad creds, etc.) surfaces as a Node
 * `unhandledRejection` on every request, spamming logs and risking a dev
 * server crash. The catch handler only "marks the rejection as handled";
 * the MongoDB adapter still awaits the original promise per-call and will
 * still see the underlying error.
 */
const mongoClientPromise: Promise<MongoClient> | undefined = mongoUri
  ? new MongoClient(mongoUri).connect()
  : undefined;

mongoClientPromise?.catch((err) => {
  const reason = err instanceof Error ? err.message : String(err);
  console.error(
    '[authOptions] MongoDB initial connect failed. Check MONGODB_URI, Atlas Network Access (IP allowlist), and credentials. Reason:',
    reason,
  );
});

export const authOptions: NextAuthOptions = {
  // Explicit secret — passed to both jwt sign/verify and getToken().
  // Without this, session cookies issued by signIn() get rejected by
  // middleware's getToken() and users get bounced back to /auth/signin.
  secret: nextAuthSecret,
  ...(mongoClientPromise
    ? {
        adapter: MongoDBAdapter(mongoClientPromise),
      }
    : {}),
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { 
          label: 'Email', 
          type: 'email',
          placeholder: 'your@email.com'
        },
        password: { 
          label: 'Password', 
          type: 'password' 
        },
        mfaToken: {
          label: 'MFA Token',
          type: 'text',
          placeholder: 'Enter MFA code (optional)'
        },
        mfaMethod: {
          label: 'MFA Method',
          type: 'text',
          placeholder: 'totp, sms, email, backup_codes'
        },
        challengeId: {
          label: 'Challenge ID',
          type: 'text',
          placeholder: 'For SMS/Email challenges'
        }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password required');
        }

        try {
          await connectToDatabase();
          
          // Find user with password field included
          const user = await User.findOne({ 
            email: credentials.email.toLowerCase() 
          }).select('+password');

          if (!user) {
            throw new Error('Invalid credentials');
          }

          // Check if account is locked
          if (user.isLocked()) {
            throw new Error('Account temporarily locked due to too many failed login attempts');
          }

          // Check if account is active
          if (!user.isActive) {
            throw new Error('Account is deactivated. Please contact support.');
          }

          // Verify password
          const isValidPassword = await user.comparePassword(credentials.password);
          
          if (!isValidPassword) {
            // Increment login attempts
            await user.incLoginAttempts();
            throw new Error('Invalid credentials');
          }

          // Reset login attempts on successful login
          if (user.loginAttempts > 0) {
            await user.resetLoginAttempts();
          }

          // Check if MFA is required
          const isMFAEnabled = await mfaService.isMFAEnabled(user._id.toString());
          
          if (isMFAEnabled) {
            // If MFA is enabled, validate MFA token
            const mfaToken = credentials.mfaToken;
            const mfaMethod = credentials.mfaMethod;
            const challengeId = credentials.challengeId;
            
            if (!mfaToken || !mfaMethod) {
              throw new Error('MFA_REQUIRED');
            }
            
            const mfaVerification = await mfaService.verifyMFA(
              user._id.toString(),
              mfaToken,
              mfaMethod as any,
              challengeId
            );
            
            if (!mfaVerification.isValid) {
              throw new Error('Invalid MFA token');
            }
          }

          // Update last login
          await user.updateOne({ lastLogin: new Date() });

          // Return user object for session
          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            role: user.role,
            tenantId: user.tenantId,
            isEmailVerified: user.isEmailVerified,
          };
        } catch (error) {
          console.error('Authentication error:', error);
          throw new Error(error instanceof Error ? error.message : 'Authentication failed');
        }
      }
    })
  ],
  session: {
    strategy: 'jwt',
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  callbacks: {
    async jwt({ token, user }) {
      // Include user info in JWT token
      if (user) {
        token.role = user.role;
        token.tenantId = user.tenantId;
        token.isEmailVerified = user.isEmailVerified;
      }
      return token;
    },
    async session({ session, token }) {
      // Include additional user info in session
      if (token) {
        session.user.id = token.sub!;
        session.user.role = token.role as IUser['role'];
        session.user.tenantId = typeof token.tenantId === 'string' ? token.tenantId : '';
        session.user.isEmailVerified = Boolean(token.isEmailVerified);
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // 1. No url -> home
      if (!url) return baseUrl;

      // 2. Relative path -> resolve against baseUrl ("/dashboard")
      if (url.startsWith('/')) return `${baseUrl}${url}`;

      // 3. Same-origin absolute URL -> allow it
      try {
        const parsed = new URL(url);
        if (parsed.origin === baseUrl) return url;
      } catch {
        // Malformed url -> fall through to safe default
      }

      // 4. External / unknown origin -> bounce to baseUrl (open-redirect guard)
      return baseUrl;
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  events: {
    async signIn({ user, account, profile, isNewUser }) {
      console.log(`User ${user.email} signed in`);
    },
    async signOut({ session, token }) {
      console.log(`User signed out`);
    },
    async createUser({ user }) {
      console.log(`New user created: ${user.email}`);
    },
  },
  /**
   * Wrong/stale session cookies (e.g. after NEXTAUTH_SECRET rotation) make NextAuth
   * log JWT_SESSION_ERROR on every getServerSession — very noisy in dev / React overlay.
   * Invalid sessions are already handled (401 / redirect); no need to spam the console.
   */
  logger: {
    error(code, ...message) {
      if (code === 'JWT_SESSION_ERROR') return;
      console.error('[next-auth]', code, ...message);
    },
    warn(code, ...message) {
      console.warn('[next-auth]', code, ...message);
    },
    debug(code, ...message) {
      if (process.env.NEXTAUTH_DEBUG === 'true') {
        console.debug('[next-auth]', code, ...message);
      }
    },
  },
  /** Verbose NextAuth internal logs — enable with NEXTAUTH_DEBUG=true only */
  debug: process.env.NEXTAUTH_DEBUG === 'true',
};
