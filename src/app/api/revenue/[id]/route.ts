// src/app/api/revenue/[id]/route.ts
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

    const updated = await prisma.revenue.update({
      where: { id },
      data: {
        ...(body.date !== undefined ? { date: String(body.date) } : {}),
        ...(body.revenueType !== undefined
          ? { revenueType: String(body.revenueType).trim() }
          : {}),
        ...(body.client !== undefined
          ? { client: String(body.client).trim() }
          : {}),
        ...(body.project !== undefined
          ? { project: String(body.project).trim() }
          : {}),
        ...(body.product !== undefined
          ? { product: String(body.product).trim() }
          : {}),
        ...(body.category !== undefined
          ? { category: String(body.category).trim() }
          : {}),
        ...(body.amount !== undefined
          ? { amount: Math.max(0, Number(body.amount) || 0) }
          : {}),
        ...(body.department !== undefined
          ? { department: String(body.department).trim() }
          : {}),
      },
    });

    return NextResponse.json({ revenue: updated });
  } catch (error) {
    console.error('PATCH /api/revenue/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update revenue record' },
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
    await prisma.revenue.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('DELETE /api/revenue/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to delete revenue record' },
      { status: 500 }
    );
  }
}