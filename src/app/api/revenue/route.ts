// src/app/api/revenue/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';

const FINANCE_ROLES = ['Super Admin', 'Admin', 'Finance', 'HR'];

export async function GET() {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const revenues = await prisma.revenue.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({ revenues });
  } catch (error) {
    console.error('GET /api/revenue error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch revenue records' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { errorResponse } = await requireRole(FINANCE_ROLES);
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const client = String(
      body.client || body.title || body.source || ''
    ).trim();
    const revenueType = String(
      body.revenueType || body.category || 'Client Billing'
    ).trim();
    const amount = Number(body.amount);

    if (!client || Number.isNaN(amount) || amount < 0) {
      return NextResponse.json(
        { error: 'Client name and valid amount are required' },
        { status: 400 }
      );
    }

    const revenue = await prisma.revenue.create({
      data: {
        date: String(body.date || new Date().toISOString().split('T')[0]),
        revenueType: revenueType || 'Client Billing',
        client,
        project: String(body.project || 'General').trim() || 'General',
        product: String(body.product || 'Service').trim() || 'Service',
        category: String(body.category || 'Manual Entry').trim() || 'Manual Entry',
        amount,
        department: String(body.department || 'Sales').trim() || 'Sales',
        sourceRef:
          typeof body.sourceRef === 'string' && body.sourceRef.trim()
            ? body.sourceRef.trim()
            : null,
        leadId: typeof body.leadId === 'string' ? body.leadId : null,
        invoiceId: typeof body.invoiceId === 'string' ? body.invoiceId : null,
      },
    });

    return NextResponse.json({ id: revenue.id, revenue }, { status: 201 });
  } catch (error) {
    console.error('POST /api/revenue error:', error);
    return NextResponse.json(
      { error: 'Failed to create revenue record' },
      { status: 500 }
    );
  }
}