// src/lib/auth.ts
import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const SESSION_COOKIE_NAME = 'db_session';

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: string;
  department: string;
  crmAccess: string;
};

function getSecret(): string {
  return process.env.AUTH_SECRET || 'dev-only-change-in-production-secret';
}

export function signSession(payload: SessionUser): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSecret())
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token: string | undefined): SessionUser | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [data, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSecret())
    .update(data)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!parsed?.id || !parsed?.role) return null;
    return parsed as SessionUser;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySession(token);
}

export async function requireRole(allowedRoles: string[]) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Please log in first.' },
        { status: 401 }
      ),
    };
  }

  const normalizedRole = user.role.trim().toLowerCase();
  const isAllowed =
    normalizedRole === 'super admin' ||
    allowedRoles.some((r) => r.trim().toLowerCase() === normalizedRole);

  if (!isAllowed) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden: You do not have permission for this action.' },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}