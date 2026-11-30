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

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();

    const dataToUpdate: {
      name?: string;
      email?: string;
      phone?: string | null;
      role?: string;
      password?: string;
    } = {};

    if (typeof body.name === 'string') {
      const trimmedName = body.name.trim();
      if (!trimmedName) {
        return NextResponse.json(
          { error: 'Name cannot be empty.' },
          { status: 400 }
        );
      }
      dataToUpdate.name = trimmedName;
    }

    if (typeof body.email === 'string') {
      const trimmedEmail = body.email.trim().toLowerCase();
      if (!trimmedEmail) {
        return NextResponse.json(
          { error: 'Email cannot be empty.' },
          { status: 400 }
        );
      }
      dataToUpdate.email = trimmedEmail;
    }

    if (body.phone !== undefined) {
      dataToUpdate.phone =
        typeof body.phone === 'string' && body.phone.trim()
          ? body.phone.trim()
          : null;
    }

    if (typeof body.role === 'string' && body.role.trim()) {
      dataToUpdate.role = body.role.trim();
    }

    if (typeof body.password === 'string' && body.password.trim()) {
      if (body.password.trim().length < 6) {
        return NextResponse.json(
          { error: 'Password must be at least 6 characters.' },
          { status: 400 }
        );
      }
      dataToUpdate.password = await bcrypt.hash(body.password.trim(), 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: dataToUpdate,
      select: safeUserSelect,
    });

    return NextResponse.json({ employee: updated });
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? (err as { code?: string }).code
        : undefined;

    if (code === 'P2025') {
      return NextResponse.json(
        { error: 'Employee not found.' },
        { status: 404 }
      );
    }
    if (code === 'P2002') {
      return NextResponse.json(
        { error: 'This email is already used by another user.' },
        { status: 409 }
      );
    }

    console.error('PATCH /api/employees/[id] error:', err);
    return NextResponse.json(
      { error: 'Failed to update employee.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ deletedId: id });
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? (err as { code?: string }).code
        : undefined;

    if (code === 'P2025') {
      return NextResponse.json(
        { error: 'Employee not found.' },
        { status: 404 }
      );
    }

    console.error('DELETE /api/employees/[id] error:', err);
    return NextResponse.json(
      { error: 'Failed to delete employee.' },
      { status: 500 }
    );
  }
}