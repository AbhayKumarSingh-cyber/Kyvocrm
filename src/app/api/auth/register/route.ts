import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const ALLOWED_ROLES = [
  'Super Admin',
  'HR Manager',
  'Sales Executive',
  'Project Manager',
  'Accounts Lead',
  'Team Member',
] as const;

export async function POST(req: Request) {
  try {
    const { errorResponse } = await requireRole(['Super Admin', 'HR Manager']);
    if (errorResponse) {
      return errorResponse;
    }

    const { name, email, role, password } = await req.json();

    if (!name?.trim() || !email?.trim() || !password?.trim()) {
      return NextResponse.json(
        { error: 'Please fill in all required fields.' },
        { status: 400 }
      );
    }

    if (password.trim().length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    const matchedRole =
      typeof role === 'string'
        ? ALLOWED_ROLES.find(
            (r) => r.toLowerCase() === role.trim().toLowerCase()
          )
        : undefined;
    const assignedRole = matchedRole || 'Team Member';

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        role: assignedRole,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json(
      { error: 'Failed to create member account.' },
      { status: 500 }
    );
  }
}