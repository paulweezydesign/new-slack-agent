import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import { UserRole } from '@/lib/models/User';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  tenantId?: string;
  isEmailVerified: boolean;
}

export interface AuthenticatedRequest extends NextRequest {
  user: AuthenticatedUser;
}

export interface OptionallyAuthenticatedRequest extends NextRequest {
  user?: AuthenticatedUser;
}

export interface MiddlewareOptions {
  requireAuth?: boolean;
  requiredRoles?: UserRole[];
  requireEmailVerification?: boolean;
  allowSameUserOrRole?: UserRole[];
}

type AuthedHandler<TArgs extends unknown[] = []> = (
  req: AuthenticatedRequest,
  ...args: TArgs
) => Promise<NextResponse>;

type OptionalAuthedHandler<TArgs extends unknown[] = []> = (
  req: OptionallyAuthenticatedRequest,
  ...args: TArgs
) => Promise<NextResponse>;

/**
 * Authentication middleware for API routes
 * Validates JWT tokens and checks user permissions
 */
export function withAuth(
  handler: AuthedHandler,
  options?: MiddlewareOptions
) : (req: NextRequest) => Promise<NextResponse>;
export function withAuth<TArgs extends unknown[]>(
  handler: AuthedHandler<TArgs>,
  options?: MiddlewareOptions
): (req: NextRequest, ...args: TArgs) => Promise<NextResponse>;
export function withAuth<TArgs extends unknown[]>(
  handler: AuthedHandler<TArgs>,
  options: MiddlewareOptions = {}
) {
  return async (req: NextRequest, ...args: TArgs): Promise<NextResponse> => {
    const {
      requireAuth = true,
      requiredRoles = [],
      requireEmailVerification = false,
      allowSameUserOrRole = []
    } = options;

    try {
      // Get JWT token from request
      const token = await getToken({
        req,
        secret: process.env.NEXTAUTH_SECRET,
      });

      // Check if authentication is required
      if (requireAuth && !token) {
        return NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        );
      }

      // If user is authenticated, add user info to request
      if (token) {
        const authenticatedReq = req as AuthenticatedRequest;
        authenticatedReq.user = {
          id: token.sub!,
          email: token.email ?? '',
          name: token.name ?? token.email ?? 'Unknown user',
          role: token.role as UserRole,
          tenantId: typeof token.tenantId === 'string' ? token.tenantId : undefined,
          isEmailVerified: Boolean(token.isEmailVerified),
        };

        // Check email verification requirement
        if (requireEmailVerification && !token.isEmailVerified) {
          return NextResponse.json(
            { error: 'Email verification required' },
            { status: 403 }
          );
        }

        // Check role-based access
        if (requiredRoles.length > 0) {
          const userRole = token.role as UserRole;
          const hasRequiredRole = requiredRoles.includes(userRole);
          
          // Check if user can access their own resources
          const canAccessOwnResource = allowSameUserOrRole.includes(userRole) && 
            checkSameUserAccess(req, token.sub!);

          if (!hasRequiredRole && !canAccessOwnResource) {
            return NextResponse.json(
              { 
                error: 'Insufficient permissions',
                required: requiredRoles,
                current: userRole
              },
              { status: 403 }
            );
          }
        }

        // Check tenant isolation for non-admin users
        if (token.role !== 'admin' && token.tenantId) {
          const tenantId = extractTenantIdFromUrl(req.url);
          if (tenantId && tenantId !== token.tenantId) {
            return NextResponse.json(
              { error: 'Access denied to this tenant' },
              { status: 403 }
            );
          }
        }
      }

      // Call the actual handler
      return handler(req as AuthenticatedRequest, ...args);
    } catch (error) {
      console.error('Authentication middleware error:', error);
      return NextResponse.json(
        { error: 'Authentication error' },
        { status: 500 }
      );
    }
  };
}

/**
 * Extract tenant ID from URL path
 */
function extractTenantIdFromUrl(url: string): string | null {
  const matches = url.match(/\/api\/[^/]+\/([^/]+)/);
  return matches?.[1] ?? null;
}

/**
 * Check if user is accessing their own resource
 */
function checkSameUserAccess(req: NextRequest, userId: string): boolean {
  const url = new URL(req.url);
  const pathUserId = url.pathname.split('/').pop();
  return pathUserId === userId;
}

/**
 * Utility function to create role-based middleware
 */
export const requireRole = (roles: UserRole[], options?: Omit<MiddlewareOptions, 'requiredRoles'>) =>
  <TArgs extends unknown[]>(handler: AuthedHandler<TArgs>) =>
    withAuth(handler, { ...options, requiredRoles: roles });

/**
 * Utility function to create admin-only middleware
 */
export const requireAdmin = (options?: Omit<MiddlewareOptions, 'requiredRoles'>) =>
  requireRole(['admin'], options);

/**
 * Utility function to create client/agent access middleware
 */
export const requireClientOrAgent = (options?: Omit<MiddlewareOptions, 'requiredRoles'>) =>
  requireRole(['client', 'agent'], options);

/**
 * Utility function for endpoints that allow same user access
 */
export const allowSameUser = (allowedRoles: UserRole[] = ['client', 'agent']) =>
  <TArgs extends unknown[]>(handler: AuthedHandler<TArgs>) =>
    withAuth(handler, { allowSameUserOrRole: allowedRoles });

/**
 * Middleware for routes that don't require authentication
 */
export function optionalAuth<TArgs extends unknown[]>(
  handler: OptionalAuthedHandler<TArgs>
): (req: NextRequest, ...args: TArgs) => Promise<NextResponse> {
  return async (req: NextRequest, ...args: TArgs): Promise<NextResponse> => {
    const optionalHandler = handler as unknown as AuthedHandler<TArgs>;
    const authedHandler = withAuth(optionalHandler, { requireAuth: false });
    return authedHandler(req, ...args);
  };
}

/**
 * Get user from request (for use in authenticated routes)
 */
export function getUser(req: OptionallyAuthenticatedRequest) {
  return req.user;
}
