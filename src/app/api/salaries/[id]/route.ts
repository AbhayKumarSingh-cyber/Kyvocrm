// src/app/api/salaries/[id]/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const FINANCE_ROLES = ['Super Admin', 'Admin', 'Finance', 'HR'];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json();

    const updated = await prisma.salary.update({
      where: { id },
      data: {
        ...(body.employee !== undefined
          ? { employee: String(body.employee).trim() }
          : {}),
        ...(body.role !== undefined ? { role: String(body.role).trim() } : {}),
        ...(body.phoneNumber !== undefined
          ? { phoneNumber: String(body.phoneNumber).trim() }
          : {}),
        ...(body.month !== undefined ? { month: String(body.month) } : {}),
        ...(body.monthlyPay !== undefined
          ? { monthlyPay: Math.max(0, Number(body.monthlyPay) || 0) }
          : {}),
        ...(body.status !== undefined
          ? { status: String(body.status).trim() }
          : {}),
      },
    });

    return NextResponse.json({ salary: updated });
  } catch (error) {
    console.error('PATCH /api/salaries/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update salary record' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    await prisma.salary.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/salaries/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to delete salary record' },
      { status: 500 }
    );
  }
}