import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';

const safeUserSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  createdAt: true,
  updatedAt: true,
};

export async function GET() {
  try {
    const employees = await prisma.user.findMany({
      select: safeUserSelect,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ employees });
  } catch (err) {
    console.error('GET /api/employees error:', err);
    return NextResponse.json(
      { error: 'Failed to load employees.' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { name, email, phone, role, password } = await req.json();

    if (!name?.trim() || !email?.trim()) {
      return NextResponse.json(
        { error: 'Name and email are required.' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'An employee with this email already exists.' },
        { status: 409 }
      );
    }

    // Agar naya employee add karte waqt password na diya ho, toh default initial password hash karke set karein
    const rawPassword =
      password?.trim() || `${Math.random().toString(36).slice(-8)}A1!`;
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const created = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        phone: phone?.trim() ? phone.trim() : null,
        role: role?.trim() || 'Team Member',
        password: hashedPassword,
      },
      select: safeUserSelect,
    });

    return NextResponse.json({ employee: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/employees error:', err);
    return NextResponse.json(
      { error: 'Failed to create employee.' },
      { status: 500 }
    );
  }
}