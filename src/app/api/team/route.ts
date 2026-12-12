import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const TEAM_ADMIN_ROLES = ['Super Admin', 'HR'];

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  department: true,
  role: true,
  status: true,
  crmAccess: true,
  createdAt: true,
  updatedAt: true,
};

export async function GET(req: NextRequest) {
  const { errorResponse } = await requireRole(TEAM_ADMIN_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();

    const users = await prisma.user.findMany({
      select: publicUserSelect,
      orderBy: { createdAt: 'desc' },
    });

    const filtered = q
      ? users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.role.toLowerCase().includes(q) ||
            u.department.toLowerCase().includes(q) ||
            u.crmAccess.toLowerCase().includes(q) ||
            u.status.toLowerCase().includes(q) ||
            (u.phone || '').toLowerCase().includes(q)
        )
      : users;

    const members = filtered.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      crm: u.crmAccess || 'All CRMs',
      role: u.role || u.department,
      phone: u.phone || '—',
      status: u.status || 'Active',
    }));

    return NextResponse.json({ users: filtered, members });
  } catch (error) {
    console.error('GET /api/team error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? `GET /api/team failed: ${error.message}`
            : 'Failed to load team members from PostgreSQL',
      },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { errorResponse } = await requireRole(TEAM_ADMIN_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!name || !email) {
      return NextResponse.json(
        { error: 'Name and email are required' },
        { status: 400 }
      );
    }

    const rawPassword = String(body.password || 'ChangeMe@123');
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const created = await prisma.user.create({
      data: {
        name,
        email,
        phone: body.phone ? String(body.phone).trim() : null,
        department: String(body.department || 'Sales').trim() || 'Sales',
        role: String(body.role || 'Team Member').trim() || 'Team Member',
        status: String(body.status || 'Active').trim() || 'Active',
        crmAccess: String(body.crmAccess || 'All CRMs').trim() || 'All CRMs',
        password: hashedPassword,
      },
      select: publicUserSelect,
    });

    return NextResponse.json({ id: created.id, data: created }, { status: 201 });
  } catch (error) {
    console.error('POST /api/team error:', error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Failed to create team member in PostgreSQL',
      },
      { status: 500 }
    );
  }
}