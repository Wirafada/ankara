import { NextRequest } from 'next/server';
import { getAuthContextFromRequest, type UserRole, type AuthContext } from './auth';

const ROLE_HIERARCHY: Record<UserRole, number> = {
  tamu: 0,
  pembaca: 1,
  editor: 2,
  moderator: 3,
  pemeriksa: 4,
  admin: 5,
};

export function hasRole(userRole: UserRole, requiredRole: UserRole): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole];
}

export function isExactRole(userRole: UserRole, targetRole: UserRole): boolean {
  return userRole === targetRole;
}

export async function requireRole(
  request: NextRequest,
  requiredRole: UserRole
): Promise<AuthContext | Response> {
  const auth = await getAuthContextFromRequest(request);

  if (auth.isGuest || !auth.user) {
    return Response.json(
      {
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
        required_role: requiredRole,
      },
      { status: 401 }
    );
  }

  const userRole = auth.profile?.role || 'tamu';

  if (!hasRole(userRole, requiredRole)) {
    return Response.json(
      {
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
        your_role: userRole,
        required_role: requiredRole,
      },
      { status: 403 }
    );
  }

  return auth;
}

export async function requireExactRole(
  request: NextRequest,
  targetRole: UserRole
): Promise<AuthContext | Response> {
  const auth = await getAuthContextFromRequest(request);

  if (auth.isGuest || !auth.user) {
    return Response.json(
      {
        error: 'Authentication required',
        code: 'AUTH_REQUIRED',
        required_role: targetRole,
      },
      { status: 401 }
    );
  }

  const userRole = auth.profile?.role || 'tamu';

  if (!isExactRole(userRole, targetRole)) {
    return Response.json(
      {
        error: 'Role mismatch',
        code: 'ROLE_MISMATCH',
        your_role: userRole,
        required_role: targetRole,
        hint: 'This action requires exactly this role, not higher or lower',
      },
      { status: 403 }
    );
  }

  return auth;
}

export function canWrite(auth: AuthContext): boolean {
  if (auth.isGuest || !auth.profile) return false;
  return hasRole(auth.profile.role, 'editor');
}

export function canModerate(auth: AuthContext): boolean {
  if (auth.isGuest || !auth.profile) return false;
  return hasRole(auth.profile.role, 'moderator');
}

export function canReviewFinancial(auth: AuthContext): boolean {
  if (auth.isGuest || !auth.profile) return false;
  return hasRole(auth.profile.role, 'pemeriksa');
}

export function isAdmin(auth: AuthContext): boolean {
  if (auth.isGuest || !auth.profile) return false;
  return auth.profile.role === 'admin';
}

export function getDisplayName(auth: AuthContext): string {
  if (auth.isGuest) return 'Tamu';
  return auth.profile?.display_name || auth.user?.email || 'Anonymous';
}