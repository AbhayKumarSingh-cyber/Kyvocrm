import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import * as authModule from '@/lib/auth';

const ELEVATED_ROLES = new Set(['super admin', 'hr', 'hr manager']);

type AuthUser = {
  id?: string;
  email?: string | null;
  name?: string | null;
  role?: string | null;
};

async function resolveSessionUser(req: NextRequest): Promise<AuthUser | null> {
  const authRecord = authModule as Record<string, unknown>;
  const fn =
    (typeof authRecord.getCurrentUser === 'function' && authRecord.getCurrentUser) ||
    (typeof authRecord.getSessionUser === 'function' && authRecord.getSessionUser) ||
    (typeof authRecord.verifySession === 'function' && authRecord.verifySession) ||
    null;

  if (fn) {
    try {
      const user = (await (fn as (r?: NextRequest) => Promise<AuthUser | null>)(req)) ??
        (await (fn as () => Promise<AuthUser | null>)());
      if (user?.email) return user;
    } catch {
      // Fallback to header/cookie below if helper doesn't match signature
    }
  }

  const headerEmail = req.headers.get('x-user-email')?.trim().toLowerCase();
  if (headerEmail) {
    return {
      email: headerEmail,
      name: req.headers.get('x-user-name')?.trim() || headerEmail,
      role: req.headers.get('x-user-role')?.trim() || 'Team Member',
    };
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await resolveSessionUser(req);
    if (!sessionUser?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const roleLower = String(sessionUser.role || '').trim().toLowerCase();
    const isElevated = ELEVATED_ROLES.has(roleLower);

    const targetEmail =
      isElevated && body.email
        ? String(body.email).trim().toLowerCase()
        : sessionUser.email.trim().toLowerCase();

    const targetName =
      isElevated && body.employeeName
        ? String(body.employeeName).trim()
        : sessionUser.name || targetEmail;

    const dateKey =
      typeof body.date === 'string' && body.date.trim()
        ? body.date.trim()
        : new Date().toISOString().slice(0, 10);

    const shift = String(body.shift || 'General Shift').trim();
    const inOut = String(body.inOut || '').trim();
    const hours = Number.isFinite(Number(body.hours)) ? Number(body.hours) : 9;
    const status = String(body.status || 'Present').trim();

    // Note: Agar tumhare schema mein model ka naam `hrmsRecord` nahi hai, to `src/app/api/hrms/route.ts`
    // wala exact Prisma delegate name yahan replace kar do.
    const hrmsDelegate = (prisma as unknown as {
      hrmsRecord?: {
        findMany: (args: unknown) => Promise<
          Array<{
            id: string;
            title: string;
            status: string;
            payload: Record<string, unknown> | null;
          }>
        >;
        update: (args: unknown) => Promise<unknown>;
        create: (args: unknown) => Promise<unknown>;
      };
    }).hrmsRecord;

    if (!hrmsDelegate) {
      return NextResponse.json(
        { error: 'HRMS Prisma model not configured on server' },
        { status: 500 }
      );
    }

    const existingRows = await hrmsDelegate.findMany({
      where: { category: 'attendance' },
      orderBy: { createdAt: 'desc' },
    });

    const existing = existingRows.find((row) => {
      const p = row.payload && typeof row.payload === 'object' ? row.payload : {};
      const rowEmail = String(p.email || '').trim().toLowerCase();
      const rowDate = String(p.date || p.dateKey || '').trim();
      const samePerson = rowEmail
        ? rowEmail === targetEmail
        : row.title.trim().toLowerCase() === targetName.trim().toLowerCase();
      return samePerson && rowDate === dateKey;
    });

    const nextPayload = {
      email: targetEmail,
      date: dateKey,
      dateKey,
      shift,
      inOut,
      hours: `${hours.toFixed(1)} hrs`,
      status,
    };

    const record = existing
      ? await hrmsDelegate.update({
          where: { id: existing.id },
          data: {
            title: targetName,
            status,
            payload: {
              ...(existing.payload || {}),
              ...nextPayload,
              inOut: inOut || String(existing.payload?.inOut || ''),
            },
          },
        })
      : await hrmsDelegate.create({
          data: {
            category: 'attendance',
            title: targetName,
            status,
            payload: nextPayload,
          },
        });

    return NextResponse.json(
      { attendance: record },
      { status: existing ? 200 : 201 }
    );
  } catch (err) {
    console.error('Attendance POST error:', err);
    return NextResponse.json(
      { error: 'Failed to mark attendance' },
      { status: 500 }
    );
  }
}