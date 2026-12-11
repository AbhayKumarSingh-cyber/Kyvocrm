// src/app/api/expenses/[id]/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const FINANCE_ROLES = ['Super Admin', 'Admin', 'Finance', 'HR'];

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    await prisma.expense.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: 'Failed to delete expense' },
      { status: 500 }
    );
  }
}